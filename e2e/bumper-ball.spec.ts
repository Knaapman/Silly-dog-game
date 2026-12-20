import { test, expect } from '@playwright/test';
import { Game } from './game';
test('walk onto the court, drive a bumper car and score through the far posts', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-8)");
  await g.seconds(1);
  const p = await g.player();
  await g.hold('KeyA', (p.x + 6.26) / 8.5);
  await g.hold('KeyW', (p.z + 21.48) / 8.5);
  await g.seconds(0.25);
  const car = await g.player();
  expect(car.launched, JSON.stringify(car)).toBe(true);
  await g.hold('KeyA', 0.18);
  await g.hold('KeyW', 1.8);
  const ball = await page.evaluate(() => {
    const b = (window as any).__silly.scene.getObjectByName('Botsbal');
    return { x: b.position.x, z: b.position.z, goals: b.userData.goals };
  });
  expect(ball.goals, JSON.stringify(ball)).toBeGreaterThan(0);
  g.expectNoErrors();
});
