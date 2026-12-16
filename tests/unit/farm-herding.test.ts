import { expect, it } from 'vitest';
import { bedX, herd, lambs, newFlock, pen } from '../../src/game/lands/farm-herding';

const dog = (x: number, z: number, call = false) => ({ x, z, call, help: 0 });
it('keeps waiting lambs out in the field and requires more than one call per crossing', () => {
  const sheep = newFlock();
  for (let f = 0; f < 600; f++) herd(sheep, [dog(7, 32, true)], 1 / 60);
  expect(sheep).toEqual(newFlock());
  herd(sheep, [dog(6, 23, true)], 1 / 60);
  for (let f = 0; f < 90; f++) herd(sheep, [], 1 / 60);
  expect(sheep[0].z).toBeGreaterThan(21);
  expect(sheep[0].called).toBe(true);
  expect(sheep.some((l) => l.home)).toBe(false);
  expect(sheep.slice(1)).toEqual(newFlock().slice(1));
});

it.each([20, 60, 120])('lets one shepherd walk all three to their own blankets at %i fps', (fps) => {
  const sheep = newFlock();
  for (const lamb of sheep) {
    for (let i = 0; i < fps * 7 && !lamb.home; i++) {
      const aim = Math.atan2(pen.x - lamb.x, pen.gate - lamb.z);
      herd(sheep, [dog(lamb.x - 2.7 * Math.sin(aim), lamb.z - 2.7 * Math.cos(aim))], 1 / fps);
      expect(Math.hypot(lamb.x - 19, lamb.z - 20)).toBeGreaterThan(1.52);
    }
    expect(lamb.home).toBe(true);
    expect(lamb.called).toBe(false);
  }
  for (let i = 0; i < fps * 3; i++) herd(sheep, [], 1 / fps);
  for (const [i, l] of sheep.entries()) {
    expect(l.x).toBeCloseTo(bedX(i));
    expect(l.z).toBeCloseTo(pen.bed);
  }
});

it('allows simultaneous steering, and a call does not turn the other child’s star silver', () => {
  const sheep = newFlock();
  for (let i = 0; i < 180; i++) herd(sheep, [dog(6, 14 + i / 10), dog(28, 26, i === 0)], 1 / 60);
  expect(sheep[0].home).toBe(true);
  expect(sheep[0].called).toBe(false);
  expect(sheep[1].x).toBe(lambs[1][0]);
  expect(sheep[2].x).toBeLessThan(24);
  expect(sheep[2].called).toBe(true);
});

it.each([5, 9, 11])('keeps the first lamb ahead of the child or tractor at %i m/s', (speed) => {
  const sheep = newFlock();
  for (let i = 0; i < (60 * 20) / speed; i++) herd(sheep, [dog(6, 13 + (speed * i) / 60)], 1 / 60);
  expect(sheep[0].home).toBe(true);
  expect(sheep.slice(1)).toEqual(newFlock().slice(1));
});
