import { actionLabels as labels } from './padLabels';
import { padIdOf } from '../game/input';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { useEffect, useRef, useState } from 'react';
import { playTap } from '../game/audio';
import { usePhotos } from '../game/photo';
import { canNavigateMap, onAlbumSwitch, onUiNav, type UiNav } from '../game/input';
import { useJourney } from '../game/islands/journey';
import { startChick, pauseChick, useChick, chickHints } from '../game/quests/ChickQuest';
import { startBeacon, pauseBeacon, useBeacon, beaconHints } from '../game/quests/BeaconQuest';
import { IslandMap } from './Journey';
import { loadJson } from '../game/storage';
import { useGame } from '../game/store';
import { dreamOpen, DREAM_COST, finds, keepsakes, useBook, type Find } from '../game/village/book';
import { homeOf, narrate, placeName, places, travel, parkHop } from '../game/village/places';
import { ParkPostcard, parkCards } from './ParkPostcard';
import { AlbumIcon, StickerAlbum, PadHint } from './Stickers';

import { Postmark } from './Postmark';
import { FindArt } from './FindArt';

import { CloseIcon, CameraIcon, PlayIcon } from './Icons';
import { MapIcon, ParkMap } from './ParkMap';

import { keyNav } from './mapKeys';
import './atlas.css';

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

import { WalkingMap } from './WalkingMap';
const legacy = [...places.filter((p) => p !== 'forest' && p !== 'carnival' && p !== 'park'), 'wheel', 'park'] as const;
const parkWorld = ['home', 'yard', 'farm', 'beach', 'winter', 'dino', 'moon', 'forest', 'wheel', 'quests'] as const;
type Destination = (typeof parkWorld)[number] | (typeof legacy)[number];
const destinationName = (id: Destination) => (id === 'wheel' ? 'Reuzenrad' : id === 'quests' ? 'Avonturen' : placeName(id));
type Panel = 'quests' | 'walk' | 'main' | 'park' | 'islands' | 'trail' | 'stickers' | 'camera';
const names = ['Kaart', 'Onze foto’s', 'Stickers'];
const chapters = ['main', 'camera', 'stickers'] as const;

// Keep the village and its outings together. Updating a collection never moves
// another picture. Newly added finds still appear, even before a spread is chosen.
const order: Find[] = [
  'cat',
  'wake',
  'cuddle',
  'wash',
  'decor',
  'roof',
  'adopt',
  'treehouse',
  'cart',
  'taxi',
  'crash',
  'freeze',
  'delivery',
  'ice',
  'visitor',
  'portrait',
  'bounce',
  'circus',
  'egg',
  'bear',
  'button',
  'disco',
  'firetruck',
  'water',
  'ducks',
  'splash',
  'herd',
  'mud',
  'dig',
  'magic',
  'combo',
  'forest',
  'farm',
  'harvest',
  'beach',
  'castle',
  'winter',
  'sled',
  'carnival',
  'prize',
  'crane',
  'truck',
  'tower',
  'dino',
  'safari',
  'float',
  'whale',
  'dream'
];
const sequence = order.concat(finds.filter((id) => !order.includes(id)));

export function Atlas() {
  const { found: shared, personal, page } = useBook();
  const connected = useJourney((s) => s.island !== null && s.island < 0);
  const world: readonly Destination[] = connected ? parkWorld : legacy;
  const chick = useChick();
  const beacon = useBeacon();
  const adventures = [
    {
      id: 'chick',
      title: 'Red het kuiken',
      route: 'Boerderij → Sneeuwberg → Boerderij',
      hint: chickHints[chick.stage],
      done: chick.done && !chick.stage
    },
    {
      id: 'beacon',
      title: 'Drie lichtjes',
      route: 'Baai → Kermis → Dinovallei',
      hint: beaconHints[beacon.stage === 4 ? 1 : beacon.stage || 1],
      done: beacon.stage === 4
    },
    { id: 'carnival', title: 'Mik en gooi', route: 'Kermis', hint: keepsakes.prize[1], done: shared.includes('prize') }
  ] as const;
  const kids = useGame((s) => s.players).filter((p) => !p.bot && !p.asleep);
  const source = useGame((s) => s.mapSource);
  const pad = source?.startsWith('pad');
  const keys = pad && source ? labels(padIdOf(source)) : null;
  const opener = kids.find((p) => p.source === source);
  const [owner, pickOwner] = useState<number | null>(null);
  const [panel, setPanel] = useState<Panel>('main');
  const photos = usePhotos((s) => s.photos);
  const [sheet, setSheet] = useState(0);
  const [zoom, setZoom] = useState<number | null>(null);
  const [selected, setSelected] = useState<Find | null>(null);
  const [focus, setFocus] = useState(0);
  const cursor = useRef(0);
  const moved = useRef(false);
  const quests = panel === 'quests';
  const camera = panel === 'camera';
  const home = panel === 'main' && page === 'places';
  const book = panel === 'main' && !home;
  const park = panel === 'park';
  const detail = selected !== null || zoom !== null;
  const found = owner === null || !book ? shared : personal[owner];
  const options = [null, ...[0, 1, 2, 3].filter((slot) => kids.some((p) => p.slot === slot) || personal[slot].length > 0)];
  const cards = sequence.slice(sheet * PER_PAGE, (sheet + 1) * PER_PAGE);
  const film = photos
    .slice()
    .reverse()
    .slice(sheet * PER_PAGE, (sheet + 1) * PER_PAGE);
  const pages = Math.max(1, Math.ceil((camera ? photos.length : sequence.length) / PER_PAGE));
  const tabs = quests
    ? adventures.length
    : park
      ? parkCards.length
      : home
        ? world.length
        : camera
          ? Math.max(film.length, 1)
          : cards.length;
  const tabsForWalk = world.length + 1;
  const portrait = window.matchMedia('(max-aspect-ratio:4/5)').matches;
  const columns = quests ? (portrait ? 1 : 3) : portrait ? 2 : home ? 5 : 4;
  function set(n: number) {
    moved.current = true;
    cursor.current = n;
    setFocus(n);
  }
  function show(next: Panel, index = 0) {
    setSelected(null);
    setZoom(null);
    setSheet(0);
    setPanel(next);
    set(index);
    playTap();
  }
  function flip(n: number) {
    setSheet((n + pages) % pages);
    set(0);
    playTap();
  }
  function pick(slot: number | null) {
    setSelected(null);
    pickOwner(slot);
    playTap();
    narrate(slot === null ? 'Ons boek' : ['Rood', 'Blauw', 'Groen', 'Geel'][slot]);
  }
  function change() {
    if (quests || park || camera) {
      show('main', quests ? world.indexOf('quests') : park ? world.indexOf('park') : 0);
      return;
    }
    show('main');
    useBook.setState({ page: home ? 'photos' : 'places' });
  }
  function close() {
    if (detail) {
      setSelected(null);
      setZoom(null);
      playTap();
      return;
    }
    if (quests || park || camera) {
      change();
      return;
    }
    useGame.getState().setMapOpen(false);
  }
  const playable = (id: Find) => homeOf(id) !== 'moon' || dreamOpen();
  const go = (id: Find) => {
    if (playable(id)) travel(homeOf(id), id, kids.some((k) => k.slot === owner) ? owner : null);
    else narrate('Ontdek zes dingen om naar Dromenland te gaan.');
  };
  function choose(i: number) {
    if (selected) return go(selected);
    if (zoom !== null) return close();
    if (home && i === tabsForWalk) return show('walk');
    if (i >= tabs) {
      if (!book || i === tabs) return change();
      return show(chapters[i - tabs]);
    }
    if (home) {
      const place = world[i];
      if (place === 'wheel') return travel('carnival', null, null, true);
      if (place === 'quests' || place === 'park' || place === 'islands') return show(place);
      if (place === 'moon' && !dreamOpen()) return narrate('Ontdek zes dingen om naar Dromenland te gaan.');
      travel(place);
      return;
    }
    if (quests) {
      const { id, hint } = adventures[i];
      if (id !== 'chick') pauseChick(true);
      if (id !== 'beacon') pauseBeacon(true);
      if (id === 'carnival') return travel('carnival');
      if (id === 'chick') startChick();
      else startBeacon();
      useGame.getState().setMapOpen(false);
      playTap();
      narrate(hint);
      return;
    }
    if (park) {
      const id = parkCards[i][0];
      if (id === 'trail') return show('trail');
      if (id === 'free' || id === 'forest') return travel(id === 'free' ? 'park' : 'forest');
      if (id === 'carnival') return travel(id);
      parkHop(id);
      return;
    }
    if (camera) {
      if (film[i]) setZoom(i);
      else {
        useGame.getState().setMapOpen(false);
        usePhotos.getState().request();
      }
      return;
    }
    const id = cards[i];
    if (!id) return;
    if (found.includes(id)) {
      setSelected(id);
      narrate(keepsakes[id][0]);
    } else go(id);
  }
  const spoken =
    focus >= tabs
      ? book
        ? names[focus - tabs]
        : camera
          ? 'Terug naar je boek'
          : home
            ? focus === tabsForWalk
              ? 'Wandelkaart'
              : 'Avonturenboek'
            : 'Kaart'
      : home
        ? destinationName(world[focus])
        : quests
          ? adventures[focus].title + '. ' + adventures[focus].hint
          : park
            ? parkCards[focus]?.[1]
            : book && cards[focus]
              ? keepsakes[cards[focus]][found.includes(cards[focus]) ? 0 : 1]
              : null;
  useEffect(() => {
    if (!spoken || detail || !moved.current || !(book || home || park || quests || camera)) return;
    const token = window.setTimeout(() => narrate(spoken), 680);
    return () => window.clearTimeout(token);
  }, [spoken, detail, book, home, park, quests, camera]);
  useEffect(() => {
    if (panel === 'walk') {
      const back = () => show('main', tabsForWalk);
      const off = onUiNav((dir) => {
        if (dir === 'back' || dir === 'confirm' || dir === 'map') back();
      });
      function key(e: KeyboardEvent) {
        if (
          !e.repeat &&
          canNavigateMap(e) &&
          (['Escape', 'KeyB', 'Tab', 'Numpad4'].includes(e.code) || keyNav[e.code] === 'back' || keyNav[e.code] === 'confirm')
        ) {
          e.stopImmediatePropagation();
          e.preventDefault();
          back();
        }
      }
      window.addEventListener('keydown', key, true);
      return () => {
        off();
        window.removeEventListener('keydown', key, true);
      };
    }
    if (!home && !book && !park && !quests && !camera) return;
    function navigate(dir: UiNav) {
      if (dir === 'back') return close();
      if (dir === 'map') return change();
      const i = cursor.current;
      if (dir === 'confirm') return choose(i);
      if (detail) return;
      if (i >= tabs) {
        if (home && (dir === 'left' || dir === 'right')) return set(i === tabs ? tabsForWalk : tabs);
        if (!tabs) return;
        if (book && (dir === 'left' || dir === 'right')) return set(tabs + ((i - tabs + (dir === 'left' ? 2 : 1)) % 3));
        if (book && i === tabs + 1 && dir === 'up') return set(Math.max(0, tabs - columns));
        set(dir === 'up' ? tabs - 1 : 0);
        return;
      }
      if (dir === 'down' || dir === 'up') {
        const j = i + (dir === 'up' ? -columns : columns);
        if (home && j < 0 && i > 0) return set(tabsForWalk);
        if (book && j >= tabs) return set(tabs + (i % columns < columns / 2 ? 1 : 2));
        return set(j < 0 || j >= tabs ? tabs : j);
      }
      const j = i + (dir === 'left' ? -1 : 1);
      if ((book || (camera && photos.length > 0)) && (j < 0 || j >= tabs)) {
        flip(sheet + (j < 0 ? -1 : 1));
        if (j < 0) set(sheet === 0 ? ((camera ? photos.length : sequence.length) - 1) % PER_PAGE : PER_PAGE - 1);
        return;
      }
      set((j + tabs) % tabs);
    }
    const cycle = () => {
      if (book) pick(options[(options.indexOf(owner) + 1) % options.length]);
    };
    const off = onUiNav(navigate),
      offAlbum = onAlbumSwitch(cycle);
    function press(e: KeyboardEvent) {
      if (keyNav[e.code]) e.preventDefault();
      if (e.repeat || !canNavigateMap(e)) return;
      if (e.code === 'Escape' && (detail || park || quests || camera)) {
        e.stopImmediatePropagation();
        close();
        return;
      }
      if (e.code === 'KeyY') return cycle();
      if (e.code === 'KeyB' || e.code === 'Tab' || e.code === 'Numpad4') {
        e.preventDefault();
        return change();
      }
      if (keyNav[e.code]) navigate(keyNav[e.code]);
    }
    window.addEventListener('keydown', press, true);
    return () => {
      off();
      offAlbum();
      window.removeEventListener('keydown', press, true);
    };
  });
  useEffect(() => {
    document.querySelector('.atlas [data-focus="true"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [panel, focus, sheet]);
  if (panel === 'walk') return <WalkingMap back={() => show('main', tabsForWalk)} />;
  if (panel === 'islands') return <IslandMap onBack={() => show('main', world.indexOf('islands'))} />;
  if (panel === 'trail') return <ParkMap onBack={() => show('park', parkCards.length - 1)} />;
  if (panel === 'stickers')
    return (
      <StickerAlbum
        onBack={() => show('main')}
        onWorld={() => {
          useBook.setState({ page: 'places' });
          show('main');
        }}
      />
    );
  return (
    <div
      className="travel-overlay"
      role="dialog"
      aria-modal
      aria-label="Avonturenboek"
      onClick={() => useGame.getState().setMapOpen(false)}
    >
      <section data-testid="atlas" className={'atlas' + (detail ? ' open-photo' : '')} onClick={(e) => e.stopPropagation()}>
        <header>
          <button
            className="turn-page"
            aria-label={home || camera ? 'Boek' : 'Kaart'}
            onClick={change}
            data-focus={focus === tabs}
            data-testid="change-page"
          >
            {home || camera ? <BookIcon /> : <MapIcon />}
            <span>{home || camera ? 'Boek' : 'Kaart'}</span>
            {pad && <PadHint side="left" />}
          </button>
          {book && !selected ? (
            <div className="album-owners" aria-label="Kies een fotoboek">
              {pad && <PadHint side="up" />}
              {options.map((slot) => (
                <button
                  key={slot ?? 'all'}
                  data-owner={slot ?? 'all'}
                  onClick={() => pick(slot)}
                  aria-pressed={slot === owner}
                  aria-label={slot === null ? 'Ons boek' : 'Foto’s van speler ' + (slot + 1)}
                  title="Wisselen met de bovenste actieknop"
                >
                  {slot === null ? <BookIcon /> : <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={23} />}
                </button>
              ))}
            </div>
          ) : home ? (
            <button
              className="turn-page"
              data-place="walk"
              data-focus={focus === tabsForWalk}
              onClick={() => show('walk')}
              onMouseEnter={() => set(tabsForWalk)}
            >
              <MapIcon /> Wandelkaart
            </button>
          ) : (
            <h2>
              {selected
                ? keepsakes[selected][0]
                : camera
                  ? 'Onze foto’s'
                  : quests
                    ? 'Kies een avontuur'
                    : park
                      ? 'In het speelpark'
                      : 'Waar gaan we heen?'}
            </h2>
          )}
          <div className="atlas-corner">
            {opener && kids.length > 1 && (
              <div className="atlas-driver" title="Wie kiest?" data-map-owner={opener.slot}>
                <PlayerShapeIcon color={opener.color} shape={PLAYER_SHAPES[opener.slot]} size={25} />
              </div>
            )}
            <button className="atlas-close" aria-label="Sluiten" onClick={close}>
              {keys ? <b style={{ fontSize: '1.2em' }}>{keys[1]}</b> : <CloseIcon size={28} />}
            </button>
          </div>
        </header>
        {selected ? (
          <div className="photo-detail">
            <Memory key={selected} owner={owner} id={selected} full />
            <button onClick={() => go(selected)}>
              <PlayIcon size={22} /> Nog een keer
            </button>
          </div>
        ) : camera ? (
          zoom !== null && film[zoom] ? (
            <div className="photo-detail">
              <button className="film-large" onClick={close}>
                <img src={film[zoom].url} alt="Groepsfoto" />
              </button>
            </div>
          ) : film.length ? (
            <div className="snap-list film-strip">
              {film.map((photo, i) => (
                <button key={photo.id} data-focus={i === focus} onClick={() => choose(i)} onMouseEnter={() => set(i)}>
                  <span className="snapshot">
                    <img src={photo.url} alt={'Groepsfoto ' + (sheet * PER_PAGE + i + 1)} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="photo-detail empty-film">
              <CameraIcon size={65} />
              <p>Maak een foto met de roze camera!</p>
              <button data-focus={focus === 0} onClick={() => choose(0)}>
                <CameraIcon />
                Maak een foto
              </button>
            </div>
          )
        ) : quests ? (
          <div className="destinations" style={{ gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))' }}>
            {adventures.map(({ id, title, route, hint, done }, i) => (
              <button
                key={id}
                data-quest={id}
                data-place={id === 'carnival' ? id : undefined}
                data-focus={focus === i}
                onClick={() => choose(i)}
                onMouseEnter={() => set(i)}
                style={{ paddingBottom: '.5em', gap: '.16em' }}
              >
                <span className="postmark" style={{ width: portrait ? '48%' : '100%', background: '#9de7ff' }}>
                  {id === 'chick' ? <ParkPostcard id="coop" /> : id === 'beacon' ? <Postmark place="beach" /> : <FindArt id="ducks" />}
                </span>
                <b>{title}</b>
                <span style={{ color: '#226979', fontSize: '.76em' }}>{route}</span>
                <span style={{ padding: '.35em .6em', fontSize: '.87em', lineHeight: 1.15 }}>{hint}</span>
                {done && <Mark />}
              </button>
            ))}
          </div>
        ) : park ? (
          <div className="destinations park-cards">
            {parkCards.map(([id, label], i) => (
              <button
                key={id}
                data-place={id === 'forest' || id === 'carnival' ? id : undefined}
                data-park={id}
                data-focus={focus === i}
                onClick={() => choose(i)}
                onMouseEnter={() => set(i)}
              >
                <span className="postmark">
                  <ParkPostcard id={id} />
                </span>
                <b>{label}</b>
              </button>
            ))}
          </div>
        ) : home ? (
          <div className="destinations">
            {world.map((place, i) => {
              if (place === 'wheel' || place === 'quests')
                return (
                  <button key={place} data-place={place} data-focus={focus === i} onClick={() => choose(i)} onMouseEnter={() => set(i)}>
                    <span className="postmark">{place === 'wheel' ? <Postmark place="carnival" /> : <ParkPostcard id="trail" />}</span>
                    <b>{destinationName(place)}</b>
                  </button>
                );
              const ids = finds.filter(
                (id) => homeOf(id) === place || (place === 'park' && ['forest', 'carnival'].includes(homeOf(id)))
              );
              const done = ids.filter((id) => shared.includes(id)).length;
              const locked = place === 'moon' && !dreamOpen();
              return (
                <button
                  key={place}
                  data-place={place}
                  data-testid={place === 'home' ? 'home' : undefined}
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
                        {shared.length} / {DREAM_COST}
                      </span>
                    )}
                  </span>
                  <b>
                    {placeName(place)}
                    {place === 'islands' || place === 'park' ? ' ›' : ''}
                  </b>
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
        {!detail && (
          <footer>
            {keys && (
              <span data-confirm={keys[0]} style={{ display: 'flex', gap: 4, alignItems: 'center', marginRight: 8 }}>
                <b style={{ background: '#117853', color: 'white', borderRadius: '50%', padding: '.15em .38em' }}>{keys[0]}</b>✓
              </span>
            )}
            {home ? (
              <>
                <BookIcon />
                {kids.length>1?'Samen op reis':shared.length+' / '+finds.length+' ontdekt'}
              </>
            ) : park || quests ? (
              <button className="chapter" onClick={change}>
                <MapIcon /> Kaart
              </button>
            ) : (
              <>
                {book && (
                  <button
                    className="chapter"
                    aria-label="Foto’s"
                    data-testid="chapter-camera"
                    data-focus={focus === tabs + 1}
                    onClick={() => show('camera')}
                  >
                    <CameraIcon />
                    <span>Foto’s</span>
                  </button>
                )}
                {pages > 1 && (
                  <>
                    <button aria-label="Vorige bladzijde" onClick={() => flip(sheet - 1)}>
                      ‹
                    </button>
                    {sheet + 1} / {pages}
                    <button aria-label="Volgende bladzijde" onClick={() => flip(sheet + 1)}>
                      ›
                    </button>
                  </>
                )}
                {book && (
                  <button
                    className="chapter"
                    aria-label="Stickers"
                    data-testid="chapter-stickers"
                    data-focus={focus === tabs + 2}
                    onClick={() => show('stickers')}
                  >
                    <AlbumIcon />
                    <span>Stickers</span>
                  </button>
                )}
              </>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}
