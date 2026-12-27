import { useEffect, useMemo, useRef, useState } from 'react';
import { playBell, playTap, playXylo } from '../game/audio';
import { project, sameFilm, toggleHeart, useCinema } from '../game/cinema/library';
import { highlights, type Clip } from '../game/cinema/reel';
import { leaveStudio, studioLabels, useStudio, useStudioControls } from '../game/play/studio';
import { SpeciesIcon } from './SpeciesIcon';
import './CinemaPanel.css';

const paths = {
  play: 'M6 3L21 12L6 21Z',
  pause: 'M5 4H10V20H5ZM14 4H19V20H14Z',
  heart: 'M12 21C9 19 2 14 2 8A5.2 5.2 0 0 1 12 6A5.2 5.2 0 0 1 22 8C22 14 15 19 12 21Z',
  exit: 'M5 2H15V6H9V18H15V22H5ZM13 10H17V6L23 12L17 18V14H13Z',
  repeat: 'M5 7A9 9 0 1 1 3 15L7 14A5 5 0 1 0 8 10L11 13H2V4Z',
  reel: 'M2 3H22V21H2ZM4 5V8H6V5ZM4 11V13H6V11ZM4 16V19H6V16ZM18 5V8H20V5ZM18 11V13H20V11ZM18 16V19H20V16ZM9 8V16L16 12Z'
};
function Icon({ name, outline }: { name: keyof typeof paths; outline?: boolean }) {
  return <svg viewBox="0 0 24 24" aria-hidden>
    <path d={paths[name]} fill={outline ? 'none' : 'currentColor'} stroke="currentColor"
      strokeWidth={outline ? 2 : 0.6} strokeLinejoin="round" fillRule="evenodd" />
  </svg>;
}

export function CinemaPanel({ slot }: { slot: number }) {
  const { recent, favorites, current, program, paused, ended, temporary } = useCinema();
  const viewers = useStudio(s => s.watching);
  const latest = useMemo(() => highlights(recent), [recent]);
  const [focus, setFocus] = useState(0);
  const [remove, setRemove] = useState(false);
  const [full, setFull] = useState(false);
  const [choose, back] = studioLabels(slot);
  const heart = favorites.some(f => sameFilm(f, program));
  const stick = useRef(0);
  useEffect(() => {
    if (!current && (latest.length || favorites.length)) project(latest.length ? latest : favorites[0]);
  }, [latest, favorites, current]);
  useEffect(() => {
    setFocus(0);
    setRemove(false);
    setFull(false);
  }, [slot]);
  function select(index: number) {
    setFocus(index);
    setRemove(false);
    setFull(false);
  }
  function favorite() {
    if (heart && !remove) return setRemove(true);
    if (!heart && favorites.length === 3) return setFull(true);
    toggleHeart(program);
    setRemove(false);
    if (heart) playTap();
    else playBell();
  }
  function change(film: Clip[]) {
    project(film);
    select(0);
  }
  const buttons = [];
  if (current) {
    buttons.push({
      label: ended ? 'Opnieuw' : paused ? 'Afspelen' : 'Pauze',
      press: () => ended ? change(program) : useCinema.setState({ paused: !paused }),
      icon: <Icon name={ended ? 'repeat' : paused ? 'play' : 'pause'} />
    }, {
      label: heart ? 'Favoriet weghalen' : 'Favoriet bewaren', press: favorite,
      icon: <><Icon name="heart" outline={!heart} /><small>{favorites.length}/3</small></>
    });
    if (latest.length) buttons.push({
      label: 'Nieuwste film', press: () => change(latest), selected: sameFilm(latest, program),
      icon: <Icon name="reel" />
    });
    favorites.forEach((film, i) => {
      const { species, coat } = film[0].cast[0];
      buttons.push({
        label: 'Favoriet ' + (i + 1), press: () => change(film), selected: sameFilm(film, program),
        icon: <><SpeciesIcon species={species} coat={coat} /><b><Icon name="heart" /></b></>
      });
    });
  }
  buttons.push({ label: 'Terug naar het clubhuis', press: () => leaveStudio(slot), icon: <Icon name="exit" /> });
  const cursor = Math.min(focus, buttons.length - 1);
  useStudioControls(slot, frame => {
    if (frame.pressed.bonk) {
      if (remove || full) return select(cursor);
      return leaveStudio(slot);
    }
    if (frame.pressed.jump) return buttons[cursor].press();
    const axis = Math.abs(frame.x) >= Math.abs(frame.z) ? frame.x : frame.z;
    if (Math.abs(axis) < 0.32) stick.current = 0;
    if (Math.abs(axis) < 0.55 || stick.current === Math.sign(axis)) return;
    stick.current = Math.sign(axis);
    select((cursor + stick.current + buttons.length) % buttons.length);
    playXylo(3, undefined, 0.38);
  });

  return <div className="cinema-panel" aria-label="Jullie eigen tekenfilm">
    {!current && <div className="cinema-empty">
      <SpeciesIcon species="dog" /><Icon name="repeat" />
      <span>Maak een salto!</span>
    </div>}
    {current && <div className="cinema-cast">
      {program.map(c => <span className={c === current ? 'on' : ''} key={c.id}>
        <SpeciesIcon species={c.cast[0].species} coat={c.cast[0].coat} />
      </span>)}
    </div>}
    <div className="cinema-rail">
      {(remove || full || temporary || ended) && <div className="cinema-bubble" role="status">
        {remove ? '♥ weghalen?  ' + choose + ' ✓' : full ? '♥ 3/3 · Haal eerst een favoriet weg' :
          temporary ? 'Opslaan lukt nu niet' : 'Einde ★'}
      </div>}
      <div className="cinema-buttons">
        {buttons.map((b, i) => <button key={b.label} type="button" aria-label={b.label}
          data-active={cursor === i} data-film={b.selected} onClick={() => {
            if (i !== cursor) select(i);
            b.press();
          }}>
          {b.icon}
        </button>)}
      </div>
      <div className="cinema-keys">◀ ▶ <strong>{choose}</strong> ✓ <strong>{back}</strong> ↩
        {viewers.length > 1 && <span>● × {viewers.length}</span>}
      </div>
    </div>
  </div>;
}
