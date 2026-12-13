import { keyNav } from './mapKeys';
import { useBook } from '../game/village/book';
import { travel } from '../game/village/places';
import { inAdventure, useJourney } from '../game/islands/journey';
import { useEffect, useRef, useState } from 'react';
import { playTap } from '../game/audio';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { useGuide } from '../game/guide';
import { canNavigateMap, onUiNav, type UiNav } from '../game/input';
import { players } from '../game/runtime';
import { useGame } from '../game/store';
import { locationOf, STOPS, trailFrom } from '../game/trails';
import { CloseIcon } from './Icons';
import { PlayerShapeIcon } from './PlayerShapeIcon';

export function MapIcon() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17" />
    </svg>
  );
}

const point = ([x, z]: [number, number]) => ({ left: (x + 94) / 1.88 + '%', top: (z + 78) / 1.56 + '%' });

function choose(i: number) {
  const island = useJourney.getState().island;
  if (!useGame.getState().mapOpen || (island !== null && island < 0)) return;
  if (island !== null) travel('park');
  useBook.setState({ target: null, owner: null });
  if (i === STOPS.length) useGuide.getState().stop();
  else useGuide.getState().explore(i);
  useGame.getState().setMapOpen(false);
  playTap();
}

/** The map is paused. Markers use the same coordinates and player shapes as the park. */
export function ParkMap({ onBack }: { onBack: () => void }) {
  const close = useGame((s) => s.setMapOpen);
  const trail = useGuide((s) => s.trail);
  const [focus, setFocus] = useState(() => (trail ? STOPS.indexOf(trail.stops[0]) : 0));
  const index = useRef(focus);
  const preview = focus < STOPS.length ? trailFrom(focus).stops : [];
  useEffect(() => {
    const navigate = (dir: UiNav) => {
      const i = index.current;
      if (dir === 'map') return onBack();
      if (dir === 'back') return onBack();
      if (dir === 'confirm') return choose(i);
      if (i === STOPS.length) index.current = dir === 'up' ? 7 : 1;
      else if (dir === 'down' && i >= 6 && trail) index.current = STOPS.length;
      else if (dir === 'up' || dir === 'down') index.current = (i + (dir === 'up' ? 6 : 3)) % 9;
      else index.current = i - (i % 3) + ((i + (dir === 'left' ? 2 : 1)) % 3);
      setFocus(index.current);
    };
    const off = onUiNav(navigate);
    const onKey = (e: KeyboardEvent) => {
      if (keyNav[e.code]) e.preventDefault();
      if (!canNavigateMap(e) || e.repeat) return;
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        onBack();
        return;
      }
      if (e.code === 'KeyH') return travel('home');
      if (keyNav[e.code]) navigate(keyNav[e.code]);
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      off();
      window.removeEventListener('keydown', onKey, true);
    };
  }, [close, trail, onBack]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Parkkaart"
      data-testid="park-map"
      className="map-overlay"
      onClick={() => close(false)}
    >
      <section className="map-sheet" onClick={(event) => event.stopPropagation()}>
        <header>
          <MapIcon /> Kies je speurtocht
        </header>
        <button className="trip-home" title="Speelpark" data-testid="back-park" onClick={onBack}>
          <MapIcon />
        </button>
        <button className="map-close" aria-label="Sluiten" onClick={() => close(false)}>
          <CloseIcon />
        </button>
        <div className="map-field">
          <svg viewBox="-94 -78 188 156" preserveAspectRatio="none" aria-hidden>
            <path fill="#fffdf3" d="M-25 -78H58L34 -44Q12 -23 -25 -47Z" />
            <path fill="#ffe392" d="M-95 53 Q-53 63 -29 36T38 43T95 50V80H-95Z" />
            <path fill="#55c8f5" d="M-95 59 Q-32 64 -17 44T9 49Q8 66 95 56V80H-95Z" />
            <path d="M22 -52C20 -14 30 -5 24 20S27 44 26 70" fill="none" stroke="#55c8f5" strokeWidth="7" />
            <g stroke="#fff4cc" strokeWidth="4" fill="none" strokeLinejoin="round">
              <path d="M-50 -26L12 -56 58 -44 60 -4 56 38 -4 44 -50 36 -58 6Z" />
              <path d="M12 -56L-6 0 -4 44M-58 6L-6 0 60 -4" />
            </g>
            <polyline
              points={preview.map((stop) => locationOf(stop).join(',')).join(' ')}
              fill="none"
              stroke="#175490"
              strokeWidth="2"
              strokeDasharray="1 4"
              strokeLinecap="round"
            />
          </svg>
          {STOPS.map((stop, i) => (
            <button
              key={stop.zone}
              style={point(locationOf(stop))}
              aria-label={stop.name}
              data-zone={stop.zone}
              data-focus={focus === i}
              onClick={() => choose(i)}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse') setFocus((index.current = i));
              }}
            >
              <span className="emoji">{stop.icon}</span>
            </button>
          ))}
          {!inAdventure() &&
            [...players.values()]
              .filter((p) => !p.bot)
              .map((p) => (
                <span className="map-kid" key={p.slot} style={point([p.position.x, p.position.z])}>
                  <PlayerShapeIcon shape={PLAYER_SHAPES[p.slot]} color={PLAYER_COLORS[p.slot]} size={23} />
                </span>
              ))}
        </div>
        <footer>
          {preview.map((s) => (
            <span className="emoji" key={s.zone}>
              {s.icon}
            </span>
          ))}
          <span className="emoji">{preview.length ? '🎉' : '🐾'}</span>
          {trail && (
            <button data-focus={focus === STOPS.length} onClick={() => choose(STOPS.length)}>
              Stop tocht
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}

export function TrailBadge() {
  const trail = useGuide((s) => s.trail);
  if (!trail) return null;
  return (
    <button
      className="trail-badge pointer-events-auto"
      title="Stop tocht"
      onClick={() => useGuide.getState().stop()}
      data-testid="trail-badge"
    >
      {trail.stops.map((s, i) => (
        <span key={s.zone} className="emoji" data-current={i === trail.index}>
          {i < trail.index ? '✅' : s.icon}
        </span>
      ))}
      <CloseIcon size={16} />
    </button>
  );
}
