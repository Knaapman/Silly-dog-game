import { test, expect } from '@playwright/test';
import { Game } from './game';
test('walk to the cart, load apples and deliver them to the family dinosaur', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const a = (window as any).__silly;
    a.useSettings.getState().set({ quality: 'low', buddy: false });
    a.useBook.setState({ found: ['dino'] });
  });
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await page.locator('[title="Sound off"]').click();
  const state = () =>
    page.evaluate(() => {
      const a = (window as any).__silly,
        c = a.runtime.debugInfo.cart,
        p = a.runtime.players.get(0);
      return {
        x: p.position.x,
        z: p.position.z,
        riders: c.riders.length,
        load: a.runtime.debugInfo.playItems.filter((i: any) => i.car).length,
        fed: a.scene.getObjectByName('Babydino')?.userData.fed
      };
    });
  const p = await state();
  await g.hold('KeyD', (6 - p.x) / 8.5);
  await g.hold('KeyW', (p.z + 2.25) / 8.5);
  await g.seconds(0.5);
  expect((await state()).riders, JSON.stringify(await state())).toBe(1);
  await g.hold('KeyW', 0.32);
  await g.seconds(0.4);
  for (let i = 0; i < 3; i++) {
    await g.tap('KeyQ');
    await g.seconds(0.25);
  }
  const q = await state();
  expect(q.load, JSON.stringify(q)).toBe(3);
  await g.hold('KeyS', 0.41);
  await g.seconds(0.32);
  await g.hold('KeyA', 1.57);
  await g.seconds(0.32);
  await g.hold('KeyW', 0.49);
  await g.seconds(1.7);
  for (let i = 0; i < 3; i++) {
    await g.tap('KeyQ');
    await g.seconds(0.5);
  }
  const result = await state();
  expect(result.fed, JSON.stringify(result)).toBe(3);
  expect(result.load).toBe(0);
  g.expectNoErrors();
});
