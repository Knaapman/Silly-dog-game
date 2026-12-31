import { distanceToZone, zones, type Spot, type Zone } from '../worldspace';
import { network } from './park-plan';
import { canEnter } from '../campaign/state';

// Connect control points once. A route only uses nodes in open districts.
type Node = Spot & { links: Node[] };
const nodes: Node[] = [];
for (const path of network) {
  let prev: Node | undefined;
  for (const [x, z] of path) {
    let node = nodes.find((p) => p.x === x && p.z === z);
    if (!node) {
      node = { x, z, links: [] };
      nodes.push(node);
    }
    if (prev) {
      node.links.push(prev);
      prev.links.push(node);
    }
    prev = node;
  }
}
const dist = (a: Spot, b: Spot) => Math.sqrt((a.x - b.x) ** 2 + (a.z - b.z) ** 2);

function routes(last: Node, reachable?: Set<Node>) {
  const cost = new Map<Node, number>([[last, 0]]),
    next = new Map<Node, Node>();
  const queue = [last];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    for (const other of here.links) {
      if (reachable && !reachable.has(other)) continue;
      const score = cost.get(here)! + dist(here, other);
      if (score >= (cost.get(other) ?? Infinity)) continue;
      cost.set(other, score);
      next.set(other, here);
      queue.push(other);
    }
  }
  return { cost, next };
}

// A clear start and end do not guarantee that the segment between them is
// clear. Test the two box axes and the segment's normal against each hedge.
function clear(p: Spot, target: Spot, locked: Zone[]) {
  const dx = target.x - p.x, dz = target.z - p.z;
  for (const b of locked) {
    // Leave room for the animal. A child already beside a hedge can walk away.
    const gap = Math.min(1, distanceToZone(p.x, p.z, b), distanceToZone(target.x, target.z, b));
    const w = b.w / 2 + gap, h = b.h / 2 + gap;
    if (p.x <= b.x - w && target.x <= b.x - w || p.x >= b.x + w && target.x >= b.x + w ||
        p.z <= b.z - h && target.z <= b.z - h || p.z >= b.z + h && target.z >= b.z + h) continue;
    if (Math.abs((b.x - p.x) * dz - (b.z - p.z) * dx) < w * Math.abs(dz) + h * Math.abs(dx)) return false;
  }
  return true;
}

// A side path can be cut off from the painted roads. Only build this small
// graph if a shortcut to the next road would cross a locked district.
function detours(end: Spot, locked: Zone[]) {
  const finish: Node = { ...end, links: [] };
  const corners: Node[] = [finish];
  for (const b of locked) for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const corner: Node = { x: b.x + sx * (b.w / 2 + 2), z: b.z + sz * (b.h / 2 + 2), links: [] };
    for (const other of corners) if (clear(corner, other, locked)) {
      corner.links.push(other);
      other.links.push(corner);
    }
    corners.push(corner);
  }
  return routes(finish).cost;
}

// The route is computed once per destination, outside the render loop.
// The arrow guides travel between districts. Near the end it points at
// the actual feather or ledge, including when a player walks off the path.
export function makeCompass(origin: Spot, goal: Spot, allowed = canEnter) {
  const locked = zones.filter(b => !allowed(b.id));
  // Exclude the hedge itself. Some painted roads end exactly on its edge.
  const outside = (p: Spot) => locked.every(b => distanceToZone(p.x, p.z, b) > 0);
  const accessible = nodes.filter(outside);
  const requested = { x: origin.x + goal.x, z: origin.z + goal.z };
  const last = accessible.reduce((a, b) => dist(requested, a) < dist(requested, b) ? a : b);
  const end = outside(requested) ? requested : last;
  const directRange = Math.max(12, dist(last, end) + 4);
  const { cost, next } = routes(last, new Set(accessible));
  const waypoints = [...cost];
  let alternatives: Map<Node, number> | undefined;
  function steer(p: Spot, target: Spot) {
    if (!clear(p, target, locked)) {
      alternatives ??= detours(end, locked);
      let shortest = Infinity;
      for (const [corner, remaining] of alternatives) {
        const distance = dist(p, corner);
        if (distance > .01 && distance + remaining < shortest && clear(p, corner, locked)) {
          target = corner;
          shortest = distance + remaining;
        }
      }
    }
    return Math.atan2(target.x - p.x, target.z - p.z);
  }
  return (position: Spot, nearby?: Spot) => {
    const p = { x: position.x + origin.x, z: position.z + origin.z };
    // At arm's length the real target can move (e.g. a lamb or a vehicle).
    // Apply the same hedge check to those last few metres.
    if (nearby) {
      const live = { x: nearby.x + origin.x, z: nearby.z + origin.z };
      if (outside(live)) return steer(p, live);
    }
    if (dist(p, end) < directRange) return steer(p, end);
    // Count off-road metres twice. This favours the marked paths but avoids
    // alternating between two nearby spurs which point in opposite directions.
    let near = last, best = Infinity;
    for (const [candidate, remaining] of waypoints) {
      if (remaining >= best) continue;
      const score = dist(candidate, p) * 2 + remaining;
      if (score < best) {
        near = candidate;
        best = score;
      }
    }
    let aim = near;
    // Look past the junction when approaching it, without cutting the corner
    // of the village house or doubling back halfway along a straight section.
    while (next.has(aim)) {
      const ahead = next.get(aim)!;
      if (dist(p, aim) > 2.7 && (p.x - aim.x) * (ahead.x - aim.x) + (p.z - aim.z) * (ahead.z - aim.z) < 0) break;
      aim = ahead;
      if (dist(p, aim) > 2.7) break;
    }
    if (aim === last && (dist(p, aim) < 4 || dist(p, end) < dist(last, end))) return steer(p, end);
    return steer(p, aim);
  };
}
