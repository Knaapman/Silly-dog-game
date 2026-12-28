import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Boerderij: herd the first lamb through the gate on foot, the other lambs keep playing', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(
    () => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && typeof (window as any).__silly?.step === 'function'
  );
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-5)");
  await g.seconds(1.15);
  await g.teleport(0, 6, 1, 11);
  await g.seconds(0.45);
  const state = () =>
    page.evaluate(() => {
      const s = (window as any).__silly;
      return [0, 1, 2].map((i) => s.scene.getObjectByName('Thuis ' + i).visible);
    });
  expect(await state()).toEqual([false, false, false]);
  await g.hold('KeyS', 2.4);
  await g.seconds(0.55);
  expect(await state()).toEqual([true, false, false]);
  expect((await g.player()).z).toBeGreaterThan(28);
  g.expectNoErrors();
});
