import { expect, test } from 'vitest';
import { locationOf, reached, STOPS, trailFrom } from '../../src/game/trails';
import { ZONES } from '../../src/game/layout';

test('each zone starts a trail of three distinct stops', () => {
  expect(STOPS.map((stop) => stop.zone).sort()).toEqual(Object.keys(ZONES).sort());
  STOPS.forEach((start, i) => {
    const { stops, index } = trailFrom(i);
    expect(stops[index]).toBe(start);
    expect(new Set(stops).size).toBe(3);
    for (const stop of stops) expect(locationOf(stop)).toHaveLength(2);
  });
});

test('only an awake human player can collect a checkpoint', () => {
  const stop = STOPS[1];
  const [x, z] = locationOf(stop);
  const player = { bot: false, asleep: false, position: { x, z } };
  expect(reached(stop, player)).toBe(true);
  expect(reached(stop, { ...player, bot: true })).toBe(false);
  expect(reached(stop, { ...player, asleep: true })).toBe(false);
  expect(reached(stop, { ...player, position: { x: x + 7, z } })).toBe(false);
});
