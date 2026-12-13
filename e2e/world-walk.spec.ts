import { expect, test } from '@playwright/test';
import { Game } from './game';
import { crossings, zone } from '../src/game/worldspace';

test('a child walks to the farm, feeds a calf and reunites without moving their friend', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.7);
  await g.join('kb2');
  await g.teleport(0, 0, 1, 19);
  await g.teleport(1, -12, 1, 6);
  await g.seconds(0.8);
  const before = await g.player(1);
  await page.keyboard.down('KeyS');
  for (let i = 0; i < 16; i++) {
    await g.seconds(0.5);
    const p = await g.player(0);
    expect(p.y).toBeGreaterThan(0);
    if (p.z > 70) break;
  }
  await page.keyboard.up('KeyS');
  await g.seconds(0.65, true);
  expect((await g.player(0)).z).toBeGreaterThan(67);
  expect((await g.player(1)).x).toBeCloseTo(before.x, 0);
  await expect(page.getByTestId('split-frames')).toBeVisible();
  await g.teleport(0, 36, 1, 89.9);
  await g.seconds(0.65);
  await g.teleport(0, 35, 1, 99);
  await g.seconds(0.65);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Fed animal 0')?.visible)).toBe(true);
  await g.tap('KeyN');
  await g.seconds(1);
  expect((await g.player(1)).z).toBeGreaterThan(91);
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-1);
  g.expectNoErrors();
});

test('each bridge has a walkable floor, on both banks and the middle, including the dream gates', async ({ page }) => {
  test.setTimeout(300000);
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await page.evaluate(() => (window as any).__silly.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] }));
  await g.seconds(0.75);
  for (const c of crossings) {
    for (const f of [-0.04, 0.5, 1.04]) {
      const x = c.ax + (c.bx - c.ax) * f,
        z = c.az + (c.bz - c.az) * f;
      await g.teleport(0, x, 1, z);
      await g.seconds(0.65);
      const p = await g.player(0);
      const label = zone(c.a.id).name + ' ' + c.b.name + ' ' + f;
      expect(Math.hypot(x - p.x, z - p.z), label).toBeLessThan(2);
      expect(p.y, label).toBeGreaterThan(0.28);
      expect(p.y, label).toBeLessThan(1.3);
    }
  }
  g.expectNoErrors();
});
