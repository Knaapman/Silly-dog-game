import { expect, test, vi } from 'vitest';
import { Object3D, Vector3 } from 'three';
import { bestTime, courses, finish } from '../../src/game/lands/courses';
import { aimIndex, choirOffset, comet, finaleSeconds, newRound, playLeg, showCollection } from '../../src/game/lands/sprint-play';
import { collectionToy, makeToys } from '../../src/game/lands/sprint-toys';
import { playGhost } from '../../src/game/audio';
import { makeInputFrame, setInputFrame } from '../../src/game/input';
import { saveJson } from '../../src/game/storage';
import { spawners, type PlayerRuntime } from '../../src/game/runtime';

vi.mock('../../src/game/audio', () => ({
  playXylo: vi.fn(), playCheep: vi.fn(), playCluck: vi.fn(), playClack: vi.fn(), playGhost: vi.fn(),
  playSplash: vi.fn(), playSplat: vi.fn(), playCrack: vi.fn(), playTwinkle: vi.fn()
}));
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
  return { slot: 0, source: 'kb1', position: new Vector3(), velocity: new Vector3(), facing: 0, hop: vi.fn() } as unknown as PlayerRuntime;
}

test('both singers can be reached across every approach, including the sideways jump and the final ramp', () => {
  const c = courses[-8], p = runner();
  for (let i = 1; i < c.points.length; i++) {
    const [x, y, z] = c.points[i];
    const [fromX, , fromZ] = i === 8 ? [-33, 3.7, 18] : c.points[i - 1];
    const [a, b] = choirOffset(c, i);
    expect(a * (x - fromX) + b * (z - fromZ)).toBeCloseTo(0);
    expect(Math.hypot(a, b)).toBeGreaterThan(0.8);
    const s = newRound();
    for (const sign of [-1, 1]) {
      p.position.set(x + sign * a, y, z + sign * b);
      expect(playLeg(c, s, i, p, 0, 1 / 60)).toBe(i + 1);
    }
    expect(s.picks).toEqual([0, 1]);
  }
});

test('choir replays exactly the chosen tune once and bows after the final note', () => {
  const c = courses[-8], p = runner(), s = newRound();
  const choices = [0, 1, 1, 0, 0, 1, 0, 1];
  const singers = choices.map(() => new Object3D());
  const sung = vi.mocked(playGhost);
  sung.mockClear();
  choices.forEach((choice, i) => {
    const [a, b] = choirOffset(c, i + 1);
    const sign = choice ? 1 : -1;
    p.position.fromArray(c.points[i + 1]);
    p.position.x += sign * a;
    p.position.z += sign * b;
    playLeg(c, s, i + 1, p, i, 1 / 60);
  });
  const tune = sung.mock.calls.map(([note]) => note);
  expect(s.picks).toEqual(choices);
  expect(tune).toHaveLength(8);
  choices.forEach((choice, i) => expect(tune[i] >= 4).toBe(!!choice));
  sung.mockClear();
  const show = (elapsed: number) => showCollection(c, s, p, singers, 20 + elapsed, 20 + finaleSeconds);
  show(0);
  expect(sung).not.toHaveBeenCalled();
  for (let n = 1; n <= 120; n++) show(n / 20);
  expect(sung.mock.calls.map(([note]) => note)).toEqual(tune);
  expect(singers.every(part => part.rotation.x > 0.8)).toBe(true);
  show(6.99);
  expect(sung).toHaveBeenCalledTimes(8);
});

test('each brick keeps its chosen colour in the robot and only the head has a face', () => {
  const c = courses[-3], p = runner(), s = newRound();
  const toys = makeToys(c.game);
  const parts = c.points.slice(1).map(() => new Object3D());
  for (let i = 1; i < c.points.length; i++) {
    p.position.fromArray(c.points[i]);
    if (i % 2 === 0) p.position.x += 1;
    playLeg(c, s, i, p, Math.PI / 6, 1 / 60);
  }
  showCollection(c, s, p, parts, 5, 5 + finaleSeconds);
  expect(s.bonus).toBe(4);
  parts.forEach((part, i) => {
    expect(collectionToy(toys, part)).toBe(i === 7 ? toys.extra : i % 2 ? toys.pink : toys.blue);
  });
  Object.values(toys).forEach(toy => toy.dispose());
});

test('rolling straight through a snowman still bursts the ball, without a ranged shot bonus', () => {
  const c = courses[-6], p = runner(), s = newRound();
  p.position.fromArray(c.points[1]);
  s.roll = 0.8;
  s.shot = 0.5;
  s.ball.set(12, 4, 17);
  expect(playLeg(c, s, 1, p, 0, 1 / 60)).toBe(2);
  expect(s).toMatchObject({ bonus: 0, shot: 0, roll: 0 });
});

test('one twin egg and one ordinary egg hatch three babies for their own runner', () => {
  const c = courses[-4], p = runner(), s = newRound();
  const hatch = vi.spyOn(spawners, 'babyDino');
  try {
    p.position.fromArray(c.forks![1]);
    expect(playLeg(c, s, 1, p, 0, 1 / 60)).toBe(2);
    p.position.fromArray(c.points[2]);
    expect(playLeg(c, s, 2, p, 1, 1 / 60)).toBe(3);
    expect(hatch.mock.calls.map(([slot]) => slot)).toEqual([0, 0, 0]);
    expect(s.bonus).toBe(3);
  } finally {
    hatch.mockRestore();
  }
});

test('catching the same flying star only lights it once and the next star is optional', () => {
  const c = courses[-2], p = runner(), s = newRound();
  p.position.fromArray(comet(c.points[0], c.points[1], 0));
  for (let n = 0; n < 2; n++) expect(playLeg(c, s, 1, p, 0, 1 / 60)).toBe(0);
  for (let i = 1; i <= 2; i++) {
    p.position.fromArray(c.points[i]);
    expect(playLeg(c, s, i, p, i, 1 / 60)).toBe(i + 1);
  }
  expect(s).toMatchObject({ picks: [1], bonus: 1 });
});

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
  const chicks = s.picks.map(() => new Object3D());
  const [x, , z] = c.points[c.points.length - 1];
  p.position.set(0, 0, 0);
  showCollection(c, s, p, chicks, 12, 10 + finaleSeconds);
  for (const chick of chicks) expect(Math.hypot(chick.position.x - x - 2.4, chick.position.z - z)).toBeLessThan(1.3);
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
