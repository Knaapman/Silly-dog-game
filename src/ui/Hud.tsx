import { layoutRects, useViews } from '../game/views';
import { useStudio } from '../game/play/studio';
import { players as bodies } from '../game/runtime';
import { useSky, titleFor } from '../game/sky/state';
import { location, zone } from '../game/worldspace';
import './split-hud.css';
import { CampaignHud } from './CampaignHud';
import { SkyHud } from './SkyHud';
import { usePlayPane } from './Studio';
import { BookButton, DiscoveryBadge, Excursion, IndividualCues, Rejoin } from './DiscoveryBadge';
import { Objective } from './Journey';
import { useJourney } from '../game/islands/journey';
import { useGuide } from '../game/guide';
import { useChase } from '../game/chase';
import { CAT_COLORS } from '../game/world/Cats';
import { useEffect, useState } from 'react';
import { getAudioState, playTap, setMuted, subscribeAudio, unlockAudio } from '../game/audio';
import { MAX_PLAYERS, PLAYER_COLORS, PLAYER_SHAPES, type HatId } from '../game/config';
import { SpeciesIcon } from './SpeciesIcon';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { getConnectedPads } from '../game/input';
import { isPartyTime, useGame } from '../game/store';
import { CameraIcon, GamepadIcon, GearIcon, SpeakerIcon, StarIcon } from './Icons';
import { gameNow } from '../game/clock';
import { PHOTO_BEEPS, usePhotos } from '../game/photo';
import { useStickers } from '../game/stickers';
import { TREASURE_COLORS, useHunt } from '../game/hunt';
import { EVENT_ICON, RAINBOW_TIME, useEvents } from '../game/world/Events';
import { AlbumIcon, GuideBadge, StickerPop } from './Stickers';
import { MapIcon, TrailBadge } from './ParkMap';
import { AnimalPickers } from './AnimalPicker';
import { CompanionButtons } from './CompanionButtons';

const HAT_EMOJI: Partial<Record<HatId, string>> = {
  party: '🥳',
  crown: '👑',
  tophat: '🎩',
  propeller: '🚁',
  flower: '🌸',
  cowboy: '🤠',
  duck: '🐤'
};

export function useAudioState() {
  const [state, setState] = useState(getAudioState);
  useEffect(() => subscribeAudio(() => setState(getAudioState())), []);
  return state;
}

function useNow(intervalMs: number) {
  // game time, so the party and star animations pause with the game
  const [now, setNow] = useState(gameNow());
  useEffect(() => {
    const id = window.setInterval(() => setNow(gameNow()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

function PlayerBadges({ members }: { members?: number[] }) {
  const players = useGame((s) => s.players);
  const setPicking = useGame((s) => s.setPicking);
  const [padCount, setPadCount] = useState(0);
  useEffect(() => {
    if (members) return;
    const id = window.setInterval(() => setPadCount(getConnectedPads().length), 1000);
    return () => window.clearInterval(id);
  }, [members]);
  const joinedPads = players.filter((p) => p.source.startsWith('pad')).length;
  const waitingPads = Math.max(0, padCount - joinedPads);

  return (
    <div className="player-row flex items-center gap-1.5 sm:gap-2">
      {Array.from({ length: MAX_PLAYERS }, (_, slot) => {
        if (members && !members.includes(slot)) return null;
        const p = players.find((x) => x.slot === slot);
        if (!p) {
          const inviting = slot === players.length && waitingPads > 0;
          if (!inviting) return null;
          return (
            <div
              key={slot}
              className={`flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-dashed sm:h-12 sm:w-12 text-white/80 ${inviting ? 'animate-bounce' : 'opacity-40'}`}
              style={{ borderColor: PLAYER_COLORS[slot] }}
              title="Press any button on a controller to join"
            >
              <GamepadIcon size={26} />
            </div>
          );
        }
        return (
          <button
            key={slot}
            onClick={() => {
              setPicking(slot, !p.picking);
              playTap();
            }}
            className="relative flex h-12 w-12 items-center justify-center rounded-full border-4 bg-white shadow-lg sm:h-14 sm:w-14 transition-transform active:scale-90"
            style={{ borderColor: p.color, boxShadow: `0 4px 0 ${p.color}` }}
            title="Choose your animal"
            data-testid={`player-badge-${slot}`}
          >
            <span className={`emoji text-3xl leading-none ${p.asleep ? 'opacity-40' : ''}`}><SpeciesIcon species={p.species} coat={p.coat} /></span>
            {HAT_EMOJI[p.hat] && <span className="emoji absolute -right-2 -top-2 text-xl">{HAT_EMOJI[p.hat]}</span>}
            {p.asleep && <span className="emoji absolute -bottom-2 -right-2 animate-pulse text-xl">💤</span>}
            {p.bot && <span className="emoji absolute -bottom-2 -right-2 text-lg" title="Buddy">💛</span>}
            <span className="absolute -bottom-1.5 -left-1.5" data-shape={PLAYER_SHAPES[slot]}>
              <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={p.color} size={20} />
            </span>
          </button>
        );
      })}
    </div>
  );
}

// A short welcome belongs to the view that actually entered the area. A
// walk into another part of the continuous park need not change its anchor.
function Welcome({ members }: { members: number[] }) {
  const slot = members[0];
  const [area, setArea] = useState<number | null>(null);
  const [name, setName] = useState('');
  useEffect(() => {
    let last = '', until = 0;
    function tick() {
      const p = bodies.get(slot);
      if (!p) return;
      const run = useSky.getState().slots[slot];
      const id = location(useJourney.getState().island, p.position).id;
      const next = run ? titleFor(run.id) : id != null && id < 0 ? zone(id)?.name : '';
      if (next !== last) {
        last = next;
        setArea(run ? null : id);
        until = gameNow() + 2700;
        setName(next);
      } else if (until && gameNow() >= until) {
        until = 0;
        setName('');
      }
    }
    tick();
    const timer = window.setInterval(tick, 300);
    return () => clearInterval(timer);
  }, [slot]);
  return <>
    {name && <span key={name} className="arrival-name">{name}</span>}
    <DiscoveryBadge members={members} area={area}/>
  </>;
}

function PlayerPanels() {
  const groups = useViews(s => s.groups);
  const roster = useGame(s => s.players);
  const mapSlot = useGame(s => s.mapSlot);
  const { editing, watching } = useStudio();
  const rects = layoutRects(groups.length, groups);
  return groups.map((members, i) => {
    const { x, y, w, h } = rects[i];
    const slot = members[0];
    if (editing.includes(slot) || watching.includes(slot) || (mapSlot != null && members.includes(mapSlot))) return null;
    const kids = roster.filter(p => members.includes(p.slot) && !p.bot && !p.asleep && !p.picking);
    return <div key={slot} className="play-pane" data-testid={'play-pane-' + slot} data-side={x > 0 ? 'right' : 'left'}
      data-members={members.join(',')} style={{ left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%', color: PLAYER_COLORS[slot] }}>
      <div className="seat-corner">
        <div className="seat-head">
          <PlayerBadges members={members}/>
          <Welcome members={members}/>
        </div>
        <CompanionButtons members={members}/>
      </div>
      {!watching.length && !editing.length && <div className="cue-rejoins">
        {kids.map(k => <Rejoin key={k.slot} slot={k.slot} source={k.source}/>)}
      </div>}
    </div>;
  });
}

function PartyMeter() {
  const party = useGame((s) => s.party);
  const partyUntil = useGame((s) => s.partyUntil);
  const now = useNow(250);
  const active = now < partyUntil;
  const fill = active ? 1 : party;
  return (
    <div className={`flex items-center gap-2 ${active ? 'animate-wiggle' : ''}`}>
      <div className="relative h-7 w-[min(40vw,260px)] overflow-hidden rounded-full border-4 border-white bg-[#193868]/70 shadow-lg">
        <div
          className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-300 ease-out"
          style={{
            width: `${Math.max(4, fill * 100)}%`,
            background: 'linear-gradient(90deg,#ff4d5e,#ff9f1c,#ffd23f,#22c55e,#3b82f6,#a855f7)',
            backgroundSize: active ? '200% 100%' : '100% 100%',
            animation: active ? 'rainbow 0.8s linear infinite' : undefined
          }}
        />
      </div>
      <span className={`emoji text-4xl drop-shadow ${fill > 0.8 || active ? 'animate-wiggle' : ''}`}>🎉</span>
    </div>
  );
}

function pointTo(id: 'allstars' | 'allcats' | 'hunt') {
  const guide = useGuide.getState();
  if (guide.sticker === id) guide.stop();
  else guide.start(id);
  playTap();
}

function StarSlots() {
  const stars = useGame((s) => s.stars);
  const lastStarAt = useGame((s) => s.lastStarAt);
  const now = useNow(300);
  const fresh = now - lastStarAt < 1200;
  const newest = stars.lastIndexOf(true);
  return (
    <button title="Zoek de sterren" disabled={stars.every(Boolean)} onClick={() => pointTo('allstars')} className="flex flex-wrap justify-center gap-0.5 rounded-full bg-[#193868]/80 px-2 py-1 sm:gap-1">
      {stars.map((got, i) => (
        <StarIcon key={i} size={17} filled={got} className={fresh && got && i === newest ? 'animate-pop' : ''} />
      ))}
    </button>
  );
}

/** The park cats: each one lights up once you've tagged it. All four: a cheer, and round again. */
function CatSlots() {
  const tagged = useChase((s) => s.tagged);
  const lastTagAt = useChase((s) => s.lastTagAt);
  const roundDoneAt = useChase((s) => s.roundDoneAt);
  const now = useNow(300);
  const fresh = now - lastTagAt < 1200;
  const cheering = now - roundDoneAt < 3500;
  return (
    <button title="Zoek de katten" disabled={tagged.every(Boolean)} onClick={() => pointTo('allcats')} className="flex gap-1 rounded-full bg-[#193868]/80 px-2 py-1" data-testid="cat-slots">
      {tagged.map((got, i) => (
        <span
          key={i}
          className={`emoji flex h-5 w-5 items-center justify-center rounded-full border-2 text-lg leading-none ${got ? 'border-white' : 'border-white/30'} ${cheering ? 'animate-wiggle' : fresh && got ? 'animate-pop' : ''}`}
          style={{ background: got ? CAT_COLORS[i] : 'rgba(255,255,255,0.12)', filter: got ? undefined : 'grayscale(1)', opacity: got ? 1 : 0.74 }}
          data-got={got}
        >
          🐈
        </span>
      ))}
    </button>
  );
}

/** The treasure hunt: a gem lights up for each one found. All five: a cheer, and five new ones get hidden. */
function TreasureSlots() {
  const found = useHunt((s) => s.found);
  const lastFoundAt = useHunt((s) => s.lastFoundAt);
  const roundDoneAt = useHunt((s) => s.roundDoneAt);
  const now = useNow(300);
  const fresh = now - lastFoundAt < 1200;
  const cheering = now - roundDoneAt < 4000;
  return (
    <button title="Zoek de schatten" disabled={found.every(Boolean)} onClick={() => pointTo('hunt')} className="flex gap-1 rounded-full bg-[#193868]/80 px-2 py-1" data-testid="treasure-slots">
      {found.map((got, i) => (
        <span
          key={i}
          className={`emoji flex h-5 w-5 items-center justify-center rounded-full border-2 text-base leading-none ${got ? 'border-white' : 'border-white/30'} ${cheering ? 'animate-wiggle' : fresh && got ? 'animate-pop' : ''}`}
          style={{ background: got ? TREASURE_COLORS[i] : 'rgba(255,255,255,0.12)', filter: got ? undefined : 'grayscale(1)', opacity: got ? 1 : 0.74 }}
          data-got={got}
        >
          💎
        </span>
      ))}
    </button>
  );
}

export function Hud({ onOpenMenu }: { onOpenMenu: () => void }) {
  const pane = usePlayPane();
  const audio = useAudioState();
  const region = useJourney(s => s.island);
  const adventure = region !== null;
  const local = adventure && region<0;
  const split = useViews(s => s.split);
  const personal = local && split;
  const [quiet,setQuiet]=useState(false);
  useEffect(()=>{
    if(!local)return;
    let timer:number;
    const wake=()=>{
      window.clearTimeout(timer);
      setQuiet(false);
      timer=window.setTimeout(()=>setQuiet(true),4300);
    };
    wake();
    window.addEventListener('pointermove',wake);
    window.addEventListener('pointerdown',wake);
    return ()=>{
      clearTimeout(timer);
      window.removeEventListener('pointermove',wake);
      window.removeEventListener('pointerdown',wake);
    };
  },[local]);
  return (
    <>
      {personal && <PlayerPanels />}
      <div data-split-dock={personal} className={`park-hud pointer-events-none absolute inset-x-0 top-0 z-[21] ${adventure ? "adventure" : ""}`}
        style={pane === null ? { display: 'none' } : pane ? {
          ...(personal ? {left:(pane.x + pane.w/2)*100+'%', bottom:'calc('+((1-pane.y-pane.h)*100)+'% + 9px)'} :
            {left: pane.x * 100 + '%', top: pane.y * 100 + '%', width: pane.w * 100 + '%'}),
          display: 'flex', justifyContent: 'flex-end'
        } : undefined}>
        {personal && !pane && <BookButton />}
        {!personal && !pane && <>
        <div className="pointer-events-auto order-1">
          <PlayerBadges />
          {local && <CompanionButtons />}
        </div>
        {local ? <DiscoveryBadge /> : adventure ? <Objective /> : <div className="park-score flex flex-col items-center gap-1">
          <PartyMeter />
          <div className="park-loot pointer-events-auto flex items-center justify-center">
            <StarSlots />
            <CatSlots />
            <TreasureSlots />
          </div>
          <div className="flex items-center gap-3">
            <EventBadge />
            <GuideBadge />
            <TrailBadge />
            <Excursion />
          </div>
          {!audio.running && (
            <button
              className="pointer-events-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-full border-4 border-white bg-amber-400 text-slate-900 shadow-xl"
              onClick={() => unlockAudio()}
              title="Tap to turn the sound on"
            >
              <SpeakerIcon muted size={30} />
            </button>
          )}
        </div>}
        </>}
        <div data-quiet={local&&quiet} className="park-tools pointer-events-auto flex">
          <button
            className="flex items-center justify-center rounded-full border-4 border-white bg-teal-500 text-white shadow-lg active:scale-90"
            title="Op reis (V)"
            data-testid="map-button"
            onClick={() => useGame.getState().setMapOpen(true)}
          >
            <MapIcon />
          </button>
          {(!adventure || local) && <>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-pink-500/85 text-white shadow-lg active:scale-90 sm:h-12 sm:w-12"
            onClick={() => {
              unlockAudio();
              usePhotos.getState().request();
            }}
            title="Maak een foto (T)"
            data-testid="camera-button"
          >
            <CameraIcon size={24} />
          </button>
          {!adventure && <AlbumButton />}
          </>}
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-sky-500/80 text-white shadow-lg active:scale-90 sm:h-12 sm:w-12"
            onClick={() => {
              unlockAudio();
              setMuted(!audio.muted);
            }}
            title={audio.muted ? 'Sound on' : 'Sound off'}
          >
            <SpeakerIcon muted={audio.muted} size={24} />
          </button>
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-slate-700/70 text-white shadow-lg active:scale-90 sm:h-12 sm:w-12"
            onClick={onOpenMenu}
            title="Grown-ups menu"
          >
            <GearIcon size={24} />
          </button>
        </div>
      </div>
      {local && <SkyHud />}
      {local && <CampaignHud />}
      <IndividualCues />
      <AnimalPickers />
      {!adventure && <><RainbowSky /><PartyFlash /></>}
      <PhotoOverlay />
      {!local && <StickerPopNow />}
    </>
  );
}

function PartyFlash() {
  const startedAt = useGame((s) => s.partyStartedAt);
  const now = useNow(200);
  if (!isPartyTime() || now - startedAt > 1800) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[22%] z-10 flex items-center justify-center">
      <span className="emoji animate-party text-[14vmin] drop-shadow-2xl">🎉</span>
    </div>
  );
}

/** Taking a photo: three dots count down, a white flash, then the picture pops up. */
function PhotoOverlay() {
  const startedAt = usePhotos((s) => s.startedAt);
  const beeps = usePhotos((s) => s.beeps);
  const latest = usePhotos((s) => s.latest);
  const now = useNow(100);
  const showing = latest && now - latest.at < 3400;
  return (
    <>
      {startedAt != null && (
        <div className="pointer-events-none absolute inset-0 z-30 flex flex-col items-center justify-center gap-4" data-testid="photo-countdown">
          <span className="animate-breathe text-white drop-shadow-2xl">
            <CameraIcon size={120} />
          </span>
          <div className="flex gap-4">
            {PHOTO_BEEPS.map((_, i) => (
              <span key={i} className={`h-8 w-8 rounded-full border-4 border-white shadow-lg transition-colors ${i < beeps ? 'bg-amber-400' : 'bg-white/20'}`} />
            ))}
          </div>
        </div>
      )}
      {showing && (
        <>
          <div key={`flash-${latest.photo.id}`} className="animate-flash pointer-events-none absolute inset-0 z-40 bg-white" />
          <div key={`photo-${latest.photo.id}`} className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center">
            <div className="animate-polaroid rounded-md bg-white p-3 pb-10 shadow-2xl" data-testid="photo-preview">
              <img src={latest.photo.url} alt="" className="block max-h-[55vh] max-w-[70vw] rounded-sm" />
            </div>
          </div>
        </>
      )}
    </>
  );
}

function AlbumButton() {
  const count = useStickers((s) => s.got.length);
  const open = useGame((s) => s.setAlbumOpen);
  return (
    <button
      className="relative flex h-11 w-11 items-center justify-center rounded-full border-4 border-white bg-amber-500/90 text-white shadow-lg active:scale-90 sm:h-12 sm:w-12"
      onClick={() => open(true)}
      title="Sticker album"
      data-testid="album-button"
    >
      <AlbumIcon size={24} />
      {count > 0 && <span className="absolute -bottom-1 -right-1 rounded-full bg-white px-1.5 text-[11px] font-black text-amber-600 shadow">{count}</span>}
    </button>
  );
}

function StickerPopNow() {
  const now = useNow(100);
  return <StickerPop now={now} />;
}

/** Something is happening in the park: its picture bounces under the stars. */
function EventBadge() {
  const kind = useEvents((s) => s.kind);
  if (!kind) return null;
  return (
    <span className="emoji animate-hop text-4xl drop-shadow-lg" data-testid="event-badge">
      {EVENT_ICON[kind]}
    </span>
  );
}

const RAINBOW_BANDS = ['#a855f7', '#3b82f6', '#22c55e', '#ffd23f', '#ff9f1c', '#ff4d5e'];

/**
 * After the rain: a rainbow over the park. The camera looks down at the ground and never sees
 * the sky, so the rainbow is drawn over the top of the picture instead.
 */
function RainbowSky() {
  const until = useEvents((s) => s.rainbowUntil);
  const now = useNow(100);
  const left = (until - now) / 1000;
  if (left <= 0) return null;
  const k = Math.max(0, Math.min(1, (RAINBOW_TIME - left) / 3, left / 4));
  const stops = RAINBOW_BANDS.map((c, i) => `${c} ${56 + i * 3}% ${59 + i * 3}%`).join(', ');
  return (
    <div
      className="pointer-events-none absolute left-1/2 z-[5] aspect-[2/1] w-[130vw] -translate-x-1/2"
      style={{ top: '-18vw', opacity: 0.55 * k, background: `radial-gradient(circle at 50% 100%, transparent 56%, ${stops}, transparent 74%)` }}
      data-testid="rainbow"
    />
  );
}
