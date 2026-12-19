import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { adventures, stars, useSky, type Run } from '../game/sky/state';
import { layoutRects, useViews } from '../game/views';
import { StarIcon } from './Icons';
import { PlayerShapeIcon } from './PlayerShapeIcon';

const tips: Record<number, string> = {
  [-9]: 'Spring als de brug dichtbij is!',
  [-7]: 'Wacht tot het water zakt!',
  [-5]: 'Laat de karretjes voorbijgaan!',
  [-8]: 'Spring over de draaiende balk!'
};

function Stars({ count }: { count: number }) {
  return (
    <span className="flex" aria-label={count + ' van 3 sterren'}>
      {[1, 2, 3].map((i) => (
        <StarIcon key={i} size={19} filled={i <= count} />
      ))}
    </span>
  );
}

function Prize({ secret = false, got }: { secret?: boolean; got: boolean }) {
  return (
    <svg width="20" height="22" viewBox="0 0 24 24" aria-hidden className={got ? 'animate-pop' : ''}>
      <path
        d={secret ? 'M12 1L15 8L23 9L17 15L19 23L12 19L5 23L7 15L1 9L9 8Z' : 'M12 1L21 12L12 23L3 12Z'}
        fill={got ? (secret ? '#ff68b1' : '#ffc12b') : '#35476b'}
        stroke={secret ? '#ffbada' : '#ffe59d'}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {got && !secret && <path d="M12 3L6 12H12Z" fill="#fff9cd" />}
    </svg>
  );
}

const pill = 'flex items-center rounded-full bg-[#1b3156]/95 px-2 py-1 text-white shadow-md ring-2 ring-white/90';

function Scoreboard() {
  const best = useSky((s) => s.best);
  return (
    <div data-testid="sky-best" className="flex max-w-full items-center justify-center gap-1.5 @min-[540px]:gap-3">
      {adventures.map(({ id, name, hue }) => (
        <div
          key={id}
          aria-label={name}
          className="flex flex-col items-center rounded-xl border-t-4 bg-[#1b3156]/95 px-1 pb-1 text-white shadow-md @min-[420px]:w-24 @min-[540px]:w-30"
          style={{ borderColor: hue }}
        >
          <span className="hidden pt-1 text-[13px] @min-[420px]:inline @min-[540px]:text-base">{name}</span>
          <span className="hidden @min-[310px]:inline">
            <Stars count={best[id] ?? 0} />
          </span>
          <span className="flex items-center @min-[310px]:hidden">
            {best[id] ?? 0}
            <StarIcon size={16} />
          </span>
        </div>
      ))}
    </div>
  );
}

function Progress({ slot, run }: { slot: number; run: Run }) {
  return (
    <div className={pill} data-testid={'sky-run-' + slot} aria-label={'Speler ' + (slot + 1)}>
      <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={23} />
      {run.finished ? (
        <span className="flex items-center gap-1 px-1" role="status">
          Gelukt! <Stars count={stars(run)} />
        </span>
      ) : (
        <>
          <span className="px-1.5" aria-label="Deel">
            {Math.min(3, run.checkpoint + 1)}/3
          </span>
          {[1, 2, 4].map((bit) => (
            <Prize key={bit} got={!!(run.mask & bit)} />
          ))}
          <Prize secret got={run.secret} />
        </>
      )}
    </div>
  );
}

// Follow the camera groups, including the moment two children share a view again.
export function SkyHud() {
  const slots = useSky((s) => s.slots);
  const split = useViews((s) => s.split);
  const groups = useViews((s) => s.groups);
  const active = Object.keys(slots).map(Number);
  if (!active.length) return null;
  const panes = split ? groups : [active];
  const rects = layoutRects(panes.length);
  return (
    <div className="pointer-events-none absolute inset-0 z-10 text-base leading-none" style={{ fontFamily: "'Lilita One', system-ui" }}>
      {panes.map((members, i) => {
        const players = members.filter((slot) => slots[slot]);
        if (!players.length) return null;
        const { x, y, w, h } = rects[i];
        const first = slots[players[0]];
        const reserveRejoin = split && y + h === 1;
        return (
          <div
            key={i}
            className="@container absolute flex flex-col items-center justify-end gap-2"
            style={{ left: x * 100 + '%', top: y * 100 + '%', width: w * 100 + '%', height: h * 100 + '%' }}
          >
            {first.id === -1 ? (
              <Scoreboard />
            ) : (
              <>
                <div className="flex flex-wrap justify-center gap-2">
                  {players.map((slot) => (
                    <Progress key={slot} slot={slot} run={slots[slot]} />
                  ))}
                </div>
                {h === 1 && players.length === 1 && !first.finished && (
                  <span className="hidden rounded-full bg-[#1b3156]/90 px-3 py-1 text-white @min-[400px]:block">
                    {first.checkpoint === 0
                      ? tips[first.id]
                      : first.mask !== 7
                        ? 'Pak alle drie de diamanten voor twee sterren!'
                        : first.secret
                          ? 'Op naar de finish!'
                          : 'Zoek de roze ster voor drie sterren!'}
                  </span>
                )}
              </>
            )}
            <div className={reserveRejoin ? 'h-14' : 'h-3'} />
          </div>
        );
      })}
    </div>
  );
}
