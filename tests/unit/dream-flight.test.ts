import { expect, test } from 'vitest';
import {
  drift,
  driftSpeed,
  inCurrent,
  landing,
  meadow,
  nests,
  newFlight,
  nextNest,
  roost,
  touchDown,
  windSpeed
} from '../../src/game/village/dream-flight';
import * as art from '../../src/game/village/dream-flight-art';

test('wind sustains an intentional jump at a reachable cruise height across refresh rates', () => {
  for (const hz of [20, 30, 60, 120]) {
    const dt = 1 / hz;
    let y = 0.5,
      vy = 9.5;
    for (let frame = 0; frame < 4 * hz; frame++) {
      if (frame * dt >= 0.16) vy = windSpeed(y, vy, dt);
      vy -= 22 * 0.47 * dt;
      y += vy * dt;
      expect(y).toBeLessThan(12);
    }
    expect(y).toBeGreaterThan(nests[2].y + 2);
    expect(Math.abs(vy)).toBeLessThan(0.05);
  }
  expect(inCurrent(meadow.x, meadow.z)).toBe(true);
  expect(inCurrent(roost.x, roost.z)).toBe(true);
  for (const [x, z] of [
    [-17, 13],
    [0, 10],
    [0, -6],
    [10, 0],
    [11, 25],
    [32, 0]
  ])
    expect(inCurrent(x, z)).toBe(false);
});

test('each drifting deck stays in the wind and its velocity matches the moving artwork', () => {
  for (const n of nests)
    for (let t = 0; t < 25; t += 0.25) {
      const x = drift(n, t);
      for (const side of [-1, 1]) expect(inCurrent(x + side * n.r, n.z + side * n.r)).toBe(true);
      expect((drift(n, t + 0.0001) - drift(n, t - 0.0001)) / 0.0002).toBeCloseTo(driftSpeed(n, t), 5);
      expect(landing({ x, y: 0.5, z: n.z }, t, 1)).toBeUndefined();
      expect(landing({ x: x + n.r + 1, y: n.y + 0.5, z: n.z }, t, 1)).toBeUndefined();
    }
});
test('siblings rescue a shared flock, keep every chick after missing, and can improve the landing for gold', () => {
  const s = newFlight();
  const castle = { ...roost, y: 6.5 };
  expect(touchDown(s, 1, castle, 0, 0)).toBeUndefined();
  expect(nextNest(s, meadow.x, meadow.z, 0).z).toBe(nests[0].z);
  for (const [i, n] of nests.entries()) {
    const t = i * 4;
    const high = { x: drift(n, t) + 1.85, y: n.y + 0.5, z: n.z };
    expect(touchDown(s, i % 2, high, t, 0)).toBe('friend');
    expect(touchDown(s, i % 2, { ...high, y: 0.5 }, t + 1, 0)).toBeUndefined();
    expect(touchDown(s, 1 - (i % 2), { ...high, x: drift(n, t + 2) }, t + 2, 0)).toBe('bullseye');
    expect(touchDown(s, 1 - (i % 2), { ...high, x: drift(n, t + 2) }, t + 2, 0)).toBeUndefined();
  }
  expect(s.owners).toEqual([0, 1, 0]);
  expect(nextNest(s, 24, -47, 13)).toEqual(roost);
  expect(touchDown(s, 0, castle, 20, 0)).toBe('crown');
  expect(touchDown(s, 1, castle, 20, 0)).toBeUndefined();
});
test('a solo rescue accepts the whole landing pad with a smaller inner target for the bonus', () => {
  const s = newFlight();
  for (const n of nests) expect(touchDown(s, 0, { x: n.x + n.r - 0.1, y: n.y + 0.5, z: n.z }, 0, 1)).toBe('friend');
  expect(touchDown(s, 0, { ...roost, y: 6.5 }, 18, 0)).toBe('home');
  const n = nests[0],
    edge = { x: n.x + 1.3, y: n.y + 0.5, z: n.z };
  expect(landing(edge, 0, 0)?.gold).toBe(false);
  expect(landing(edge, 0, 1)?.gold).toBe(true);
});
test('wind meadow models have matching paint and geometry and the decks have a walkable centre', () => {
  for (const mesh of [
    art.plume(),
    art.chick('#ffdd00'),
    art.crown(),
    art.meadowModel(),
    art.direction(),
    ...nests.map(art.nestModel)
  ]) {
    mesh.computeBoundingSphere();
    expect(mesh.boundingSphere!.radius).toBeGreaterThan(0.1);
    expect(mesh.boundingSphere!.radius).toBeLessThan(8);
    expect(mesh.attributes.position.count).toBe(mesh.attributes.color.count);
    mesh.dispose();
  }
});
