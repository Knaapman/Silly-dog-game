import type { Rect } from './view-layout';

// All distances are fractions of one camera's image. The canvas pixel ratio
// and the aspect ratio of a neighbouring camera must not affect the result.
const gap = .009;
export function overlaps(a: Rect, b: Rect, space=gap) {
  return a.x < b.x+b.w+space && b.x < a.x+a.w+space &&
    a.y < b.y+b.h+space && b.y < a.y+a.h+space;
}

function free(a: Rect, occupied: readonly Rect[]) {
  return a.x >= gap && a.y >= gap && a.x+a.w <= 1-gap && a.y+a.h <= 1-gap &&
    !occupied.some(b => overlaps(a,b));
}

// Printed names stay on their posts. Only a floating prompt may move a little
// beside another prompt. Try the nearest open edge, with a bias for stacking
// above the action so that the animal under the prompt stays visible.
export function placeLabel(at: Rect, occupied: readonly Rect[], movable: boolean) {
  if (free(at,occupied)) return at;
  if (!movable || at.w > 1-2*gap || at.h > 1-2*gap) return;
  const x = Math.max(gap, Math.min(1-gap-at.w,at.x));
  const y = Math.max(gap, Math.min(1-gap-at.h,at.y));
  const candidates: Rect[] = [{...at,x,y}];
  const pad = gap + .001;
  for (const other of occupied) {
    candidates.push(
      {...at,x,y:other.y-at.h-pad}, {...at,x:other.x-at.w-pad,y},
      {...at,x:other.x+other.w+pad,y}, {...at,x,y:other.y+other.h+pad}
    );
  }
  let best: Rect | undefined, cost = Infinity;
  for (const r of candidates) {
    const dx = Math.abs(r.x-at.x), dy = r.y-at.y;
    if (dx > .3 || Math.abs(dy) > .3) continue;
    const distance = dx*dx + dy*dy * (dy>0 ? 1.5 : .85);
    if (distance < cost && free(r,occupied)) {
      best = r;
      cost = distance;
    }
  }
  return best;
}
