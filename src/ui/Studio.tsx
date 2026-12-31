import { Safe } from '../game/Contained';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { leaveStudio, useStudio } from '../game/play/studio';
import { isPaused, useGame } from '../game/store';
import { layoutRects, useViews } from '../game/views';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { CinemaPanel } from './CinemaPanel';
import { DrawingPanel } from './DrawingPanel';

export function useTouchInStudio() {
  const touch = useGame(s => s.players.find(p => p.source === 'touch')?.slot);
  return useStudio(s => touch != null && (s.editing.includes(touch) || s.watching.includes(touch)));
}

// Keep the park buttons accessible in the play area when other children
// cover either side of the screen with a canvas or the projector.
export function usePlayPane() {
  const { editing, watching } = useStudio();
  const { groups } = useViews();
  const touch = useGame(s => s.players.find(p => p.source === 'touch')?.slot);
  if (!editing.length && !watching.length) return undefined;
  const available = (slots: number[]) => !editing.includes(slots[0]) && !watching.includes(slots[0]);
  const own = groups.findIndex(g => available(g) && touch != null && g.includes(touch));
  const i = own >= 0 ? own : groups.findIndex(available);
  return i < 0 ? null : layoutRects(groups.length, groups)[i];
}

export function Studio() {
  const { editing, watching } = useStudio();
  const { split, groups } = useViews();
  const paused = useGame(s => isPaused(s));
  const touch = useGame(s => s.players.find(p => p.source === 'touch')?.slot);
  if (!editing.length && !watching.length) return null;
  const rects = layoutRects(split ? groups.length : 1, groups);
  return (
    <div className="pointer-events-none absolute inset-0 z-[35]" inert={paused}>
      {[...editing, ...watching.slice(0, 1)].map(slot => {
        const index = split ? groups.findIndex(g => g.includes(slot)) : 0;
        const r = rects[index];
        if (!r) return null;
        const draw = editing.includes(slot);
        const color = PLAYER_COLORS[slot];
        return (
          <div key={slot} data-studio={draw ? 'draw' : 'film'} data-slot={slot}
            className="pointer-events-auto absolute isolate overflow-hidden"
            style={{ left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' }}>
            <Safe name={draw ? 'drawing' : 'cinema'} onFail={() => {
              if (draw) leaveStudio(slot);
              else useStudio.getState().watching.forEach(leaveStudio);
            }}>
              {draw ? <DrawingPanel slot={slot} /> : <CinemaPanel slot={slot} />}
            </Safe>
            {split && <div className="pointer-events-none absolute inset-0 z-50"
              style={{ boxShadow: 'inset 0 0 0 2px white, inset 0 0 0 6px ' + color }} />}
            {!draw && touch != null && touch !== slot && watching.includes(touch) && (
              <button type="button" aria-label="Stop met meekijken" onClick={() => leaveStudio(touch)}
                className="absolute right-3 top-3 flex items-center rounded-full bg-white px-2 py-1 text-black">
                <PlayerShapeIcon shape={PLAYER_SHAPES[touch]} color={PLAYER_COLORS[touch]} size={24} /> ×
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
