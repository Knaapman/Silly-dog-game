import { beforeEach, expect, test } from 'vitest';
import { readPassport, resumeIsland, useJourney } from '../../src/game/islands/journey';
import { useProgress } from '../../src/game/progress';
const state = useJourney.getState;
beforeEach(() => {
  state().visit(null);
  state().reset();
  useProgress.getState().reset();
});
test('partial save survives a visit to a completed island and rewards are unique', () => {
  state().visit(3);
  expect(state().island).toBeNull();
  state().visit(0);
  expect(state().win()).toBe(false);
  for (const i of [2, 0, 1]) expect(state().find(i)).toBe(true);
  expect(state().find(2)).toBe(false);
  expect(state().win()).toBe(true);
  expect(state().win()).toBe(false);
  expect(resumeIsland()).toBe(1);
  state().visit(1);
  state().find(2);
  state().visit(0);
  [0, 1, 2].forEach((i) => state().find(i));
  state().win();
  state().startParty();
  state().surprise();
  state().surprise();
  state().visit(resumeIsland());
  expect(state().found).toEqual([2]);
  expect(state().passport.bonus).toEqual([0]);
  expect(useProgress.getState().starsEver).toBe(2);
});
test('discard corrupt progress, duplicates and out of bounds stops', () => {
  expect(readPassport({ cleared: 75, collected: 'abc' })).toEqual({ completed: [], collected: [[], [], []], bonus: [] });
  expect(readPassport({ cleared: 2, collected: [1, 1, -1, 8, 2], bonus: [0, 0, 1, 2] })).toEqual({
    completed: [0, 1],
    collected: [[], [], [1, 2]],
    bonus: [0, 1]
  });
});

test('starts on the last island, saves other pickups and awards one star per win in any order', () => {
  for (const i of [2, 1, 0]) {
    state().visit(i);
    expect(state().island).toBe(i);
    state().find(i);
  }
  for (const i of [2, 0, 1]) {
    state().visit(i);
    expect(state().found).toEqual([i]);
    [0, 1, 2].forEach((stop) => state().find(stop));
    expect(state().win()).toBe(true);
    state().startParty();
    state().surprise();
    const saved = readPassport(JSON.parse(JSON.stringify(state().passport)));
    expect(saved).toEqual(state().passport);
    useJourney.setState({ passport: saved });
  }
  expect(state().passport.completed).toEqual([2, 0, 1]);
  expect(useProgress.getState().starsEver).toBe(6);
});
