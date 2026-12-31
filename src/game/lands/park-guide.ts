import type { Spot } from '../worldspace';
import { network } from './park-plan';

// Connect control points once.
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

function routes(last: Node) {
  const cost = new Map<Node, number>([[last, 0]]),
    next = new Map<Node, Node>();
  const queue = [last];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    for (const other of here.links) {
      const score = cost.get(here)! + dist(here, other);
      if (score >= (cost.get(other) ?? Infinity)) continue;
      cost.set(other, score);
      next.set(other, here);
      queue.push(other);
    }
  }
  return { cost, next };
}

// The route is computed once per destination, outside the render loop.
// The arrow guides travel between districts. Near the end it points at
// the actual feather or ledge, including when a player walks off the path.
export function makeCompass(origin: Spot, goal: Spot) {
  const end = { x: origin.x + goal.x, z: origin.z + goal.z };
  const last = nodes.reduce((a, b) => dist(end, a) < dist(end, b) ? a : b);
  const directRange = Math.max(12, dist(last, end) + 4);
  const { cost, next } = routes(last);
  const waypoints = [...cost];
  function steer(p: Spot, target: Spot) {
    return Math.atan2(target.x - p.x, target.z - p.z);
  }
  return (position: Spot, nearby?: Spot) => {
    const p = { x: position.x + origin.x, z: position.z + origin.z };
    // At arm's length the real target can move (e.g. a lamb or a vehicle).
    if (nearby) return steer(position, nearby);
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
