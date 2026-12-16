import { test, expect } from '@playwright/test';
import { Game } from './game';
import { perches } from '../src/game/lands/wildwood-canopy';

test('Springbos: walk across the suspension bridge, jump and reunite a family together', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1');
  await page.waitForFunction(() => !!(window as any).__silly?.world && typeof (window as any).__silly.step === 'function');
  await g.state("g=>g.start('kb1',false,-9)");
  await g.seconds(1.5);
  await g.teleport(0, -11, 7, -18);
  await g.seconds(0.6);
  await g.hold('KeyD', 2.4);
  const mid = await g.player();
  expect(mid.x).toBeGreaterThan(7);
  expect(mid.y).toBeGreaterThan(5);
  expect(mid.y).toBeLessThan(5.85);
  await g.hold('KeyD', 2.46);
  await g.seconds(0.35);
  const nest = await g.player();
  expect(nest.x).toBeGreaterThan(28);
  expect(nest.x).toBeLessThan(33);
  expect(nest.y).toBeGreaterThan(6.3);
  const awake = () =>
    page.evaluate(
      () => (window as any).__silly.scene.getObjectByName('wildwood-owls').children.filter((b: any) => b.userData.awake).length
    );
  expect(await awake()).toBe(0);
  await page.keyboard.down('KeyD');
  await g.tap('Space');
  await g.seconds(0.7);
  await page.keyboard.up('KeyD');
  await g.seconds(0.5);
  expect(await awake()).toBe(1);
  await g.join('kb2');
  for (const [i, p] of perches.entries()) {
    if (i === 0) continue;
    await g.teleport(i % 2, p.x, p.y + 1, p.z);
    await g.seconds(0.55);
  }
  expect(await awake()).toBe(5);
  await g.teleport(1, 30, 7, -18);
  await g.seconds(1.8, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('wildwood-crown').visible)).toBe(false);
  const chicks = await page.evaluate(() =>
    (window as any).__silly.scene.getObjectByName('wildwood-owls').children.map((b: any) => b.position.y)
  );
  expect(Math.max(...chicks)).toBeGreaterThan(9);

  g.expectNoErrors();
});
