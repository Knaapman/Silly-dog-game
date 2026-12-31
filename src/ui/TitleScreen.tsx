import { useEffect, useState } from 'react';
import { PLAYER_COLORS } from '../game/config';
import { getConnectedPads } from '../game/input';
import { GamepadIcon, HandIcon, KeyboardIcon, PlayIcon } from './Icons';

function usePadCount() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(getConnectedPads().length);
    update();
    const id = window.setInterval(update, 400);
    window.addEventListener('gamepadconnected', update);
    window.addEventListener('gamepaddisconnected', update);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('gamepadconnected', update);
      window.removeEventListener('gamepaddisconnected', update);
    };
  }, []);
  return count;
}

export function TitleScreen({ onPlay, fresh }: { onPlay: () => void; fresh: boolean }) {
  const pads = usePadCount();
  return (
    <div className="welcome absolute inset-0 z-30">
      {fresh && <div role="status" className="fresh-park">Nieuw spel · Hoofdstuk 1</div>}
      <div className="welcome-content">
        <h1 aria-label="Silly Park">
          <span>SILLY</span>
          <span>PARK</span>
          <svg viewBox="0 0 64 64" aria-hidden>
            <ellipse cx="9" cy="27" rx="7" ry="10" transform="rotate(-22 9 27)" />
            <ellipse cx="23" cy="14" rx="7" ry="11" />
            <ellipse cx="41" cy="14" rx="7" ry="11" />
            <ellipse cx="55" cy="27" rx="7" ry="10" transform="rotate(22 55 27)" />
            <path d="M12 46 Q32 8 52 46 C59 64 40 56 32 56 S5 64 12 46" />
          </svg>
        </h1>
        <button className="start-button" aria-label="Play" onClick={onPlay}>
          <PlayIcon /> Spelen
        </button>
        <div className="start-devices">
          {Array.from({ length: Math.min(4, pads || 1) }, (_, i) => (
            <span key={i} style={{ color: pads ? PLAYER_COLORS[i] : undefined }}>
              <GamepadIcon />
            </span>
          ))}
          <KeyboardIcon />
          <HandIcon />
        </div>
      </div>
    </div>
  );
}
