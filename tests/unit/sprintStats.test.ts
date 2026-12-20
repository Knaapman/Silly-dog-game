import { afterEach, expect, it } from 'vitest';
import { snapshot } from '../../play-stats-plugin';
import { courses, sprintLabel, sprintStats } from '../../src/game/lands/courses';
import { activityRows, clearPlayStats, playStatsFile, setPlayStatsEnabled } from '../../src/game/playStats';

afterEach(() => {
  clearPlayStats();
  setPlayStatsEnabled(true);
});

it('exports gold and late finishes on each named sprint without runner or record data', () => {
  for (const course of Object.values(courses)) {
    const first = sprintStats(course);
    const second = sprintStats(course);
    first.start();
    second.start();
    first.end({ time: course.seconds, gold: true });
    second.end({ time: course.seconds + 2.4, gold: false });
    first.end(); // Leaving the area after a finish is not a second result.
  }
  const rows = JSON.parse(snapshot(playStatsFile())!).activities;
  expect(rows).toHaveLength(7);
  for (const course of Object.values(courses)) {
    expect(rows).toContainEqual({
      key: sprintLabel(course),
      counts: { start: 2, finish: 2, goal: 1, finishSeconds: 2 * course.seconds + 2 },
      retries: [0, 0, 0],
      checkpoints: [0, 0, 0]
    });
  }
});

it('counts restarts and exits once, and only records a replay after a finish', () => {
  const race = sprintStats(courses[-4]);
  race.start();
  race.start();
  race.end({ time: 17, gold: false });
  race.start();
  race.end();
  race.end();
  expect(activityRows()[0].counts).toEqual({ start: 3, leave: 2, finish: 1, finishSeconds: 17, replay: 1 });
});

it('ignores a finish that crosses a clear or a change to the counting preference', () => {
  const race = sprintStats(courses[-4]);
  const score = { time: 10, gold: true };
  race.start();
  clearPlayStats();
  race.end(score);
  expect(activityRows()).toEqual([]);
  setPlayStatsEnabled(false);
  race.start();
  setPlayStatsEnabled(true);
  race.end(score);
  expect(activityRows()).toEqual([]);
  race.start();
  setPlayStatsEnabled(false);
  setPlayStatsEnabled(true);
  race.end(score);
  expect(activityRows()[0].counts).toEqual({ start: 1 });
  race.start();
  race.end(score);
  expect(activityRows()[0].counts).toEqual({ start: 2, finish: 1, finishSeconds: 10, goal: 1 });
});

it('retains the earlier course totals under their original names', () => {
  const race = courses[-4];
  for (const c of [race, { ...race, revision: undefined }]) {
    const run = sprintStats(c);
    run.start();
    run.end({ time: 12, gold: true });
  }
  const rows = JSON.parse(snapshot(playStatsFile())!).activities;
  expect(rows.map((r: { key: string }) => r.key).sort()).toEqual(['Sprint · Vulkaansprong', 'Sprint · Vulkaansprong · Tweeling']);
});
