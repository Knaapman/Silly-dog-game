import { describe, it, expect } from 'vitest';
import { channel, gates, pier, startSurf, surfStep } from '../../src/game/lands/beach-surf';
import { surfBoard, surfShore, surfWaves, shells, fish } from '../../src/game/lands/beach-surf-art';

describe('Spetterbaai surf', () => {
  it('the current alone reaches the other end without completing a single trick', () => {
    const s = startSurf(1, channel, 0.3);
    for (let i = 0; i < 1000; i++) surfStep(s, { x: 0, z: 0, jump: false, dive: false }, 1 / 60);
    expect(s.finished).toBe(true);
    expect(s.tricks).toBe(0);
    expect(s.z).toBeCloseTo(-pier, 0);
  });
  it('a correctly timed jump or dive still needs steering', () => {
    const s = startSurf(-1, channel, 0);
    for (let i = 0; i < 1000 && !s.finished; i++) {
      const gate = gates[s.next];
      const ready = gate && Math.abs(gate.z - s.z) < 2.7;
      surfStep(s, { x: 0, z: 0, jump: ready && gate.action === 'jump', dive: ready && gate.action === 'dive' }, 1 / 60);
    }
    expect(s.finished).toBe(true);
    expect(s.tricks).toBe(0);
  });
  it('all tricks are possible both ways, at different frame rates, with or without extra help', () => {
    for (const side of [-1, 1])
      for (const help of [0, 0.3, 1])
        for (const hz of [20, 60, 120]) {
          const s = startSurf(side, channel, help);
          for (let i = 0; i < hz * 23 && !s.finished; i++) {
            const gate = gates[s.next];
            const steer = gate ? Math.sign(gate.x - s.x) : 0;
            const ready = gate && Math.abs(gate.z - s.z) < 0.5 * (5.4 - 1.65 * help);
            surfStep(s, { x: steer, z: 0, jump: ready && gate.action === 'jump', dive: ready && gate.action === 'dive' }, 1 / hz);
          }
          expect(s.finished).toBe(true);
          expect(s.tricks).toBe(gates.length);
        }
  });
  it('all models are batched and remain inside the district', () => {
    for (const g of [surfBoard('#ffd65c'), surfShore(), surfWaves(), shells(), fish()]) {
      g.computeBoundingBox();
      const { min, max } = g.boundingBox!;
      expect(Math.max(-min.x, max.x)).toBeLessThan(60);
      expect(Math.max(-min.z, max.z)).toBeLessThan(45);
      expect(g.attributes.color.count).toBe(g.attributes.position.count);
      g.dispose();
    }
  });
});
