import { describe, it, expect } from 'vitest';
import { newStomp, stepStomp, caveEgg, stompPath, type Walker } from '../../src/game/lands/dino-stamp';
import { stegoBody, stegoFoot, stegoHead, tracks } from '../../src/game/lands/dino-stamp-art';

describe('Stampie', () => {
  function visit() {
    const s = newStomp();
    const child: Walker = { slot: 0, x: s.x, z: s.z, jumping: false };
    const until = (phase: typeof s.phase, group = [child]) => {
      for (let i = 0; s.phase !== phase && i < 360; i++) stepStomp(s, 1 / 60, group);
      expect(s.phase).toBe(phase);
    };
    const follow = () => {
      for (let i = 0; s.phase === 'lead' && i < 360; i++) {
        child.x = s.x;
        child.z = s.z + 3;
        stepStomp(s, 1 / 60, [child]);
      }
    };
    until('lead');
    return { s, child, until, follow };
  }
  it('waits for the player, gives more warning after a miss and accepts running out', () => {
    const { s, child, until, follow } = visit();
    for (let i = 0; i < 240; i++) stepStomp(s, 1 / 60, [child]);
    expect(s.phase).toBe('lead');
    expect(Math.hypot(s.x - child.x, s.z - child.z)).toBeCloseTo(9, 0);
    follow();
    until('warn');
    const first = s.duration;
    const bystander = { ...child, slot: 1, x: s.x + 11 };
    until('wait', [child, bystander]);
    until('warn');
    expect(s.duration).toBeGreaterThan(first);
    for (let i = 0; i < 60; i++) {
      child.z += 0.14;
      stepStomp(s, 1 / 60, [child]);
    }
    until('cheer');
    expect(s.stars).toBe(0);
    until('lead');
    expect(s.stop).toBe(2);
    expect(s.misses).toBe(0);
  });
  it('awards one star for each wave cleared in the air, and banks warmth when leaving the egg', () => {
    const { s, child, until, follow } = visit();
    let duration = 2;
    for (let i = 1; i <= 3; i++) {
      follow();
      until('warn');
      expect(s.duration).toBeLessThan(duration);
      duration = s.duration;
      until('wave');
      child.jumping = true;
      until('cheer');
      child.jumping = false;
      expect(s.stars).toBe(i);
      until('lead');
    }
    follow();
    expect(s.phase).toBe('nest');
    child.x = caveEgg[0];
    child.z = caveEgg[1];
    for (let i = 0; i < 60; i++) stepStomp(s, 1 / 60, [child]);
    stepStomp(s, 1 / 60, []);
    expect(s.warmth).toBeCloseTo(0.49);
    until('hatched', [child, { ...child, slot: 1 }]);
    expect([...s.helpers]).toEqual([0, 1]);
    for (let i = 0; i < 600; i++) stepStomp(s, 1 / 60, []);
    expect(s.phase).toBe('meet');
    expect([s.x, s.z]).toEqual(stompPath[0]);
  });
  it('uses compact, finite vertex-coloured geometry', () => {
    let faces = 0;
    for (const geo of [stegoHead(), stegoBody(), stegoFoot(), tracks()]) {
      geo.computeBoundingSphere();
      expect(geo.boundingSphere!.radius).toBeLessThan(3);
      expect(geo.getAttribute('position').count).toBe(geo.getAttribute('color').count);
      faces += geo.index!.count / 3;
      geo.dispose();
    }
    expect(faces).toBeLessThan(10000);
  });
});
