import { expect, it } from 'vitest';
import { catches, easy, expert, hopHeight, hopTime, runs, sledZ, slalom, takeOff, targetX } from '../../src/game/lands/winter-runs';
import { elevation } from '../../src/game/lands/winter-range';

it('keeps three distinct starts, safe turns around the hare, a clear chairlift and one finish', () => {
  for (const run of runs) {
    expect(sledZ(run, 0)).toBe(run.startZ);
    expect(sledZ(run, run.seconds)).toBe(43);
    expect(run.centre(43)).toBeCloseTo(34);
    for (let z = run.startZ; z <= 43; z += 0.25) {
      const x = run.centre(z);
      expect(Math.hypot(x - 34, z - 24)).toBeGreaterThan(5);
      expect(Math.hypot(x - 26, z + 10)).toBeGreaterThan(4);
      // Even at full left lock the 2.8m sled must miss the lift supports.
      for (const poleZ of [-26, -10]) expect(Math.hypot(x - 28.35, z - poleZ)).toBeGreaterThan(3.82);
      expect(Math.abs(x - run.centre(z + 0.25))).toBeLessThan(0.27);
      for (const d of [-2.25, 2.25]) expect(elevation(x + d, z)).toBeCloseTo(elevation(x, z));
      if (z <= 35 && z >= slalom.startZ)
        expect(Math.min(easy.centre(z) - slalom.centre(z), expert.centre(z) - easy.centre(z))).toBeGreaterThan(4.5);
    }
  }
});
it('aims take-off arrows at the apex, requires deliberate jumps and gives the rest lane a sticker without a perfect run', () => {
  for (const run of runs) {
    let high = 0;
    for (const bell of run.bells) {
      const x = targetX(run, bell, 1),
        z = bell[1];
      expect(Math.abs(run.centre(z) - x)).toBeLessThan(2.02);
      expect(catches(run, bell, 1, x, z, 0)).toBe(!bell[2]);
      if (!bell[2]) continue;
      high++;
      let elapsed = 0;
      while (sledZ(run, elapsed) < takeOff(run, z)) elapsed += 1 / 60;
      expect(catches(run, bell, 1, x, sledZ(run, elapsed + hopTime / 2), hopHeight(hopTime / 2))).toBe(true);
    }
    expect(high).toBe([0, 2, 3][run.rank - 1]);
  }
  expect(easy.bells.filter((b) => catches(easy, b, 0, easy.centre(b[1]), b[1], 0))).toHaveLength(3);
  expect(expert.bells.some((b) => targetX(expert, b, 1) !== targetX(expert, b, 2))).toBe(true);
});

it('allows a perfect run at 30 and 60 fps with real steering speed and one button press per jump', () => {
  for (const run of runs) {
    for (const hz of [30, 60]) {
      for (const start of [0, 0.5, 1, 1.5, 2, 2.5]) {
        let steer = 0,
          jumps = 0,
          jumpAt = -10,
          hit = 0;
        for (let frame = 0; frame < run.seconds * hz && hit < run.bells.length; frame++) {
          const t = frame / hz;
          const z = sledZ(run, t);
          const bell = run.bells[hit];
          const target = targetX(run, bell, start + t) - run.centre(bell[1]);
          steer += Math.max(-7.7 / hz, Math.min(7.7 / hz, target - steer));
          if (bell[2] && z >= takeOff(run, bell[1]) && t - jumpAt >= hopTime) {
            jumpAt = t;
            jumps++;
          }
          if (catches(run, bell, start + t, run.centre(z) + steer, z, hopHeight(t - jumpAt))) hit++;
        }
        expect(hit, run.id).toBe(run.bells.length);
        expect(jumps).toBe(run.bells.filter((b) => b[2]).length);
      }
    }
  }
});
