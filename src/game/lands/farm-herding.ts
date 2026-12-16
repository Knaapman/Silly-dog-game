import type { Vec2 } from '../layout';

export const ribbons = ['#f34c72', '#2a8ad4', '#a859ed'];
export const lambs: Vec2[] = [
  [6, 17],
  [23, 12],
  [27, 24]
];
export const pen = { x: 7, gate: 33.5, width: 3.35, bed: 38 };
export const bedX = (i: number) => pen.x + (i - 1) * 2.85;
export type Shepherd = { x: number; z: number; call: boolean; help: number };
export const newFlock = () =>
  lambs.map(([x, z]) => ({
    x,
    z,
    yaw: 0,
    speed: 0,
    boost: 0,
    guided: 0,
    home: false,
    called: false
  }));
type Lamb = ReturnType<typeof newFlock>[number];

// A dog behind a lamb can steer it. Calling gives a short, directed hop even
// from the wrong side. Each lamb listens to its closest shepherd independently.
export function herd(flock: Lamb[], dogs: Shepherd[], dt: number) {
  for (const [i, l] of flock.entries()) {
    let dx = 0,
      dz = 0;
    l.boost = Math.max(0, l.boost - dt);
    l.guided = Math.max(0, l.guided - dt);
    if (l.home) {
      dx = bedX(i) - l.x;
      dz = pen.bed - l.z;
      l.speed = Math.min(5.5, Math.hypot(dx, dz) * 4);
    } else {
      let closest = Infinity,
        dog: Shepherd | undefined;
      for (const d of dogs) {
        const r = Math.hypot(l.x - d.x, l.z - d.z);
        if (d.call && r < 7.5 + d.help) {
          l.boost = 0.56;
          l.called = true;
        }
        if (r < closest && r < 4.4 + d.help) {
          closest = r;
          dog = d;
        }
      }
      l.speed = 0;
      if (dog || l.boost) {
        l.guided = 2.8;
        const gx = pen.x - l.x,
          gz = pen.gate - l.z;
        const goal = Math.max(0.1, Math.hypot(gx, gz));
        dx = gx / goal;
        dz = gz / goal;
        if (dog && !l.boost && goal > 3.9) {
          // A little attraction keeps a small sideways overshoot recoverable.
          const px = (l.x - dog.x) / Math.max(closest, 0.1);
          const pz = (l.z - dog.z) / Math.max(closest, 0.1);
          const alignment = px * dx + pz * dz;
          const aim = 0.32 + dog.help * 0.4;
          if (alignment < 0.8 - dog.help * 0.2 && !(Math.abs(gx) < 3.3 && pz > 0.36)) {
            dx = aim * dx + px;
            dz = aim * dz + pz;
          }
        }
        // Match a running child or a moving tractor when it closes the gap.
        l.speed = l.boost ? 9 : 6.6 + Math.max(0, 3.35 - closest) * 2.25;
      }
    }
    const distance = Math.hypot(dx, dz);
    if (!distance) continue;
    const stride = (l.speed * dt) / distance;
    let x = l.x + dx * stride,
      z = l.z + dz * stride;
    if (!l.home) {
      for (const other of flock) {
        if (other === l || other.home) continue;
        const u = x - other.x,
          v = z - other.z,
          gap = Math.hypot(u, v);
        if (gap > 0 && gap < 1.53) {
          x = other.x + (u * 1.53) / gap;
          z = other.z + (v * 1.53) / gap;
        }
      }
      // Slide around the apple tree, including a head-on approach from the east.
      const tx = x - 19,
        tz = z - 20,
        r = Math.hypot(tx, tz);
      if (r < 1.53) {
        const arc = Math.atan2(tz, tx) + (tx >= 0 ? 1 : -1) * stride * distance * 0.62;
        x = 19 + 1.53 * Math.cos(arc);
        z = 20 + 1.53 * Math.sin(arc);
      }
      x = Math.max(0.75, Math.min(x, 28));
      z = Math.max(x > 8.1 && x < 14.9 ? 13.85 : 11.9, Math.min(z, pen.gate - 0.8));
      if (z >= pen.gate - 0.81 && Math.abs(x - pen.x) < pen.width - 0.68) l.home = true;
    }
    l.yaw = Math.atan2(x - l.x, z - l.z);
    l.x = x;
    l.z = z;
  }
}
