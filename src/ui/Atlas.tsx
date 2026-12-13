import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { onAlbumSwitch } from '../game/input';
import { useEffect, useRef, useState } from 'react';
import { playTap } from '../game/audio';
import { gameNow } from '../game/clock';
import { onUiNav, type UiNav } from '../game/input';
import { DREAM, useJourney, VILLAGE } from '../game/islands/journey';
import { loadJson } from '../game/storage';
import { useGame } from '../game/store';
import { dreamOpen, DREAM_COST, finds, friends, keepsakes, useBook, type Find } from '../game/village/book';
import { homeOf, narrate, placeName, places, travel } from '../game/village/places';
import { players, debugInfo } from '../game/runtime';
import { callFriend } from '../game/player/rescue';
import { useViews } from '../game/views';
import { Postmark } from './Postmark';
import { FindArt } from './FindArt';
import { ACTION_UI } from './actions';
import { CloseIcon, StarIcon, PlayIcon } from './Icons';
import { MapIcon } from './ParkMap';
import { SpeciesIcon } from './SpeciesIcon';
import './atlas.css';

const keyNav: Record<string, UiNav> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  KeyW: 'up',
  KeyS: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyK: 'confirm',
  Space: 'confirm',
  Numpad0: 'confirm',
  Enter: 'confirm',
  NumpadEnter: 'confirm',
  Backspace: 'back'
};
const PER_PAGE = 8;

function BookIcon() {
  return (
    <svg viewBox="0 0 42 38" width="1.4em" height="1.35em" aria-hidden>
      <g transform="rotate(-9 20 20)">
        <rect x="4" y="5" width="33" height="32" rx="5" fill="#75375d" />
        <rect x="6" y="5" width="31" height="30" rx="5" fill="#fff6d2" />
        <rect x="4" y="2" width="33" height="30" rx="4" fill="#ff6653" />
        <path d="M10 3V31" stroke="#cf4155" strokeWidth="3" />
        <path fill="#fff7cf" d="M23 26C1 11 22 6 23 14C29 5 41 13 23 26" />
      </g>
    </svg>
  );
}
function Padlock() {
  return (
    <svg viewBox="0 0 40 40" width="1.6em" height="1.6em" aria-label="Nog op slot">
      <path d="M12 20V13a8 8 0 0 1 16 0V22" fill="none" stroke="#fff" strokeWidth="5" />
      <rect x="6" y="16" width="28" height="21" rx="6" fill="#ffc63f" />
      <path d="M20 24v6" stroke="#774741" strokeLinecap="round" strokeWidth="5" />
    </svg>
  );
}
function Mark() {
  return (
    <svg className="stamp" viewBox="0 0 40 40" aria-label="Ontdekt">
      <circle cx="20" cy="20" r="18" stroke="white" strokeWidth="3" fill="#13b883" />
      <path d="M11 20l6 6 12-13" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
function Memory({ id, owner, full = false }: { id: Find; owner: number | null; full?: boolean }) {
  const found = useBook((s) => (owner === null ? s.found : s.personal[owner]).includes(id));
  const [image] = useState(() => {
    if (!found) return null;
    const source = owner ?? loadJson<unknown>('memory:' + id);
    return typeof source === 'number' ? loadJson<string>('memory:' + source + ':' + id) : source;
  });
  const c = found && typeof image === 'string' && image.startsWith('data:image/jpeg;base64,') ? image : null;
  return (
    <span className={'snapshot' + (full ? ' zoomed' : '')}>
      {c ? <img alt={keepsakes[id][0]} src={c} /> : <FindArt id={id} />}
      {found && !full && <Mark />}
    </span>
  );
}

export function Atlas() {
  const { found: shared, personal, page } = useBook();
  const kids = useGame((s) => s.players).filter((p) => !p.bot && !p.asleep);
  const [owner, pickOwner] = useState<number | null>(null);
  const found = owner === null || page === 'places' ? shared : personal[owner];
  const options = [null, ...[0, 1, 2, 3].filter((slot) => kids.some((p) => p.slot === slot) || personal[slot].length > 0)];
  const home = page === 'places';
  const [sheet, setSheet] = useState(0);
  const [selected, setSelected] = useState<Find | null>(null);
  const [focus, setFocus] = useState(0);
  const cursor = useRef(0);
  const moved = useRef(false);
  const tabs = home ? places.length : Math.min(PER_PAGE, finds.length - sheet * PER_PAGE);
  const sequence = [...found.slice().reverse(), ...finds.filter((id) => !found.includes(id))];
  const cards = sequence.slice(sheet * PER_PAGE, (sheet + 1) * PER_PAGE);
  const columns = window.matchMedia('(max-aspect-ratio:4/5)').matches ? 2 : home ? 6 : 4;
  const set = (n: number) => {
    moved.current = true;
    cursor.current = n;
    setFocus(n);
  };
  const flip = (n: number) => {
    setSheet((n + Math.ceil(finds.length / PER_PAGE)) % Math.ceil(finds.length / PER_PAGE));
    set(0);
    playTap();
  };
  const pick = (slot: number | null) => {
    setSelected(null);
    set(0);
    setSheet(0);
    pickOwner(slot);
    playTap();
    narrate(slot === null ? 'Onze foto’s' : ['Rood', 'Blauw', 'Groen', 'Geel'][slot]);
  };
  const cycle = () => {
    if (!home) pick(options[(options.indexOf(owner) + 1) % options.length]);
  };
  const change = () => {
    setSelected(null);
    set(0);
    setSheet(0);
    useBook.setState({ page: home ? 'photos' : 'places' });
    playTap();
  };
  const close = () => {
    if (selected) {
      setSelected(null);
      playTap();
    } else {
      useGame.getState().setMapOpen(false);
      useBook.setState({ page: 'places' });
    }
  };
  const spoken = home
    ? places[focus] && placeName(places[focus])
    : cards[focus] && keepsakes[cards[focus]][found.includes(cards[focus]) ? 0 : 1];
  useEffect(() => {
    if (!spoken || selected || !moved.current) return;
    const token = window.setTimeout(() => narrate(spoken), 680);
    return () => window.clearTimeout(token);
  }, [spoken, selected]);
  const playable = (id: Find) => homeOf(id) !== 'moon' || dreamOpen();
  const go = (id: Find) => {
    if (playable(id)) travel(homeOf(id), id, kids.some((k) => k.slot === owner) ? owner : null);
    else narrate('Ontdek zes dingen om naar Dromenland te gaan.');
  };
  const choose = (i: number) => {
    if (selected) {
      go(selected);
      return;
    }
    if (i === tabs) return change();
    if (home) {
      if (places[i] === 'moon' && !dreamOpen()) narrate('Ontdek zes dingen om naar Dromenland te gaan.');
      else travel(places[i]);
      return;
    }
    const id = cards[i];
    if (!id) return;
    if (found.includes(id)) {
      setSelected(id);
      narrate(keepsakes[id][0]);
    } else go(id);
  };
  useEffect(() => {
    function navigate(dir: UiNav) {
      if (dir === 'back') return close();
      if (dir === 'map') return change();
      const i = cursor.current;
      if (dir === 'confirm') return choose(i);
      if (selected) return;
      if (i === tabs) {
        set(dir === 'up' ? tabs - 1 : 0);
        return;
      }
      if (dir === 'down' || dir === 'up') {
        const j = i + (dir === 'up' ? -columns : columns);
        return set(j < 0 || j >= tabs ? tabs : j);
      }
      const j = i + (dir === 'left' ? -1 : 1);
      if (!home && (j < 0 || j >= tabs)) {
        flip(sheet + (j < 0 ? -1 : 1));
        return;
      }
      set((j + tabs) % tabs);
    }
    const off = onUiNav(navigate);
    const offAlbum = onAlbumSwitch(cycle);
    function press(e: KeyboardEvent) {
      if (e.repeat) return;
      if (e.code === 'Escape' && selected) {
        e.stopImmediatePropagation();
        close();
        return;
      }
      if (e.code === 'KeyY') {
        cycle();
        return;
      }
      if (e.code === 'KeyB' || e.code === 'Tab') {
        e.preventDefault();
        return change();
      }
      if (keyNav[e.code]) {
        e.preventDefault();
        navigate(keyNav[e.code]);
      }
    }
    window.addEventListener('keydown', press, true);
    return () => {
      off();
      offAlbum();
      window.removeEventListener('keydown', press, true);
    };
  });
  return (
    <div className="travel-overlay" role="dialog" aria-modal aria-label="Reisboek" onClick={close}>
      <section data-testid="atlas" className={'atlas' + (selected ? ' open-photo' : '')} onClick={(e) => e.stopPropagation()}>
        <header>
          <button className="turn-page" onClick={change} data-focus={focus === tabs} data-testid="change-page">
            {home ? <BookIcon /> : <MapIcon />}
            {home ? 'Foto’s' : 'Kaart'}
          </button>
          {home || selected ? (
            <h2>{selected ? keepsakes[selected][0] : 'Waar gaan we heen?'}</h2>
          ) : (
            <div className="album-owners" aria-label="Kies een fotoboek">
              {options.map((slot) => (
                <button
                  key={slot ?? 'all'}
                  data-owner={slot ?? 'all'}
                  onClick={() => pick(slot)}
                  aria-pressed={slot === owner}
                  aria-label={slot === null ? 'Onze foto’s' : 'Foto’s van speler ' + (slot + 1)}
                  title="Wisselen met Y of de bovenste actieknop"
                >
                  {slot === null ? <BookIcon /> : <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={23} />}
                </button>
              ))}
            </div>
          )}
          <button className="atlas-close" aria-label="Sluiten" onClick={close}>
            <CloseIcon size={28} />
          </button>
        </header>
        {selected ? (
          <div className="photo-detail">
            <Memory key={selected} owner={owner} id={selected} full />
            <button onClick={() => go(selected)}>
              <PlayIcon size={22} />
              Nog een keer
            </button>
          </div>
        ) : home ? (
          <div className="destinations">
            {places.map((place, i) => {
              const ids = finds.filter((id) => homeOf(id) === place);
              const done = ids.filter((id) => found.includes(id)).length;
              const locked = place === 'moon' && !dreamOpen();
              return (
                <button
                  key={place}
                  data-place={place}
                  data-focus={focus === i}
                  disabled={locked}
                  onClick={() => choose(i)}
                  onMouseEnter={() => set(i)}
                >
                  <span className="postmark">
                    <Postmark place={place} />
                    {locked && (
                      <span className="gate-lock">
                        <Padlock />
                        {found.length} / {DREAM_COST}
                      </span>
                    )}
                  </span>
                  <b>{placeName(place)}</b>
                  {done > 0 &&
                    (ids.length === 1 ? (
                      <Mark />
                    ) : (
                      <span className="town-count">
                        {done}/{ids.length}
                      </span>
                    ))}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="snap-list">
            {cards.map((id, i) => (
              <button
                key={id}
                disabled={!playable(id)}
                data-find={id}
                data-found={found.includes(id)}
                data-focus={focus === i}
                onMouseEnter={() => set(i)}
                onClick={() => choose(i)}
                title={keepsakes[id][1]}
              >
                <Memory key={String(owner) + id} owner={owner} id={id} />
                <b>{found.includes(id) ? keepsakes[id][0] : keepsakes[id][1]}</b>
              </button>
            ))}
          </div>
        )}
        {!selected && (
          <footer>
            {home ? (
              <>
                <StarIcon size={24} />
                {found.length} / {finds.length} ontdekt
              </>
            ) : (
              <>
                <button aria-label="Vorige bladzijde" onClick={() => flip(sheet - 1)}>
                  ‹
                </button>
                {sheet + 1} / {Math.ceil(finds.length / PER_PAGE)}
                <button aria-label="Volgende bladzijde" onClick={() => flip(sheet + 1)}>
                  ›
                </button>
              </>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}

function nearby(slot: number) {
  const p = players.get(slot);
  if (!p || p.isLaunched()) return '';
  const { x, z } = p.position;
  const stage = useJourney.getState().island;
  if (stage !== null && stage <= -4 && Math.hypot(x, z - 16) < 2.6) return 'Roep om naar huis te gaan!';
  if (stage === VILLAGE) {
    const cart = debugInfo.cart as { riders: unknown[]; grandpaAboard: boolean; x: number; z: number } | undefined;
    if (cart?.riders[0] === p) {
      if (cart.grandpaAboard) return 'Rijd naar de trampoline!';
      if (Math.hypot(cart.x + 10, cart.z + 4.4) < 6.65) return 'Toeter voor opa!';
    }
    if (Math.hypot(x + 13, z - 0.7) < 2.35) return 'Roep voor een foto!';
    if (Math.hypot(x + 10, z + 12) < 1.55) return 'Kies een maatje!';
    if (Math.min(Math.hypot(x + 11.9, z + 10), Math.hypot(x + 8.1, z + 10)) < 1.6) return 'Roep voor een ander meubel!';
    if (Math.hypot(x + 24, z + 10.4) < 1.6) return 'Roep bij de boomhut!';
    if (Math.hypot(x + 21, z - 19) < 3.15) return 'Roep voor een dansfeest!';
  }
  if (stage === VILLAGE && Math.hypot(x - 1.9, z + 14.25) < 3) return 'Toeter voor de bus!';
  if (stage === VILLAGE && Math.hypot(x, z - 18) < 2.65) return dreamOpen() ? 'Roep om te dromen!' : 'Vind zes sterren!';
  if (stage === DREAM && Math.hypot(x, z - 10) < 2.7) return 'Roep om naar huis te gaan!';
  return '';
}

export function DiscoveryBadge() {
  const { found, last, target } = useBook();
  const split = useViews((s) => s.split);
  const kids = useGame((s) => s.players).filter((p) => !p.bot && !p.asleep);
  const lead = kids[0];
  const [, tick] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => tick((t) => t + 1), 180);
    return () => clearInterval(timer);
  }, []);
  const picking = kids.some((p) => p.picking);
  const alert = last && gameNow() - last.at < 3200 ? last : null;
  const at = lead ? nearby(lead.slot) : '';
  const hint = at || (target ? keepsakes[target][1] : '');
  const rejoin = split && kids.length >= 2;
  const story = alert?.unlocked ? 'Dromenland is open!' : alert ? keepsakes[alert.id][0] : hint;
  useEffect(() => {
    if (!alert || !alert.shared) return;
    const token = window.setTimeout(() => narrate(alert.unlocked ? 'Dromenland is open!' : keepsakes[alert.id][0]), 420);
    return () => window.clearTimeout(token);
  }, [alert]);
  const pet = alert?.shared && friends[alert.id];
  const book = () => {
    useBook.setState({ page: 'photos' });
    useGame.getState().setMapOpen(true);
    playTap();
  };
  const key = lead?.source === 'kb1' ? 'R' : lead?.source === 'kb2' ? '/' : lead?.source === 'touch' ? '' : 'Y';
  const cue =
    key === 'Y' ? (
      <svg width="35" height="35" viewBox="0 0 42 42" aria-label="Bovenste knop" className="pad-cue">
        <circle cx="21" cy="21" r="20" fill="#284665" />
        <circle cx="21" cy="10" r="8" fill="#ffce31" stroke="#fff" strokeWidth="2" />
        <circle cx="10" cy="22" r="5" fill="#54b2ff" />
        <circle cx="32" cy="22" r="5" fill="#ff6678" />
        <circle cx="21" cy="32" r="5" fill="#50d680" />
      </svg>
    ) : (
      <span className="noise-key">{key || ACTION_UI.noise.icon}</span>
    );
  const showNoise =
    target &&
    [
      'adopt',
      'treehouse',
      'bear',
      'disco',
      'portrait',
      'water',
      'wake',
      'splash',
      'dig',
      'magic',
      'combo',
      'dream',
      'delivery',
      'prize',
      'carnival',
      'safari'
    ].includes(target);
  const cancel = () => {
    useBook.setState({ target: null, owner: null });
    playTap();
  };
  if (picking) return null;
  return (
    <div className="discovery-widget">
      <button className="read-book" onClick={book} data-testid="book" title="Foto’s en tips (B)">
        <BookIcon />
        {dreamOpen() ? (
          <>
            <StarIcon size={22} />
            {found.length}
          </>
        ) : (
          <span className="little-stars">
            {Array.from({ length: DREAM_COST }, (_, i) => (
              <StarIcon key={i} size={19} filled={found.length > i} />
            ))}
          </span>
        )}
      </button>
      {rejoin &&
        kids.map((p) => (
          <button
            key={p.slot}
            className="regroup"
            title="Naar een vriendje"
            data-testid={'rejoin-' + p.slot}
            onClick={() => callFriend(p.slot)}
            style={{ borderColor: p.color }}
          >
            <SpeciesIcon species={p.species} coat={p.coat} />
            <span>↗</span>
          </button>
        ))}
      {story && !rejoin && (
        <button
          className={'discovery-toast' + (alert ? ' new-find' : '')}
          key={alert?.at ?? story}
          onClick={alert ? book : target ? cancel : () => narrate(story)}
        >
          {alert && kids.length > 1 && (
            <PlayerShapeIcon shape={PLAYER_SHAPES[alert.slot]} color={PLAYER_COLORS[alert.slot]} size={23} />
          )}
          {pet ? (
            <SpeciesIcon species={pet} />
          ) : alert ? (
            <FindArt id={alert.id} />
          ) : target && !at ? (
            <FindArt id={target} />
          ) : at === 'Vind zes sterren!' ? (
            <StarIcon />
          ) : (
            cue
          )}
          {showNoise && !alert && !at && cue}
          <span>{story}</span>
          {target && !alert && <CloseIcon size={19} />}
        </button>
      )}
    </div>
  );
}

export function Excursion() {
  const { target, last } = useBook();
  const [, tick] = useState(0);
  useEffect(() => {
    if (!last) return;
    const timer = window.setInterval(() => {
      tick((t) => t + 1);
      if (gameNow() - last.at > 3300) window.clearInterval(timer);
    }, 400);
    return () => clearInterval(timer);
  }, [last]);
  const alert = last && gameNow() - last.at < 3200 ? last : null;
  const id = alert?.id ?? target;
  if (!id) return null;
  return (
    <button className="trip-card" onClick={() => useBook.setState({ target: null, last: null })}>
      <FindArt id={id} />
      {keepsakes[id][alert ? 0 : 1]}
      <CloseIcon size={16} />
    </button>
  );
}
