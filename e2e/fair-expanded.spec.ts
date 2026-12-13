import { test, expect } from '@playwright/test';
import { Game } from './game';

test('fairground: ride together, exit independently, then find the mirror and the ghost choir', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.6);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.locator('[data-place=park]').click();
  await page.locator('[data-place=carnival]').click();
  await g.seconds(1.2);
  await g.teleport(0, -27, 1, -21.1);
  await g.teleport(1, -26, 1, -21.1);
  await g.seconds(9.8, true);
  for (const slot of [0, 1]) {
    const kid = await g.player(slot);
    expect(kid.launched).toBe(true);
    expect(kid.y).toBeGreaterThan(14);
  }
  await g.tap('Space');
  await g.seconds(2.4);
  expect((await g.player(0)).launched).toBe(false);
  expect((await g.player(1)).launched).toBe(true);
  await g.teleport(0, 25, 1, -6.1);
  await g.seconds(6.6);
  const train = await g.player(0);
  expect(train.launched).toBe(true);
  expect(train.z).toBeLessThan(-17);
  expect(train.y).toBeGreaterThan(4);
  expect((await g.player(1)).launched).toBe(false);
  await g.teleport(1, 21, 1, 31.2);
  await g.seconds(0.5, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lachspiegels').children[1].visible)).toBe(true);
  await g.seconds(10);
  expect((await g.player(0)).launched).toBe(false);
  await g.teleport(0, -27, 4, 17);
  await g.seconds(0.8);
  await g.tap('KeyR');
  await g.seconds(0.31, true);
  const high = await page.evaluate(() =>
    (window as any).__silly.scene.getObjectByName('Spokenkoor').children.some((m: any) => m.position.y > 6)
  );
  expect(high).toBe(true);
  g.expectNoErrors();
});
