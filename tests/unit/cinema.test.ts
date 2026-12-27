import { expect, test } from 'vitest';
import { History, half, hz, stride, type Actor, type Look } from '../../src/game/cinema/poses';
import { cut, duration, highlights, impact, playhead, validClip, type Clip } from '../../src/game/cinema/reel';
import { paper } from '../../src/game/drawing/sketch';

const look: Look = { slot: 0, species: 'dog', coat: 1, hat: 'flower' };
const actor: Actor = { ...look, start: 0, poses: new Float32Array(stride * 81) };
const clip = (id: number, kind = 'tumble', slot = 0): Clip =>
  ({ id, kind, cast: [{ ...actor, slot }], area: -7, night: false });

test('one bounded, event-relative four-second cut survives tape wrap and later overwrites', () => {
  const tape = new History();
  for (let t = 0; t <= 250; t++) {
    const p = tape.write(t, look, 12)!;
    p[0] = 100 + t / hz;
    p[1] = 1;
    p[2] = -38;
    expect(tape.write(t, look, 12)).toBeUndefined();
  }
  const a = tape.cut(209, tape.at(209)!)!;
  expect(a.poses.length).toBe(81 * stride);
  expect(a.poses[half * stride]).toBe(0);
  expect(a.poses[2]).toBe(0);
  tape.write(253, look, 12)![0] = 888;
  expect(a.poses[0]).toBeCloseTo(-2);
  expect(a.poses[80 * stride]).toBeCloseTo(2);
  tape.clear();
  expect(tape.at(209)).toBeUndefined();
});

test('a portal, changing players and actors in a different part of the park are cuts', () => {
  const tape = new History();
  for (let i = 0; i <= 80; i++) tape.write(i, look, i < 53 ? 1 : 2)![0] = i < 20 ? 30 : 0;
  const actor = tape.cut(40, tape.at(40)!)!;
  expect(actor.start).toBe(20);
  expect(actor.poses.length).toBe(33 * stride);
  expect(tape.cut(40, tape.at(10)!)).toBeUndefined();
});

test('shortlist varies jokes and players, keeps exactly one instance of a single clip', () => {
  const options = [clip(1, 'story1', 1), clip(2, 'globe', 2), clip(3), clip(4), clip(5)];
  const best = highlights(options);
  expect(best.map(c => c.id)).toEqual([1, 2, 5]);
  expect(highlights([options[0]])).toEqual([options[0]]);
  expect(highlights([])).toEqual([]);
});

test('the 19.8 s reel slows the real action down, then shows the landing from another angle', () => {
  expect(3 * duration).toBeCloseTo(19.8);
  expect(playhead(impact)).toBeCloseTo(half);
  expect(playhead(impact + 0.1) - playhead(impact)).toBeCloseTo(0.35 * 0.1 * hz);
  expect(playhead(cut)).toBeLessThan(playhead(cut - 0.01));
  expect(playhead(duration)).toBe(80);
});

test('reject malformed saved films before instantiating the actors or a sketch', () => {
  expect(validClip({ ...clip(1), sketch: paper() })).toBe(true);
  expect(validClip({ ...clip(1), sketch: { colors: [] } })).toBe(false);
  expect(validClip({ ...clip(1), cast: [{ ...actor, coat: -1 }] })).toBe(false);
  expect(validClip({ ...clip(1), cast: [actor, actor, actor, actor, actor] })).toBe(false);
  expect(validClip({ ...clip(1), cast: [{ ...actor, poses: actor.poses.slice().fill(NaN) }] })).toBe(false);
  expect(validClip({ ...clip(1), cast: [] })).toBe(false);
});
