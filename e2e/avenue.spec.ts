import { test, expect } from '@playwright/test';
import { Game } from './game';

// Start on the farm side. The original north exit was behind a solid bedroom
// wall, and walking the middle of the painted lane ran straight into the bus.
test('walk from the south approach past the station to the mountain and back without jumping', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1');
  await page.waitForFunction(
    () => typeof (window as any).__silly?.step === 'function' && !!(window as any).__silly?.scene?.getObjectByName('World De buurt')
  );
  const district = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('World De buurt').uuid);
  const initial = await district();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  expect(await district()).toBe(initial);
  await g.teleport(0, 0, 1, 39);
  await g.seconds(0.5);
  for (const [key, d] of [
    ['KeyW', -1],
    ['KeyS', 1]
  ] as const) {
    const target = d < 0 ? -65 : 38;
    await page.keyboard.down(key);
    let p = await g.player(0);
    for (let i = 0; i < 32 && (target - p.z) * d > 0; i++) {
      await g.seconds(0.48);
      p = await g.player(0);
      expect(Math.abs(p.x)).toBeLessThan(1.05);
      expect(p.y).toBeLessThan(1.4);
    }
    await page.keyboard.up(key);
    expect((p.z - target) * d, JSON.stringify(p)).toBeGreaterThanOrEqual(0);
    await g.seconds(0.5, true);
  }
  g.expectNoErrors();
});
