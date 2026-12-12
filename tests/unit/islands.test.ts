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
  state().visit(1);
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
  expect(readPassport({ cleared: 75, collected: 'abc' })).toEqual({ cleared: 0, collected: [], bonus: [] });
  expect(readPassport({ cleared: 2, collected: [1, 1, -1, 8, 2], bonus: [0, 0, 1, 2] })).toEqual({
    cleared: 2,
    collected: [1, 2],
    bonus: [0, 1]
  });
});
