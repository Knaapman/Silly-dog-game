import { districtGates } from '../game/lands/gates';
import { lift } from '../game/sky/state';
import { zones } from '../game/worldspace';

export const east = (x: number) => 400 + 1.78 * x;
export const south = (z: number) => 275 + 1.25 * z;
type Point = { x: number; y: number };
type Box = Point & { halfWidth: number; halfHeight: number };

// SVG textLength fixes the space taken by each name, including when a
// fallback font is used. Kermis and Springbos have a gate on the right.
export const districtNames = zones.map(area => ({
  ...area,
  x: east(area.x) - (area.id === -8 ? 24 : area.id === -9 ? 18 : 0),
  y: south(area.z) + 45,
  length: 12 * area.name.length
}));
export const liftName = { x: east(lift.x) + 36, y: south(lift.z) - 24, length: 101 };

export const mapObstacles: Box[] = [
  { x: 400, y: 23, halfWidth: 100, halfHeight: 21 }, // title
  { x: 724, y: 484, halfWidth: 60, halfHeight: 22 }, // back
  { x: east(lift.x), y: south(lift.z), halfWidth: 16, halfHeight: 16 },
  { x: liftName.x, y: liftName.y - 6, halfWidth: 55, halfHeight: 12 },
  ...districtGates.map(g => ({ x: east(g.x), y: south(g.z), halfWidth: 12, halfHeight: 12 })),
  ...districtNames.map(n => ({ x: n.x, y: n.y - 8, halfWidth: n.length / 2 + 5, halfHeight: 17 }))
];

// Reserve each badge once. Local neighbour counts can disagree for a chain
// of walkers, so they cannot reliably tell us which space is still free.
export function placeMapBadges<T extends Point>(items: T[], obstacles: Box[], radius: number, offset = 0) {
  const occupied = obstacles.slice();
  return items.map(item => {
    const x = Math.max(34, Math.min(766, item.x));
    const y = Math.max(34, Math.min(486, item.y));
    for (let distance = offset; distance <= 960; distance += 10) {
      const count = Math.max(1, Math.ceil(distance * Math.PI / 10) * 2);
      for (let i = 0; i < count; i++) {
        const angle = 2 * Math.PI * i / count;
        const cx = x + Math.sin(angle) * distance;
        const cy = y - Math.cos(angle) * distance;
        if (cx < 34 || cy < 34 || cx > 766 || cy > 486) continue;
        if (occupied.some(b => Math.abs(cx - b.x) < b.halfWidth + radius + 3 &&
          Math.abs(cy - b.y) < b.halfHeight + radius + 3)) continue;
        const box = { x: cx, y: cy, halfWidth: radius, halfHeight: radius };
        occupied.push(box);
        return { item, box };
      }
    }
    return { item, box: { x, y, halfWidth: radius, halfHeight: radius } };
  });
}
