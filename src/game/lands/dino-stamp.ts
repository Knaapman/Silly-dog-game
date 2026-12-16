import type { Vec2 } from '../layout';

// Stay west of the safari and skirt the foot of the longneck bridge.
export const stompPath: Vec2[] = [
  [-16.5, 0],
  [-27, 6],
  [-42.8, -4],
  [-41.2, -22],
  [-35, -25]
];
export const caveEgg: Vec2 = [-32, -31.5];

export interface Walker {
  slot: number;
  x: number;
  z: number;
  jumping: boolean;
}
type Phase = 'meet' | 'lead' | 'wait' | 'warn' | 'wave' | 'cheer' | 'nest' | 'hatched';

export function newStomp() {
  return {
    x: stompPath[0][0],
    z: stompPath[0][1],
    heading: 1.55,
    phase: 'meet' as Phase,
    stop: 0,
    elapsed: 0,
    absent: 0,
    misses: 0,
    radius: 0,
    duration: 0,
    front: 0,
    stars: 0,
    warmth: 0,
    runners: new Set<number>(),
    helpers: new Set<number>(),
    leapt: false
  };
}
type Stomp = ReturnType<typeof newStomp>;
function enter(s: Stomp, phase: Phase) {
  s.phase = phase;
  s.elapsed = 0;
}

// A moving wave samples each runner only once. A late arrival cannot win by
// standing outside the warning, and either sibling can clear a shared stop.
export function stepStomp(s: Stomp, dt: number, walkers: Walker[]) {
  s.elapsed += dt;
  let closest = Infinity;
  let face = s.heading;
  for (const p of walkers) {
    const d = Math.hypot(p.x - s.x, p.z - s.z);
    if (d < closest) {
      closest = d;
      face = Math.atan2(p.x - s.x, p.z - s.z);
    }
  }
  s.absent = closest > 18 ? s.absent + dt : 0;
  if ((s.phase !== 'meet' && s.absent > 12) || (s.phase === 'hatched' && s.elapsed > 9)) {
    Object.assign(s, newStomp());
    return;
  }
  switch (s.phase) {
    case 'meet':
      if (closest < 9) s.heading = face;
      if (closest > 3.6) return;
      s.stop = 1;
      enter(s, 'lead');
      return 'call';
    case 'lead': {
      const [x, z] = stompPath[s.stop],
        distance = Math.hypot(x - s.x, z - s.z);
      if (closest > 9) {
        s.heading = face;
        return;
      }
      s.heading = Math.atan2(x - s.x, z - s.z);
      const step = Math.min(distance, dt * (5.6 + s.stop * 0.5));
      s.x += Math.sin(s.heading) * step;
      s.z += Math.cos(s.heading) * step;
      if (distance > step) return;
      if (s.stop === stompPath.length - 1) {
        s.heading = Math.atan2(caveEgg[0] - x, caveEgg[1] - z);
        enter(s, 'nest');
        return 'reveal';
      }
      enter(s, 'wait');
      return;
    }
    case 'wait':
      s.heading = face;
      if (closest > 4.9 || s.elapsed < (s.misses ? 1.4 : 0.24)) return;
      s.radius = 6.9 + s.stop * 0.68;
      s.duration = 1.92 - s.stop * 0.29 + Math.min(s.misses, 3) * 0.33;
      s.runners.clear();
      s.leapt = false;
      s.front = 0;
      enter(s, 'warn');
      return 'ready';
    case 'warn':
      for (const p of walkers) if (Math.hypot(p.x - s.x, p.z - s.z) < 5.4) s.runners.add(p.slot);
      if (s.elapsed < s.duration) return;
      enter(s, 'wave');
      return 'stamp';
    case 'wave': {
      s.front = Math.min(s.radius, s.front + dt * (10 + s.stop * 2));
      for (const p of walkers) {
        if (!s.runners.has(p.slot)) continue;
        const distance = Math.hypot(p.x - s.x, p.z - s.z);
        if (distance > s.front) continue;
        s.runners.delete(p.slot);
        if (p.jumping) s.leapt = true;
      }
      if (s.front < s.radius) return;
      // A child who keeps sprinting through the whole countdown can be
      // well beyond the marked circle by the time the wave reaches its edge.
      const escaped = walkers.some((p) => s.runners.has(p.slot));
      if (!s.leapt && !escaped) {
        s.misses++;
        enter(s, 'wait');
        return 'again';
      }
      if (s.leapt) s.stars++;
      enter(s, 'cheer');
      return s.leapt ? 'star' : 'clear';
    }
    case 'cheer':
      if (s.elapsed > 0.68) {
        s.stop++;
        s.misses = 0;
        enter(s, 'lead');
      }
      return;
    case 'nest': {
      s.helpers.clear();
      for (const p of walkers) if (Math.hypot(p.x - caveEgg[0], p.z - caveEgg[1]) < 2.15) s.helpers.add(p.slot);
      if (!s.helpers.size) return;
      // Bank partial warmth when someone steps out to wait for a friend.
      const previous = Math.floor(s.warmth * 3);
      s.warmth += dt * (s.helpers.size > 1 ? 0.79 : 0.49);
      if (s.warmth >= 1) {
        enter(s, 'hatched');
        return 'hatch';
      }
      if (Math.floor(s.warmth * 3) > previous) return 'warm';
    }
  }
}
