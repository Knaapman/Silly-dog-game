import { afterEach, expect, it } from 'vitest';
import { changeLot, clearLot, lotBlocks, lotTarget, plots, readLot, useLot } from '../../src/game/yard/lot';
import { hammer, height } from '../../src/game/yard/workshop';
import { kickoff, parked, stepBall } from '../../src/game/lands/fair-arcade';

afterEach(clearLot);

it('restores only real bricks, bounds the height and keeps the neighbouring stack intact', () => {
  const clean = readLot([
    [1, 0, '4', hammer, null, 3],
    [3, 3, 3, 3, 3, 3, 3]
  ]);
  expect(clean).toHaveLength(20);
  expect(clean[0]).toEqual([1, 0]);
  expect(clean[1]).toHaveLength(height);
  const old = useLot.getState().cells;
  const { x, z } = plots[12];
  expect(lotBlocks(x, z)).toBe(false);
  for (let i = 0; i < height; i++) expect(changeLot(12, 2)).toBe(true);
  expect(changeLot(12, 0)).toBe(false);
  expect(lotBlocks(x, z)).toBe(true);
  expect(changeLot(12, hammer)).toBe(true);
  expect(changeLot(12, hammer)).toBe(false);
  expect(useLot.getState().cells).toEqual(old);
});

it('aims at the same plot on foot and from the cab, even near the edge', () => {
  for (const [i, { x, z }] of plots.entries()) {
    expect(lotTarget(x, z - 2.22, 0)).toBe(i);
    expect(lotTarget(x + 3.2, z, -Math.PI / 2, true)).toBe(i);
  }
  expect(lotTarget(-35, -5.8, Math.PI)).toBe(-1);
});

it('counts two drivers on a pass, banks a miss and scores at either end', () => {
  const ball = kickoff();
  const car = (slot: number, z: number, vz: number) => ({ ...parked(slot), driver: { slot }, x: 0, z, vz });
  stepBall(ball, [car(0, 2, -7)], 1 / 60);
  expect(ball.vz).toBeLessThan(0);
  stepBall(ball, [car(1, ball.z - 2, 7)], 1 / 60);
  expect(ball.vz).toBeGreaterThan(0);
  expect([...ball.assists]).toEqual([0, 1]);
  Object.assign(ball, { x: 6, z: 8.34 });
  expect(stepBall(ball, [], 1 / 60)).toBe(0);
  expect(ball.vz).toBeLessThan(0);
  for (const side of [-1, 1]) {
    Object.assign(ball, { x: 0, z: 8.34 * side, vz: 12 * side });
    expect(stepBall(ball, [], 1 / 60)).toBe(side);
  }
});

it('keeps an installed play piece at the top and lets a hammer clear the tile', () => {
  const i = 16;
  for (let k = hammer + 1; k <= hammer + 8; k++) {
    expect(changeLot(i, k)).toBe(true);
    expect(changeLot(i, 0)).toBe(false);
    expect(readLot(useLot.getState().cells)[i]).toEqual([k]);
    expect(changeLot(i, hammer)).toBe(true);
  }
});
