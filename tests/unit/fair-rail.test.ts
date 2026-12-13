import { expect, it } from 'vitest';
import { railFrame, trackBed, gondola, spinner, wheelFrame, boardingPad } from '../../src/game/lands/fair-rail';
import { mazeFrame, theatre, marketStall, ghost, pathways } from '../../src/game/lands/fair-plaza';
it('keeps the train on a loop, inside the fair and clear of exits', () => {
  expect(railFrame(0).pos.distanceTo(railFrame(1).pos)).toBeLessThan(0.0001);
  for (let i = 0; i < 100; i++) {
    const { pos, dir, right } = railFrame(i / 100);
    expect(dir.dot(right)).toBeCloseTo(0);
    expect(pos.x).toBeGreaterThan(5);
    expect(pos.x).toBeLessThan(40);
    expect(pos.z).toBeLessThan(-6);
    expect(pos.z).toBeGreaterThan(-35);
    expect(pos.y).toBeGreaterThan(0.1);
  }
});
it('batches fair decorations and rides into bounded, colour-complete geometry', () => {
  for (const g of [
    trackBed(),
    spinner(),
    wheelFrame(),
    gondola('#ff6688'),
    boardingPad(),
    mazeFrame(),
    theatre(),
    marketStall(true),
    marketStall(false),
    ghost('#ff6611'),
    pathways()
  ]) {
    g.computeBoundingSphere();
    expect(g.boundingSphere?.radius).toBeLessThan(66);
    expect(g.attributes.color.count).toBe(g.attributes.position.count);
    g.dispose();
  }
});
