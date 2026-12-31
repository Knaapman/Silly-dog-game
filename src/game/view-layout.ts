/** Fractions of the display, measured from the top left. */
export type Rect = { x: number; y: number; w: number; h: number };
type Seat = { members: number[]; rect: Rect };

const full = { x: 0, y: 0, w: 1, h: 1 };
const grid = [
  { x: 0, y: 0, w: .5, h: .5 },
  { x: .5, y: 0, w: .5, h: .5 },
  { x: 0, y: .5, w: .5, h: .5 },
  { x: .5, y: .5, w: .5, h: .5 }
];
const thirds = [grid[0], grid[1], { x: 0, y: .5, w: 1, h: .5 }];
const halves = [half(0), half(1)];
function half(side: number, width = .5): Rect {
  return { x: side ? 1 - width : 0, y: 0, w: width, h: 1 };
}

// Evaluate the small set of possible seating orders only on a change of
// membership. Ties keep controller order, including on the very first split.
function orders(rects: Rect[]): Rect[][] {
  if (rects.length === 1) return [rects];
  return rects.flatMap((r, i) => orders(rects.filter((_, j) => i !== j)).map(rest => [r, ...rest]));
}
const tripleOrders = orders(thirds);
const gridOrders = orders(grid);

function arrangements(groups: number[][]): Rect[][] {
  if (groups.length === 2) {
    const width = groups[0].length === 3 ? .6 : groups[1].length === 3 ? .4 : .5;
    return [[half(0, width), half(1, 1 - width)], [half(1, width), half(0, 1 - width)]];
  }
  if (groups.length === 3) {
    const pair = groups.findIndex(g => g.length === 2);
    if (pair < 0) return tripleOrders;
    // Two sharing a screen need space for both jumps. The other children
    // each keep a quarter, stacked on the opposite side.
    const result: Rect[][] = [];
    for (const side of pair === 0 ? [0, 1] : [1, 0]) {
      const top = grid[1 - side], bottom = grid[3 - side];
      for (const plan of [[top, bottom], [bottom, top]]) {
        plan.splice(pair, 0, halves[side]);
        result.push(plan);
      }
    }
    return result;
  }
  return groups.length === 4 ? gridOrders : [[full]];
}

// React and WebGL read the same arrangement. An immutable membership array
// identifies one split, so an earlier layout cannot leak into a later game.
const layouts = new WeakMap<number[][], Rect[]>();
export function layoutRects(n: number, groups?: number[][], previous: Seat[] = []): Rect[] {
  if (n <= 1) return [full];
  if (groups?.length !== n) return n === 2 ? halves : n === 3 ? thirds : grid;
  const cached = layouts.get(groups);
  if (cached) return cached;
  const options = arrangements(groups);
  let best = options[0], cost = Infinity;
  // Keep the child who was already alone in their corner. If a pair splits,
  // both new views should lie inside the area the two were sharing.
  for (const plan of options) {
    let movement = 0;
    for (const seat of previous) {
      const r = seat.rect;
      for (const slot of seat.members) {
        const index = groups.findIndex(row => row.includes(slot));
        if (index < 0) continue;
        const next = plan[index];
        const dx = (r.x - next.x) + (r.w - next.w) / 2;
        const dy = (r.y - next.y) + (r.h - next.h) / 2;
        movement += (dx * dx + dy * dy) / seat.members.length;
      }
    }
    if (movement < cost - 1e-8) {
      best = plan;
      cost = movement;
    }
    if (!cost) break;
  }
  layouts.set(groups, best);
  return best;
}
