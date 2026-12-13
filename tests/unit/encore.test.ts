import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { cartStart, waitingAtCart } from '../../src/game/village/encore';

it('keeps the first cart at the shop and starts the next visit near but clear of the mat', () => {
  const first = cartStart(false);
  const repeat = cartStart(true);
  expect(first).toMatchObject({ x: 6, z: -3 });
  const distance = Math.hypot(repeat.x - 12, repeat.z - 1);
  expect(distance).toBeGreaterThan(3.65);
  expect(distance).toBeLessThan(5);
});
it('gives a child at the chair priority even when a sibling boards the cart', () => {
  const chair = new Vector3(-16, 1.52, -10);
  const driver = { bot: false, asleep: false, position: new Vector3(8.6, 1, -2.35) };
  const sibling = { ...driver, position: chair };
  expect(waitingAtCart([driver], chair, 0)).toBe('wave');
  expect(waitingAtCart([driver], chair, 1)).toBe('ride');
  expect(waitingAtCart([driver, sibling], chair, 1)).toBe('home');
  expect(waitingAtCart([driver, { ...sibling, bot: true }], chair, 1)).toBe('ride');
});
