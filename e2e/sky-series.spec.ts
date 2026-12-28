import { test, expect } from '@playwright/test';
import { gates } from '../src/game/lands/gates';
import { hubX, levelX, lift, scoreKey } from '../src/game/sky/state';
import { Game } from './game';

test('finish a series, ride a moving wagon, dodge apples and replay the middle lane', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(() => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && !!(window as any).__silly.step);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  const gate = gates.find((k) => k.to === -5)!;
  const enter = async (x: number, z: number) => {
    await g.teleport(0, x, 1, z);
    await g.seconds(0.5);
    await g.hold('KeyW', 0.45);
    await g.seconds(0.6, true);
  };
  await enter(lift.x, lift.z + 3.5);
  await enter(gate.x, gate.z + 2);
  const current = () => page.evaluate(() => (window as any).__silly.useSky.getState().slots[0]);
  for (const level of [1, 2, 3]) {
    const x = levelX(gate.exitX, level);
    expect((await g.player()).x).toBeCloseTo(x, 0);
    expect(await current()).toMatchObject({ level, id: -5, checkpoint: 0 });
    await expect(page.getByTestId('sky-run-0').getByLabel('Diamant rechts')).toBeVisible();
    if (level === 2) {
      const t = await page.evaluate(() => (window as any).__silly.clock.gameClock.time);
      await g.teleport(0, x + 7 * Math.sin(t * 0.76), 0.65, -9);
      await g.seconds(1.35, true);
      const rider = await g.player();
      expect(rider.z).toBeCloseTo(-9, 0);
      expect(rider.y).toBeGreaterThan(0);
      expect(Math.abs(rider.x - x - 7 * Math.sin((t + 1.35) * 0.76))).toBeLessThan(2.7);
      await g.screenshot('test-results/wagons.jpg');
    }
    if (level === 3) {
      await g.screenshot('test-results/apples.jpg');
      await g.teleport(0, x - 1.35, 1, -12);
      await g.seconds(4.2);
      expect((await g.player()).z).toBeCloseTo(0, 0);
      expect((await current()).retries).toBe(1);
    }
    for (const z of [-28, -56, -83]) {
      await g.teleport(0, x, 1, z);
      await g.seconds(0.6);
    }
    expect(await current()).toMatchObject({ finished: true, checkpoint: 3 });
    expect(await page.evaluate((k) => (window as any).__silly.useSky.getState().best[k], scoreKey(-5, level))).toBe(1);
    await g.teleport(0, x + (level === 3 ? 0 : 3), 1, -86);
    await g.seconds(0.65, true);
  }
  expect((await g.player()).x).toBeCloseTo(hubX, 0);
  await enter(gate.x, gate.z + 2);
  expect(await current()).toMatchObject({ level: 2, checkpoint: 0 });
  await g.teleport(0, levelX(gate.exitX, 2), 1, -28);
  await g.seconds(0.6, true);
  await expect(page.getByTestId('sky-run-0').getByLabel('Roze ster rechts')).toBeVisible();
  const rows = await page.evaluate(() => (window as any).__silly.playStats.activityRows());
  const info = (i: number) => rows.find((r: { key: string }) => r.key === 'Appelspoor ' + i);
  expect(info(1).counts).toMatchObject({ finish: 1, clean: 1, short: 1 });
  expect(info(2).counts).toMatchObject({ start: 2, finish: 1, clean: 1, replay: 1 });
  expect(info(3).counts).toMatchObject({ finish: 1, retry: 1 });
  expect(info(3).counts.clean).toBeUndefined();
  expect(info(3).counts.finishSeconds).toBeGreaterThanOrEqual(5);
  expect(info(3).retries).toEqual([1, 0, 0]);
  expect(info(3).checkpoints).toEqual([1, 1, 1]);
  g.expectNoErrors();
});
