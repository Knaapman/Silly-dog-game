import { resetAssistance } from './assist';
import { useBook } from './village/book';
import { useJourney } from './islands/journey';
import { create } from 'zustand';
import { finaleAsleep } from './finale';
import { HATS, MAX_PLAYERS, PARTY_DURATION_MS, PARTY_POINTS, PLAYER_COLORS, type HatId, type Species } from './config';
import { favouriteCoat, favouriteSpecies, rememberCoat, rememberSpecies } from './animals';
import { COAT_COUNT } from './coats';
import { GOLDEN_STARS } from './layout';
import { playCheer, playFanfare, playHatTada } from './audio';
import { players as runtimePlayers } from './runtime';
import { bindNavigation, discardPendingPresses, getInput, makeInputFrame, movedStick, padIdOf, rumbleAll, setInputFrame, type SourceId } from './input';
import { after, gameNow } from './clock';
import { useProgress } from './progress';
import { earnSticker, unlockedSpecies } from './stickers';
import { randomStream } from './rng';
import { useViews } from './viewState';

const random = randomStream('store');

// Reactive state only for things the UI / scene graph needs to re-render on.
// Per-frame data lives in runtime.ts.

export type PlayerInfo = {
  slot: number;
  source: SourceId;
  species: Species;
  /** Which of the animal's coats (colours) it wears; see coats.ts. */
  coat: number;
  hat: HatId;
  color: string;
  joinedAt: number;
  /** Gamepad id string, so a controller that reconnects (even on a new index) gets its animal back. */
  padId?: string;
  /** Controller disconnected: the animal naps until it comes back. */
  asleep?: boolean;
  /** The computer buddy that keeps a child playing alone company. */
  bot?: boolean;
  /** Choosing an animal: the row of animal faces is up and the animal waits. */
  picking?: boolean;
};

type Phase = 'title' | 'play';

interface GameStore {
  phase: Phase;
  players: PlayerInfo[];
  party: number;
  partyUntil: number;
  partyStartedAt: number;
  partyCount: number;
  stars: boolean[];
  lastStarAt: number;
  menuOpen: boolean;
  albumOpen: boolean;
  mapOpen: boolean;
  mapSource: SourceId | null;
  /** Private reader in a split view. A null slot means a shared menu. */
  mapSlot: number | null;
  setMapOpen: (open: boolean, source?: SourceId | null) => void;
  claimMap: (source: SourceId) => void;
  provisional: boolean;
  claimStart: (pressed: SourceId[]) => void;
  resetToken: number;
  touchUi: boolean;

  /** `pick`: a child pressed a button to join, so show them the animals to choose from. */
  start: (source: SourceId, pick?: boolean, island?: number | null, provisional?: boolean) => void;
  join: (source: SourceId, pick?: boolean) => number | null;
  leave: (slot: number) => void;
  changeProfile:(slot:number)=>void;
  /** Bring in / send off the computer buddy. */
  addBuddy: () => void;
  removeBuddy: () => void;
  setAsleep: (slot: number, asleep: boolean) => void;
  reattach: (slot: number, source: SourceId) => void;
  backToTitle: () => void;
  cycleSpecies: (slot: number, dir?: number) => void;
  /** Be this animal (and be it again next time). */
  setSpecies: (slot: number, species: Species) => void;
  setPicking: (slot: number, picking: boolean) => void;
  /** Wear this coat (and wear it again next time on this animal). */
  setCoat: (slot: number, coat: number) => void;
  cycleCoat: (slot: number, dir?: number) => void;
  nextHat: (slot: number) => void;
  randomHat: (slot: number) => void;
  setHat: (slot: number, hat: HatId) => void;
  addParty: (amount: number) => void;
  collectStar: (index: number, slot?: number) => void;
  resetPark: () => void;
  setMenuOpen: (open: boolean) => void;
  setAlbumOpen: (open: boolean, source?: SourceId | null) => void;
  setTouchUi: (enabled: boolean) => void;
}

/** A different hat for a party or surprise present. */
function pickRandomHat(current: HatId): HatId {
  const options = HATS.filter((h) => h !== 'none' && h !== current);
  return options[Math.floor(random() * options.length)];
}

export const useGame = create<GameStore>((set, get) => {
  function openBook(source: SourceId | null, album: boolean) {
    const game = get();
    if (game.mapSlot != null && game.mapSource !== source) return;
    const views = useViews.getState();
    const reader = game.players.find(p => p.source === source && !p.bot && !p.asleep && !p.picking);
    const personal = reader && views.split && views.groups.some(group => group.includes(reader.slot)) &&
      game.players.some(p => p !== reader && !p.bot && !p.asleep);
    if (personal) discardPendingPresses(reader.source);
    set({ mapOpen: !album, albumOpen: album, menuOpen: false, mapSource: source, mapSlot: personal ? reader.slot : null });
  }

  function closeBook() {
    const game = get();
    discardPendingPresses(game.mapSlot != null ? game.mapSource : null);
    if (game.mapOpen) useBook.setState({page:'places'});
    set({ mapOpen: false, albumOpen: false, mapSource: null, mapSlot: null });
  }

  const startParty = (durationMs: number) => {
    const now = gameNow();
    set((state) => ({
      party: 0,
      partyUntil: now + durationMs,
      partyStartedAt: now,
      partyCount: state.partyCount + 1,
      players: state.players.map((p) => ({ ...p, hat: pickRandomHat(p.hat) }))
    }));
    playFanfare();
    earnSticker('party');
    after(0.9, playCheer);
    runtimePlayers.forEach((p) => p.hop(12));
    rumbleAll(get().players.map((p) => p.source), 0.7, 0.9, 600);
  };

  return {
    phase: 'title',
    players: [],
    party: 0,
    partyUntil: 0,
    partyStartedAt: 0,
    partyCount: 0,
    stars: GOLDEN_STARS.map(() => false),
    lastStarAt: 0,
    menuOpen: false,
    albumOpen: false,
    mapOpen: false,
    provisional: false,
    mapSource: null,
    mapSlot: null,
    resetToken: 0,
    touchUi: false,

    start: (source, pick = false, island = null, provisional = false) => {
      useJourney.getState().visit(island);
      set({ phase: 'play', provisional });
      if (!get().players.some((p) => p.source === source)) get().join(source, pick);
    },

    // A mouse click can be a parent enabling audio for two controllers.
    // Replace the temporary keyboard in-place so the profile and coat survive.
    claimStart: (pressed) => {
      if (!get().provisional) return;
      const source = pressed[0] ?? movedStick();
      if (!source || source === 'bot') return;
      const preview = get().players.find((p) => p.source === 'kb1');
      set({ provisional: false });
      if (!preview || get().players.some((p) => p.source === source)) return;
      get().reattach(preview.slot, source);
      // The mouse may have started the picker seconds ago. Consume the new
      // controller's join action without swallowing directional input.
      if (preview.picking && source.startsWith('pad')) {
        const { x, z } = getInput(source);
        setInputFrame(source, makeInputFrame(x, z));
      }
    },
    claimMap: (source) => set({ mapSource: source }),

    join: (source, pick = false) => {
      // a real friend arrives: the buddy makes room
      if (source !== 'bot' && get().players.some((p) => p.bot)) get().removeBuddy();
      const state = get();
      if (state.players.some((p) => p.source === source)) return null;
      if (state.players.length >= MAX_PLAYERS) return null;
      const used = new Set(state.players.map((p) => p.slot));
      let slot = 0;
      while (used.has(slot)) slot += 1;
      resetAssistance(slot);
      const species = favouriteSpecies(slot);
      const player: PlayerInfo = {
        slot,
        source,
        species,
        coat: source === 'bot' ? 0 : favouriteCoat(slot, species),
        hat: 'none',
        color: PLAYER_COLORS[slot],
        joinedAt: Date.now(),
        padId: padIdOf(source),
        bot: source === 'bot',
        picking: pick && source !== 'bot'
      };
      set({ players: [...state.players, player].sort((a, b) => a.slot - b.slot) });
      return slot;
    },

    changeProfile: (slot)=>{
      const me=get().players.find(p=>p.slot===slot);
      if(!me?.picking||me.bot)return;
      const used=get().players.filter(p=>!p.bot).map(p=>p.slot);
      const next=[1,2,3].map(d=>(slot+d)%4).find(i=>!used.includes(i));
      if(next===undefined)return;
      const species=favouriteSpecies(next);
      resetAssistance(next);
      if(useBook.getState().owner===slot)useBook.setState({owner:null,target:null});
      set(s=>({players:s.players.filter(k=>!k.bot).map(k=>k===me?
        {...k,slot:next,color:PLAYER_COLORS[next],species,coat:favouriteCoat(next,species),hat:'none' as const}:k).sort((a,b)=>a.slot-b.slot)}));
    },
    leave: (slot) => {
      if (get().mapSlot === slot) closeBook();
      if(useBook.getState().owner===slot)useBook.setState({owner:null,target:null});
      set((state) => ({ players: state.players.filter((p) => p.slot !== slot) }));
    },

    addBuddy: () => {
      const state = get();
      if (state.players.some((p) => p.bot)) return;
      const slot = get().join('bot');
      if (slot == null) return;
      // a different animal from the child's, so they can tell each other apart
      const kid = state.players.find((p) => !p.bot);
      const all = unlockedSpecies();
      const species = all.find((s) => s !== kid?.species && s !== 'dog') ?? all[0];
      set((s) => ({ players: s.players.map((p) => (p.slot === slot ? { ...p, species, coat: 0 } : p)) }));
    },

    removeBuddy: () => set((state) => ({ players: state.players.filter((p) => !p.bot) })),

    setAsleep: (slot, asleep) => {
      if (asleep && get().mapSlot === slot) closeBook();
      set((state) => ({ players: state.players.map((p) => (p.slot === slot && !!p.asleep !== asleep ? { ...p, asleep } : p)) }));
    },

    reattach: (slot, source) =>
      set((state) => ({ players: state.players.map((p) => (p.slot === slot ? { ...p, source, asleep: false, padId: padIdOf(source) ?? p.padId } : p)) })),

    backToTitle: () => set({ phase: 'title', provisional: false, mapSource: null, mapSlot: null, players: [], menuOpen: false, albumOpen: false, mapOpen: false }),

    cycleSpecies: (slot, dir = 1) => {
      const p = get().players.find((x) => x.slot === slot);
      if (!p) return;
      const all = unlockedSpecies();
      const i = Math.max(0, all.indexOf(p.species));
      get().setSpecies(slot, all[(i + dir + all.length) % all.length]);
    },

    setSpecies: (slot, species) => {
      const p = get().players.find((x) => x.slot === slot);
      if (!p || p.species === species) return;
      if (!p.bot) rememberSpecies(slot, species);
      const coat = p.bot ? 0 : favouriteCoat(slot, species);
      set((state) => ({ players: state.players.map((x) => (x.slot === slot ? { ...x, species, coat } : x)) }));
    },

    setCoat: (slot, coat) => {
      const p = get().players.find((x) => x.slot === slot);
      if (!p || p.coat === coat) return;
      if (!p.bot) rememberCoat(slot, p.species, coat);
      set((state) => ({ players: state.players.map((x) => (x.slot === slot ? { ...x, coat } : x)) }));
    },

    cycleCoat: (slot, dir = 1) => {
      const p = get().players.find((x) => x.slot === slot);
      if (!p) return;
      get().setCoat(slot, (p.coat + dir + COAT_COUNT) % COAT_COUNT);
    },

    setPicking: (slot, picking) =>
      set((state) => ({ players: state.players.map((p) => (p.slot === slot && !!p.picking !== picking && !p.bot ? { ...p, picking } : p)) })),

    nextHat: (slot) => {
      set((state) => ({
        players: state.players.map((p) => (p.slot === slot ? { ...p, hat: HATS[(HATS.indexOf(p.hat) + 1) % HATS.length] } : p))
      }));
    },

    setHat: (slot, hat) => set((state) => ({ players: state.players.map((p) => (p.slot === slot ? { ...p, hat } : p)) })),

    randomHat: (slot) => {
      set((state) => ({
        players: state.players.map((p) => (p.slot === slot ? { ...p, hat: pickRandomHat(p.hat) } : p))
      }));
      playHatTada(runtimePlayers.get(slot)?.position);
    },

    addParty: (amount) => {
      const state = get();
      if (state.phase !== 'play' || gameNow() < state.partyUntil) return;
      const next = state.party + amount;
      if (next >= 1) startParty(PARTY_DURATION_MS);
      else set({ party: next });
    },

    collectStar: (index) => {
      const state = get();
      if (state.stars[index]) return;
      const stars = state.stars.map((s, i) => (i === index ? true : s));
      set({ stars, lastStarAt: gameNow() });
      earnSticker('star');
      if (stars.every(Boolean)) earnSticker('allstars');
      useProgress.getState().addStar();
      rumbleAll(state.players.map((p) => p.source), 0.4, 0.8, 300);
      if (stars.every(Boolean)) {
        // Every golden star found: huge party, then hide them all again for another round.
        startParty(PARTY_DURATION_MS + 4000);
        after((PARTY_DURATION_MS + 4000) / 1000, () => set({ stars: GOLDEN_STARS.map(() => false) }));
      } else {
        get().addParty(PARTY_POINTS.star);
      }
    },

    resetPark: () => set((state) => ({ resetToken: state.resetToken + 1 })),

    // Buttons pressed to use a menu or the album mustn't also do something in the game (the
    // key that picks a sticker is also player two's jump / join key).
    setMenuOpen: (open) => {
      if (!open && get().menuOpen) discardPendingPresses();
      set(open ? { menuOpen: true, albumOpen: false, mapOpen: false, mapSource: null, mapSlot: null } : { menuOpen: false });
    },

    setAlbumOpen: (open, source = null) => {
      if (open) openBook(source, true);
      else if (get().albumOpen) closeBook();
    },

    setMapOpen: (open, source = null) => {
      if (open) openBook(source, false);
      else if (get().mapOpen) closeBook();
    },

    setTouchUi: (enabled) => set({ touchUi: enabled })
  };
});

bindNavigation(useGame.getState);

// If the last playmate leaves, the remaining reader has the full screen
// again. Never leave a private menu active with no viewport to close it in.
useViews.subscribe(({ groups }) => {
  const { mapSlot } = useGame.getState();
  if (mapSlot != null && !groups.some(group => group.includes(mapSlot))) {
    useGame.setState({ mapSlot: null });
  }
});

export function isPartyTime() {
  return gameNow() < useGame.getState().partyUntil;
}

/** Only shared menus and the finale stop the simulation for everybody. */
export function isPaused(state: { menuOpen: boolean; albumOpen: boolean; mapOpen: boolean; mapSlot?: number | null } = useGame.getState()) {
  // (and the finale's night screen: the park sleeps until "play again")
  return state.menuOpen || ((state.albumOpen || state.mapOpen) && state.mapSlot == null) || finaleAsleep();
}
