import { test, expect } from '@playwright/test';
import { Game } from './game';
test('borrow grandpa’s hat on foot and watch it return', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false, surprises: true }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  const cap = () =>
    page.evaluate(() => {
      const s = (window as any).__silly.scene;
      return s.getObjectByName('Waterpret').children[0].position.z - s.getObjectByName('Opa').position.z;
    });
  await g.teleport(0, -16, 1, -6.5);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.2);
  await g.seconds(0.2);
  await g.tap('KeyQ');
  await g.hold('KeyS', 0.23);
  await g.seconds(0.25, true);
  expect(await cap(), JSON.stringify(await g.player())).toBeGreaterThan(2);
  await g.seconds(6.2);
  expect(await cap()).toBeCloseTo(0);
  g.expectNoErrors();
});
