import { travel } from '../game/village/places';
import { HomeIcon } from './Icons';
import { useEffect, useRef, useState } from 'react';
import { playTap } from '../game/audio';
import { onUiNav, type UiNav } from '../game/input';
import { ISLANDS, useJourney } from '../game/islands/journey';
import { useGame } from '../game/store';
import { CloseIcon } from './Icons';
import { MapIcon } from './ParkMap';

export function Objective() {
  const { island, found, won, party, passport } = useJourney();
  const source = useGame((s) => s.players.find((p) => !p.bot)?.source);
  const key = source === 'kb1' ? ' (R)' : source === 'kb2' ? ' (/)' : source === 'touch' ? '' : ' (Y)';
  const picking = useGame((s) => s.players.some((p) => p.picking));
  if (island === null || picking) return null;
  const def = ISLANDS[island];
  const ready = found.length === def.stops.length;
  const bonus = passport.bonus.includes(island);
  return (
    <button className="island-goal" data-testid="objective" onClick={() => useGame.getState().setMapOpen(true)}>
      <span className="emoji">{party && !bonus ? '📣' : won ? '⭐' : ready ? ['🍄', '🦆', '🚀'][island] : def.icon}</span>
      <span aria-live="polite">
        <small>{party && !bonus ? 'Bonus' : def.name}</small>
        {party ? (bonus ? 'Kies een eiland ›' : 'Maak geluid op geel' + key) : won ? def.prize : ready ? def.finish : def.task}
      </span>
      {!ready && (
        <span className="tokens" aria-label={found.length + ' van 3'}>
          {def.stops.map((_, i) => (
            <i key={i} data-full={i < found.length} />
          ))}
        </span>
      )}
    </button>
  );
}

const keys: Record<string, UiNav> = {
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyW: 'up',
  KeyS: 'down',
  Enter: 'confirm',
  Space: 'confirm',
  NumpadEnter: 'confirm',
  KeyK: 'confirm',
  Backspace: 'back'
};

function Postcard({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 192 130" aria-hidden>
      <path d="M0 0h192v130H0z" fill={['#58ceff', '#4fd6f7', '#94aaf8'][i]} />
      <circle cx="148" cy="33" r="20" fill="#ffdf4c" />
      <path fill="#fff" d="M0 51q8-30 30-22 22-24 34 3 19 0 18 19ZM120 64q2-18 20-15 14-21 32-3 15-6 20 9v9Z" />
      <path d="M0 95Q30 46 69 84T149 82Q175 58 192 76V130H0Z" fill={i === 2 ? '#cee8ff' : '#54c486'} />
      <path d="M0 99h192v31H0z" fill="#1ebbea" />
      <ellipse cx="96" cy="103" rx="83" ry="19" fill={['#a6e442', '#ffe393', '#fff'][i]} />
      {i === 1 ? (
        <>
          <path d="M75 100l9-61h24l10 61Z" fill="#fff" />
          <path d="M82 53h29l3 15H80ZM78 83h37l3 17H75Z" fill="#f54242" />
          <path d="M80 43V26h32v17Z" fill="#ffda3b" stroke="#154472" strokeWidth="5" />
          <path d="M75 26l21-16 21 16Z" fill="#f54242" />
        </>
      ) : (
        <>
          {(i === 0 ? [96] : [57, 135, 96]).map((x) => (
            <g key={x} transform={'translate(' + x + ' 100) scale(' + (x === 96 ? 1 : 0.72) + ')'}>
              <path d="M-25 0l6-52h38l6 52" fill="#fff2ce" />
              <path d="M-27-50L0-82 27-50Z" fill={i === 0 ? '#eb402e' : '#7156cc'} />
              <path d="M-7 0v-14a7 7 0 0114 0V0" fill="#794835" />
            </g>
          ))}
          {i === 0 && (
            <g transform="translate(96 47) rotate(34)">
              {[0, 90, 180, 270].map((a) => (
                <path key={a} transform={'rotate(' + a + ')'} d="M0 0v-41h11v28H0" fill="white" stroke="#8c543c" strokeWidth="3" />
              ))}
              <circle r="7" fill="#ffbe1d" />
            </g>
          )}
        </>
      )}
    </svg>
  );
}

export function IslandMap() {
  const { island, passport, won } = useJourney();
  const close = useGame((s) => s.setMapOpen);
  const [focus, setFocus] = useState(won ? Math.min((island ?? 0) + 1, ISLANDS.length) : (island ?? 0));
  const cursor = useRef(focus);
  const cleared = passport.cleared;
  const select = (i: number) => {
    if (i > cleared && i < ISLANDS.length) return;
    if (i === ISLANDS.length + 1) return close(false);
    if (i === ISLANDS.length) useJourney.getState().visit(null);
    else if (i !== island || won) {
      useJourney.getState().visit(i);
      if (i === island) useGame.getState().resetPark();
    }
    close(false);
    playTap();
  };
  useEffect(() => {
    const nav = (dir: UiNav) => {
      if (dir === 'map') return travel('home');
      if (dir === 'back') return close(false);
      if (dir === 'confirm') return select(cursor.current);
      const n = Math.min(cleared + 1, ISLANDS.length);
      const last = ISLANDS.length;
      const bonus = won ? last + 1 : last;
      const i = cursor.current;
      if (dir === 'down' || dir === 'up') cursor.current = i >= last ? 0 : bonus;
      else if (i === bonus && won) cursor.current = dir === 'right' ? 0 : last;
      else if (dir === 'right') cursor.current = i === last ? (won ? bonus : 0) : i === n - 1 ? last : i + 1;
      else cursor.current = i === last ? n - 1 : i === 0 ? bonus : i - 1;
      setFocus(cursor.current);
    };
    const off = onUiNav(nav);
    const key = (e: KeyboardEvent) => {
      if (e.code==='KeyH' && !e.repeat)return travel('home');
      if (!e.repeat && keys[e.code]) {
        e.preventDefault();
        nav(keys[e.code]);
      }
    };
    window.addEventListener('keydown', key);
    return () => {
      off();
      window.removeEventListener('keydown', key);
    };
  }, [close, island, won, cleared]);
  return (
    <div className="map-overlay" role="dialog" aria-modal="true" aria-label="Speeleilanden" onClick={() => close(false)}>
      <section className="passport" onClick={(e) => e.stopPropagation()}>
        <button className="trip-home" title="Naar de buurt" data-testid="home" onClick={()=>travel('home')}><HomeIcon size={22}/></button>
        <button className="map-close" aria-label="Sluiten" onClick={() => close(false)}>
          <CloseIcon />
        </button>
        <h2>
          {won
            ? passport.bonus.length === ISLANDS.length
              ? 'Alle bekers verdiend!'
              : cleared === ISLANDS.length
                ? 'Alle eilanden gehaald!'
                : ISLANDS[island!].prize
            : 'Kies je eiland'}
        </h2>
        <div className="postcards">
          {ISLANDS.map((def, i) => (
            <button key={i} disabled={i > cleared} data-focus={focus === i} onClick={() => select(i)}>
              <Postcard i={i} />
              <b className="emoji">{passport.bonus.includes(i) ? '🏆' : i < cleared ? '⭐' : i > cleared ? '🔒' : def.icon}</b>
              {def.name}
            </button>
          ))}
        </div>
        {won && (
          <button className="visit-park extra" data-focus={focus === ISLANDS.length + 1} onClick={() => close(false)}>
            <span className="emoji">📣</span> Bonusstunt
          </button>
        )}
        <button className="visit-park" data-focus={focus === ISLANDS.length} onClick={() => select(ISLANDS.length)}>
          <MapIcon /> Vrij spelen in het park
        </button>
      </section>
    </div>
  );
}
