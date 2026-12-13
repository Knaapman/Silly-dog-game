import { afterEach, expect, it } from 'vitest';
import { useGame } from '../../src/game/store';

const get = useGame.getState;
afterEach(() => get().backToTitle());

it('turns the provisional mouse preview into the first controller player without an extra animal', () => {
  get().start('kb1', true, null, true);
  const animal = get().players[0];
  get().claimStart(['pad1']);
  expect(get().players).toMatchObject([{ slot: animal.slot, source: 'pad1', picking: true, species: animal.species }]);
  get().claimStart(['pad0']);
  get().join('pad0', true);
  expect(get().players.map((p) => p.source)).toEqual(['pad1', 'pad0']);
});

it('preserves active keyboard and touch players when a controller joins', () => {
  get().start('kb1', true, null, true);
  get().claimStart(['kb1']);
  get().claimStart(['pad0']);
  expect(get().players[0].source).toBe('kb1');
  get().backToTitle();
  get().start('touch', true);
  get().claimStart(['pad0']);
  expect(get().players[0].source).toBe('touch');
});
