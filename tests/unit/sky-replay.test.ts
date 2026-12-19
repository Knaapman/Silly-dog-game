import { afterEach, describe, expect, it, vi } from 'vitest';
import { activityRows, clearPlayStats, setPlayStatsEnabled } from '../../src/game/playStats';
import { clearSky, fresh, scoreKey, setRun, useSky } from '../../src/game/sky/state';
import { removeKey, saveJson } from '../../src/game/storage';

vi.mock('../../src/game/storage', () => ({ saveJson: vi.fn(() => true), removeKey: vi.fn(), loadJson: vi.fn() }));

afterEach(() => {
  clearSky();
  clearPlayStats();
  setPlayStatsEnabled(true);
  vi.clearAllMocks();
});

describe('another go at a sky adventure', () => {
  it('keeps three stars after a fall, adds a crown for a clean replay and never duplicates the badge', () => {
    const key = scoreKey(-7, 2);
    for (const retries of [1, 0, 0]) {
      const run = fresh(-7, 2);
      setRun(0, run);
      if (retries) setRun(0, { ...run, retries });
      setRun(0, { ...run, retries, checkpoint: 3, finished: true, mask: 7, secret: true });
      expect(useSky.getState().best[key]).toBe(3);
      expect(useSky.getState().crowns).toEqual(retries ? [] : [key]);
    }
    expect(saveJson).toHaveBeenCalledWith('sky-crowns', [key]);
    expect(vi.mocked(saveJson).mock.calls.filter(([name]) => name === 'sky-crowns')).toHaveLength(1);
    expect(activityRows()[0].counts).toMatchObject({ start: 3, replay: 2, star3: 3, clean: 2, crown: 2 });
    expect(activityRows()[0].counts.leave).toBeUndefined();
    clearPlayStats();
    expect(useSky.getState().crowns).toEqual([key]);
    clearSky();
    expect(useSky.getState().crowns).toEqual([]);
    expect(removeKey).toHaveBeenCalledWith('sky-crowns');
  });

  it('cannot award a crown by combining prizes from different runs or players', () => {
    for (const slot of [0, 1]) {
      const run = fresh(-8);
      setRun(slot, run);
      setRun(slot, { ...run, mask: slot ? 7 : 3, secret: !slot, finished: true });
    }
    expect(useSky.getState().best[-8]).toBe(2);
    expect(useSky.getState().crowns).toEqual([]);
    expect(activityRows()[0].counts).toMatchObject({ start: 2, finish: 2, star1: 1, star2: 1 });
  });

  it.each(['clear', 'pause'])('does not count the tail of a run after a %s, but still awards its prizes', (change) => {
    const run = fresh(-5);
    setRun(0, run);
    if (change === 'clear') clearPlayStats();
    else {
      setPlayStatsEnabled(false);
      setPlayStatsEnabled(true);
    }
    setRun(0, { ...run, mask: 7, secret: true, finished: true, checkpoint: 3 });
    expect(useSky.getState().crowns).toEqual([-5]);
    expect(activityRows()[0]?.counts).toEqual(change === 'clear' ? undefined : { start: 1 });
    setRun(0, fresh(-5));
    expect(activityRows()[0].counts.start).toBe(change === 'clear' ? 1 : 2);
    expect(activityRows()[0].counts.replay).toBeUndefined();
  });
});
