import { expect, test, vi } from 'vitest';
import { Vector3 } from 'three';
import { bestTime, courses, finish } from '../../src/game/lands/courses';
import { aimIndex, newRound, playLeg } from '../../src/game/lands/sprint-play';
import { makeInputFrame, setInputFrame } from '../../src/game/input';
import { saveJson } from '../../src/game/storage';
import type { PlayerRuntime } from '../../src/game/runtime';

vi.mock('../../src/game/audio', () => ({ playXylo: vi.fn() }));
vi.mock('../../src/game/storage', async (original) => ({
  ...(await original<typeof import('../../src/game/storage')>()),
  loadJson: (key: string) =>
    key === 'sprints:v1' ? Object.fromEntries([-2, -3, -4, -5, -6, -7, -8].map((id) => [id + '/0', 9])) : undefined,
  saveJson: vi.fn()
}));

test('only comparable routes continue their previous best, saving a new one leaves prior editions intact', () => {
  for (const id of [-2, -3, -8]) expect(bestTime(id, 0)).toBe(9);
  for (const id of [-4, -5, -6, -7]) {
    expect(bestTime(id, 0)).toBe(Infinity);
    expect(finish(id, 0, 20).best).toBe(true);
    expect(bestTime(id, 0)).toBe(20);
    expect(saveJson).toHaveBeenLastCalledWith('sprints:v1', expect.objectContaining({ [id + '/0']: 9 }));
  }
});

function runner() {
  return { source: 'kb1', position: new Vector3(), hop: vi.fn() } as unknown as PlayerRuntime;
}

test('chicks accept a reverse route, never count twice and always point to a missing chick', () => {
  const c = courses[-5],
    s = newRound(),
    p = runner();
  let leg = 1;
  for (const [which, next] of [
    [3, 2],
    [3, 0],
    [1, 3],
    [2, 4]
  ]) {
    p.position.fromArray(c.points[which]);
    const advance = playLeg(c, s, leg, p, 0, 1 / 60);
    expect(advance).toBe(next);
    leg = advance || leg;
    if (leg < 4) expect(s.picks).not.toContain(aimIndex(c, s, leg));
  }
  expect(s.picks).toEqual([3, 1, 2]);
});

test('only a held jump in the high spray opens the shortcut, and it lasts for one pillar', () => {
  const c = courses[-7];
  for (const [held, time, boost] of [
    [true, 0.35, true],
    [false, 0.35, false],
    [true, 1, false]
  ] as const) {
    const s = newRound(),
      p = runner();
    setInputFrame('kb1', makeInputFrame(0, 0, { jump: held }));
    p.position.fromArray(c.points[3]);
    expect(playLeg(c, s, 3, p, time, 1 / 60)).toBe(4);
    expect(p.hop).toHaveBeenCalledTimes(Number(boost));
    setInputFrame('kb1', makeInputFrame());
    p.position.fromArray(c.points[5]);
    expect(playLeg(c, s, 4, p, 1, 1 / 60)).toBe(boost ? 6 : 0);
    expect(s.skip).toBe(0);
  }
});
