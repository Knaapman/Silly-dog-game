import { describe, it, expect } from 'vitest';
import {
  advanceChick,
  reached,
  restore,
  resetChick,
  startChick,
  useChick,
  pauseChick,
  trail,
  chickHints
} from '../../src/game/quests/ChickProgress';

describe('Kuikenpad', () => {
  it('protects progress while another quest is active and allows voluntary replay', () => {
    resetChick();
    pauseChick(true);
    advanceChick();
    expect(useChick.getState().stage).toBe(0);
    startChick();
    expect(useChick.getState().stage).toBe(1);
    advanceChick();
    startChick();
    expect(useChick.getState().stage).toBe(2);
    for (let i = 2; i <= 6; i++) advanceChick();
    advanceChick();
    expect(useChick.getState()).toMatchObject({ stage: 0, done: true });
    startChick();
    expect(useChick.getState()).toMatchObject({ stage: 1, done: true });
    resetChick();
  });
  it('restores each stop and rejects invalid saves', () => {
    expect(chickHints).toHaveLength(trail.length);
    for (let stage = 0; stage < trail.length; stage++) expect(restore({ stage, done: false }).stage).toBe(stage);
    for (const stage of [-1, 0.5, 7, NaN]) expect(restore({ stage, done: false }).stage).toBe(0);
  });
  it('requires a high jump and a call right at the summit', () => {
    expect(reached(3, 0, 2.4, false)).toBe(false);
    expect(reached(3, 0.8, 3.55, false)).toBe(true);
    expect(reached(4, 0, 0.5, true)).toBe(false);
    expect(reached(4, 0, 10.5, false)).toBe(false);
    expect(reached(4, 2, 10.5, true)).toBe(true);
  });
});
