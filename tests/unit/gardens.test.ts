import { expect, it, afterEach } from 'vitest';
import { adopt, home, care, clearHomes, readGarden, place } from '../../src/game/play/Companions';
afterEach(clearHomes);
it('keeps three resident dinos per colour, retains the first and restores growth', () => {
  for (const c of ['#ee4266', '#ff3399', '#0099ff', '#88abcd']) adopt(0, c);
  care(0, 0, { fed: 3, hat: 2 });
  expect(home(0).residents).toHaveLength(3);
  expect(home(1).residents).toHaveLength(0);
  expect(readGarden(JSON.parse(JSON.stringify(home(0)))).residents[0]).toEqual({ color: '#ee4266', fed: 3, hat: 2 });
  expect(readGarden({ residents: [{ color: '', fed: 4, hat: -1 }], active: 11, plots: [-5, 200] }).active).toBe(-1);
});
it('moves furniture atomically and never overwrites an occupied plot', () => {
  expect(place(0, 4, 9, 15)).toBe(false);
  expect(place(0, 4, 5, 15)).toBe(true);
  expect(home(0).plots[4]).toBe(-1);
  expect(home(0).plots[5]).toBe(15);
  expect(home(1).plots[4]).toBe(15);
});
