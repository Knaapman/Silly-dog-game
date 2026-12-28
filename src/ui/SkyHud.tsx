import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { adventures, crowned, levels, scoreKey, unlocked, stars, useSky, type Run } from '../game/sky/state';
import { routeCue } from '../game/sky/routeCue';
import { layoutRects, useViews } from '../game/views';
import { CrownIcon, StarIcon } from './Icons';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { canEnter, useCampaign, whyLocked } from '../game/campaign/state';

function tip({ id, level, checkpoint }: Run) {
  switch (id) {
    case -9:
      return [
        checkpoint === 1 ? 'Spring als de brug dichtbij is!' : 'Spring van blad naar blad!',
        'Volg de vuurvliegjes!',
        'Spring van vlot naar vlot!'
      ][level - 1];
    case -7:
      return ['Wacht tot het water zakt!', 'Spring over de fonteinen!', 'Spring bij de parel om een brug te maken!'][level - 1];
    case -8:
      return ['Spring over de draaiende balk!', 'Spring op de vorm van het bord!', 'Spring op een gondel en draai mee!'][level - 1];
    case -5:
      return ['Laat de karretjes voorbijgaan!', 'Spring van wagon naar wagon!', 'Ontwijk de rollende appels!'][level - 1];
  }
}

function Stars({ count }: { count: number }) {
  return (
    <span className="flex" aria-label={count + ' van 3 sterren'}>
      {[1, 2, 3].map((i) => (
        <StarIcon key={i} size={19} filled={i <= count} />
      ))}
    </span>
  );
}

function Prize({ secret = false, got, small = false }: { secret?: boolean; got: boolean; small?: boolean }) {
  return (
    <svg width={small ? 14 : 18} height={small ? 16 : 20} viewBox="0 0 24 24" aria-hidden className={got && !small ? 'animate-pop' : ''}>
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
  useCampaign(s => s.chapter);
  const best = useSky((s) => s.best);
  const crowns = useSky((s) => s.crowns);
  return (
    <div data-testid="sky-best" className="flex max-w-full items-center justify-center gap-1.5 @min-[540px]:gap-3">
      {adventures.map(({ id, name, hue }) => (
        <div
          key={id}
          aria-label={name}
          className="flex flex-col items-center rounded-xl border-t-4 bg-[#1b3156]/95 px-1 pb-1 text-white shadow-md @min-[420px]:w-24 @min-[540px]:w-30"
          style={{ borderColor: hue }}
        >
          <span className="hidden pt-0.5 text-[13px] @min-[420px]:inline @min-[540px]:text-[15px]">{name}</span>
          <div className="flex items-center gap-1" aria-label={canEnter(id) ? 'Niveau ' + unlocked(best, id) + ' open' : whyLocked(id)}>
            {levels.map((level) => {
              const count = best[scoreKey(id, level)] ?? 0;
              const open = canEnter(id) && level <= unlocked(best, id);
              const hasCrown = crowns.includes(scoreKey(id, level));
              return (
                <span
                  key={level}
                  data-level={level}
                  className={'flex items-center gap-0.5 text-sm ' + (open ? 'text-white' : 'text-[#bdc8da]')}
                >
                  {hasCrown ? (
                    <span className="inline-flex" aria-label={'Niveau ' + level + ', drie sterren en een kroon'}>
                      <CrownIcon size={19} />
                    </span>
                  ) : open ? (
                    <>
                      <span className="hidden @min-[310px]:inline-flex" aria-label={count + ' van 3 sterren'}>
                        {count}
                        <StarIcon size={14} filled={count > 0} />
                      </span>
                      <span className="inline-flex @min-[310px]:hidden">{count}</span>
                    </>
                  ) : (
                    <svg width="12" height="15" viewBox="0 0 16 20" aria-label={'Niveau ' + level + ' op slot'}>
                      <rect x="1" width="14" y="8" height="11" rx="3" fill="currentColor" />
                      <path d="M4 10V6a4 4 0 0 1 8 0V10" stroke="currentColor" strokeWidth="2.4" fill="none" />
                    </svg>
                  )}
                </span>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function RouteCue({ run }: { run: Run }) {
  const completed = useSky((s) => !!s.best[scoreKey(run.id, run.level)]);
  const { gold, pink } = routeCue(run, completed);
  if (!gold && !pink) return null;
  return (
    <span className="ml-1 inline-flex items-center gap-0.5 border-l border-white/40 pl-1" data-branch={run.checkpoint}>
      {pink && (
        <span className="flex items-center text-[#ffbada]" aria-label={'Roze ster ' + pink}>
          {pink === 'links' && '←'}
          <Prize secret got small />
          {pink === 'rechts' && '→'}
        </span>
      )}
      {gold && (
        <span className="flex items-center text-[#ffe59d]" aria-label={'Diamant ' + gold}>
          {gold === 'links' && '←'}
          <Prize got small />
          {gold === 'rechts' && '→'}
        </span>
      )}
    </span>
  );
}

// Show all three rewards from the very first fork, even with no sound
// and even when two children share a single camera.
function Rewards() {
  return (
    <span className={pill + ' gap-1.5 text-sm'} data-testid="sky-rewards">
      <span className="inline-flex items-center" aria-label="Finish voor één ster">
        <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden>
          <path d="M3 19V2" stroke="white" strokeWidth="2" />
          <path d="M4 2H18L14 7L18 12H4Z" fill="#6ffbd9" />
        </svg>
        <StarIcon size={16} />
      </span>
      <span className="inline-flex items-center border-l border-white/40 pl-1" aria-label="Finish met drie diamanten voor twee sterren">
        3<Prize got small />→<StarIcon size={16} />
        <StarIcon size={16} />
      </span>
      <span
        className="inline-flex items-center border-l border-white/40 pl-1"
        aria-label="Finish met drie diamanten en de roze ster voor drie sterren"
      >
        3<Prize got small />+<Prize secret got small />→<StarIcon size={16} />
        <StarIcon size={16} />
        <StarIcon size={16} />
      </span>
    </span>
  );
}

function Progress({ slot, run }: { slot: number; run: Run }) {
  return (
    <div className={pill} data-testid={'sky-run-' + slot} aria-label={'Speler ' + (slot + 1)}>
      <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={23} />
      <span className="ml-1 rounded bg-[#387579] px-1 text-sm" aria-label={'Niveau ' + run.level}>
        {run.level}
      </span>
      {run.finished ? (
        <span className="flex items-center gap-1 px-1" role="status">
          {crowned(run) ? (
            <span className="inline-flex items-center gap-1 text-[#ffdf72]" data-testid={'sky-crown-' + slot}>
              <CrownIcon size={24} className="animate-pop" /> Kroon!
            </span>
          ) : 'Gelukt!'}
          <Stars count={stars(run)} />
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
          <RouteCue run={run} />
        </>
      )}
    </div>
  );
}

// Follow the camera groups, including the moment two children share a view again.
export function SkyHud() {
  const { slots, best, crowns } = useSky();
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
        const key = scoreKey(first.id, first.level);
        const chaseCrown = best[key] === 3 && !crowns.includes(key);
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
                {players.some((slot) => !slots[slot].finished) ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Rewards />
                    {chaseCrown ? (
                      <span className={pill + ' gap-1 text-sm'}>
                        <CrownIcon size={18} /> 3 <StarIcon size={16} /> zonder vallen
                      </span>
                    ) : h === 1 && tip(first) && (
                      <span className="hidden items-center rounded-full bg-[#1b3156]/90 px-3 py-1 text-white @min-[565px]:inline-flex">
                        {tip(first)}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className={pill + ' flex-wrap justify-center gap-2'}>
                    {chaseCrown && (
                      <span className="inline-flex items-center gap-1 text-sm">
                        <CrownIcon size={18} /> 3 <StarIcon size={16} /> zonder vallen
                      </span>
                    )}
                    {first.level < 3 ? '← Terug naar je poort' : '↑ Terug naar je poort'}
                    {first.level < 3 && <span className="text-[#ffdc70]">Niveau {first.level + 1} →</span>}
                  </span>
                )}
              </>
            )}
            <div className={reserveRejoin ? 'h-12' : first.id === -1 ? 'h-0' : 'h-3'} />
          </div>
        );
      })}
    </div>
  );
}
