import { describe, expect, it } from 'vitest';
import * as coast from '../../src/game/lands/beach-coast';

describe('Spetterbaai', () => {
  it('each walking route starts below the sand and joins a deck without a step', () => {
    for (const [
      i,
      {
        center: [x, y, z],
        half: [w, h],
        angle: a
      }
    ] of coast.ramps.entries()) {
      const horizontal = x - h * Math.sin(a),
        vertical = y + h * Math.cos(a);
      const ends = [-1, 1]
        .map((side) => [horizontal + side * w * Math.cos(a), vertical + side * w * Math.sin(a)])
        .sort((a, b) => a[1] - b[1]);
      const deck = coast.platforms[i];
      expect(ends[0][1]).toBeLessThan(0);
      expect(Math.abs(a)).toBeLessThan(Math.PI / 6);
      expect(Math.abs(ends[1][0] - deck.center[0])).toBeLessThan(deck.half[0]);
      expect(Math.abs(z - deck.center[2])).toBeLessThan(deck.half[2]);
      expect(Math.abs(ends[1][1] - deck.center[1] - deck.half[1])).toBeLessThan(0.05);
    }
  });
  it('the coast uses finite, batched scenery contained inside the walkable district', () => {
    const builders = [coast.shallows, coast.reefs, coast.pirate, coast.sail, coast.tower, coast.grotto, coast.chest];
    for (const make of builders) {
      const shape = make();
      try {
        expect(shape.attributes.color.count).toBe(shape.attributes.position.count);
        shape.computeBoundingBox();
        const { min, max } = shape.boundingBox!;
        expect(Math.max(-min.x, max.x)).toBeLessThan(56);
        expect(Math.max(-min.z, max.z)).toBeLessThan(41);
        expect(max.y).toBeLessThan(15);
      } finally {
        shape.dispose();
      }
    }
  });
});
