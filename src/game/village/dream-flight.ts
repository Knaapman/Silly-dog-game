// Take off from the feather meadow. The same wind reaches all the way to
// the castle. A missed approach can be retried from directly below a nest.
export const meadow = { x: 25, z: -9 };
export const roost = { x: -34, y: 6, z: -35 };
export const nests = [
  { x: 29, z: -17, y: 3.55, r: 3.55, amplitude: 1.65, rate: 0.61, color: '#ff699d' },
  { x: 47, z: -30, y: 5.85, r: 3.05, amplitude: 2.85, rate: 0.72, color: '#33cddd' },
  { x: 23, z: -47, y: 7.7, r: 2.65, amplitude: 3.85, rate: 0.81, color: '#a77afd' }
];
export type Nest = (typeof nests)[number];
type Point = { x: number; y: number; z: number };
export const drift = (n: Nest, t: number) => n.x + n.amplitude * Math.sin(t * n.rate);
export const driftSpeed = (n: Nest, t: number) => n.amplitude * n.rate * Math.cos(t * n.rate);
export const inCurrent = (x: number, z: number) =>
  (x >= 4 && x <= 56 && z <= -5 && z >= -56) || (x >= -42 && x <= 10 && z >= -56 && z <= -31);

// Only apply lift in the air with the jump button held. Deliberately keep
// horizontal steering and the actual jump in the ordinary animal controller.
export function windSpeed(y: number, vy: number, dt: number) {
  const target = Math.max(-4, Math.min(7.5, (10.65 - y) * 3.2));
  return vy + (target - vy) * (1 - Math.exp(-dt * 8));
}

export function landing(p: Point, t: number, help: number) {
  for (const [index, n] of nests.entries()) {
    if (p.y < n.y || p.y > n.y + 1.25) continue;
    const d = Math.hypot(p.x - drift(n, t), p.z - n.z);
    if (d < n.r + 0.18) return { index, gold: d <= 1.05 + help * 0.38 };
  }
}
export const atCastle = ({ x, y, z }: Point) => Math.abs(y - roost.y - 0.5) < 0.8 && Math.hypot(x - roost.x, z - roost.z) < 5.4;

export function newFlight() {
  return { owners: nests.map(() => -1), gold: nests.map(() => false), finished: -Infinity };
}
export type Flight = ReturnType<typeof newFlight>;
export function touchDown(state: Flight, slot: number, p: Point, t: number, help: number) {
  if (Number.isFinite(state.finished)) return;
  const hit = landing(p, t, help);
  if (hit) {
    const first = state.owners[hit.index] === -1;
    if (first) state.owners[hit.index] = slot;
    if (!first && (!hit.gold || state.gold[hit.index])) return;
    if (hit.gold) state.gold[hit.index] = true;
    return hit.gold ? 'bullseye' : 'friend';
  }
  if (state.owners.every((slot) => slot >= 0) && atCastle(p)) {
    state.finished = t;
    return state.gold.every(Boolean) ? 'crown' : 'home';
  }
}
export function nextNest(state: Flight, x: number, z: number, t: number) {
  let nearest = Infinity,
    target = { x: roost.x, z: roost.z, y: roost.y };
  nests.forEach((n, i) => {
    if (state.owners[i] >= 0) return;
    const dx = drift(n, t),
      d = Math.hypot(dx - x, n.z - z);
    if (d < nearest) {
      nearest = d;
      target = { x: dx, z: n.z, y: n.y };
    }
  });
  return target;
}
