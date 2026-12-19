import { snapshot } from '../../play-stats-plugin';
import { BUILD, labels } from '../../src/game/playStatsSchema';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { clearPlayStats, setPlayStatsEnabled, recordPlay, activityRows, readActivities, playStatsFile } from '../../src/game/playStats';
import { saveJson } from '../../src/game/storage';

vi.mock('../../src/game/storage', () => ({ saveJson: vi.fn(() => true), removeKey: vi.fn(), loadJson: vi.fn() }));

afterEach(() => {
  clearPlayStats();
  setPlayStatsEnabled(true);
  vi.clearAllMocks();
  vi.useRealTimers();
});
describe('local activity totals', () => {
  it('counts attempts by section, ignores invalid sections and keeps only aggregate fields', () => {
    recordPlay('Gebied · Kermis', 'visit');
    recordPlay('Boomtoppen 1', 'start');
    recordPlay('Boomtoppen 1', 'checkpoint', 1);
    recordPlay('Boomtoppen 1', 'retry', 2);
    recordPlay('Boomtoppen 1', 'retry', 2);
    recordPlay('Boomtoppen 1', 'retry', 20);
    recordPlay('Boomtoppen 1', 'finish');
    recordPlay('Boomtoppen 1', 'star2');
    expect(JSON.parse(playStatsFile()).activities[0]).toEqual({
      key: 'Boomtoppen 1',
      counts: { start: 1, retry: 3, checkpoint: 1, finish: 1, star2: 1 },
      checkpoints: [1, 0, 0],
      retries: [0, 2, 0]
    });
  });
  it('counts later rides after a finish, separately from hitting every target', () => {
    recordPlay('Achtbaan', 'start');
    recordPlay('Achtbaan', 'leave');
    recordPlay('Achtbaan', 'start');
    expect(activityRows()[0].counts.replay).toBeUndefined();
    recordPlay('Achtbaan', 'finish');
    recordPlay('Achtbaan', 'start');
    recordPlay('Achtbaan', 'finish');
    recordPlay('Achtbaan', 'goal');
    expect(activityRows()[0].counts).toEqual({start:3, leave:1, finish:2, replay:1, goal:1});
  });
  it('only writes once per batch and prevents later writes after clearing', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 50; i++) recordPlay('Gebied · Kermis', 'seconds');
    expect(saveJson).not.toHaveBeenCalled();
    vi.advanceTimersByTime(15000);
    expect(saveJson).toHaveBeenCalledTimes(1);
    expect(activityRows()[0].counts.seconds).toBe(50);
    recordPlay('Kraan', 'attempt');
    clearPlayStats();
    vi.advanceTimersByTime(15000);
    expect(saveJson).toHaveBeenCalledTimes(1);
    expect(activityRows()).toEqual([]);
  });
  it('opt-out blocks counting, even after clearing', () => {
    recordPlay('Kraan', 'attempt');
    setPlayStatsEnabled(false);
    recordPlay('Kraan', 'attempt');
    expect(activityRows()[0].counts.attempt).toBe(1);
    clearPlayStats();
    recordPlay('Kraan', 'visit');
    expect(activityRows()).toEqual([]);
  });
  it('bounds local data and discards malformed or unknown fields on reload', () => {
    const r = readActivities([
      null,
      { key: 'a@b' },
      { key: 'Kraan', slot: 1, counts: { attempt: 2, visit: -1, id: 44 }, retries: [9, 'a', -3, 99] }
    ]);
    expect([...r.values()]).toEqual([{ key: 'Kraan', counts: { attempt: 2 }, checkpoints: [0, 0, 0], retries: [9, 0, 0] }]);
    for (let i = 0; i < 200; i++) recordPlay('zone ' + i, 'visit');
    expect(activityRows()).toHaveLength(0);
    for (const key of labels) recordPlay(key, 'visit');
    expect(activityRows()).toHaveLength(labels.size);
  });
});

it('only accepts known activity counts, not arbitrary fields or labels', () => {
  recordPlay('Boomtoppen 1', 'finishSeconds', 21);
  recordPlay('Boomtoppen 1', 'finishSeconds', 9);
  recordPlay('Boomtoppen 1', 'replay');
  recordPlay('Boomtoppen 1', 'clean');
  recordPlay('Boomtoppen 1', 'short');
  const data = JSON.parse(playStatsFile());
  expect(data.build).toBe(BUILD);
  expect(data.activities[0].counts).toEqual({ finishSeconds: 30, replay: 1, clean: 1, short: 1 });
  expect(snapshot(playStatsFile())).toEqual(playStatsFile());
  expect(snapshot('{"clear":true}')).toBeNull();
  const valid = data.activities[0];
  for (const override of [
    { key: 'unknown' },
    { counts: { slot: 1 } },
    { extra: 'no' },
    { counts: { visit: -1 } },
    { retries: [1, 2.1, 3] }
  ]) {
    expect(() => snapshot(JSON.stringify({ ...data, activities: [{ ...valid, ...override }] }))).toThrow();
  }
});
