import type { Spot } from '../worldspace';
import { network } from './park-plan';
import { insideDistrict } from './access';
import { canEnter } from '../campaign/state';

// Connect control points once. A route only uses nodes in open districts.
type Node = Spot & { links: Node[]; area?: number };
const nodes: Node[] = [];
for (const path of network) {
  let prev: Node | undefined;
  for (const [x, z] of path) {
    let node = nodes.find((p) => p.x === x && p.z === z);
    if (!node) {
      node = { x, z, links: [], area: insideDistrict(x, z)?.id };
      nodes.push(node);
    }
    if (prev) {
      node.links.push(prev);
      prev.links.push(node);
    }
    prev = node;
  }
}
const dist = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

// The route is computed once per destination, outside the render loop.
// The arrow guides travel between districts. Near the end it points at
// the actual feather or ledge, including when a player walks off the path.
export function makeCompass(origin: Spot, goal: Spot, allowed = canEnter) {
  const accessible = nodes.filter(n => n.area === undefined || allowed(n.area));
  const reachable = new Set(accessible);
  const nearest = (p: Spot) => accessible.reduce((a, b) => (dist(p, a) < dist(p, b) ? a : b));
  const end = { x: origin.x + goal.x, z: origin.z + goal.z };
  const last = nearest(end);
  const cost = new Map<Node, number>([[last, 0]]),
    next = new Map<Node, Node>();
  const queue = [last];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    for (const other of here.links) {
      if (!reachable.has(other)) continue;
      const score = cost.get(here)! + dist(here, other);
      if (score >= (cost.get(other) ?? Infinity)) continue;
      cost.set(other, score);
      next.set(other, here);
      queue.push(other);
    }
  }
  return (position: Spot) => {
    const p = { x: position.x + origin.x, z: position.z + origin.z };
    const direct = Math.atan2(end.x - p.x, end.z - p.z);
    if (dist(p, end) < Math.max(12, dist(last, end) + 4)) return direct;
    // At the fair, a spur comes within a few metres of the through road.
    // Prefer a downstream waypoint in that overlap, so the arrow cannot
    // ping-pong between two adjoining paths.
    let near = nearest(p);
    const radius = dist(p, near) + 2.7;
    for (const [candidate, remaining] of cost) {
      if (dist(candidate, p) <= radius && remaining < (cost.get(near) ?? Infinity)) near = candidate;
    }
    if (!cost.has(near)) return direct;
    let aim = near;
    // Look past the junction when approaching it, without cutting the corner
    // of the village house or doubling back halfway along a straight section.
    while (next.has(aim)) {
      const ahead = next.get(aim)!;
      if (dist(p, aim) > 2.7 && (p.x - aim.x) * (ahead.x - aim.x) + (p.z - aim.z) * (ahead.z - aim.z) < 0) break;
      aim = ahead;
    }
    if (aim === last && (dist(p, aim) < 4 || dist(p, end) < dist(last, end))) return direct;
    return Math.atan2(aim.x - p.x, aim.z - p.z);
  };
}
