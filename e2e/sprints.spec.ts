import { test, expect } from '@playwright/test';
import { Game } from './game';

async function start(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}
const run = (g: Game, slot = 0) =>
  g.page.evaluate((slot) => {
    const c = (window as any).__silly.scene.getObjectByName('Vulkaansprong');
    return { ...c.getObjectByName('Sprint ' + slot).userData };
  }, slot);

test('jump onto the flag, miss an egg, turn back, hatch twins and cross the flag from the other side', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await page.keyboard.down('KeyD');
  await g.seconds(0.5);
  await g.tap('Space');
  await g.seconds(0.52);
  await page.keyboard.up('KeyD');
  await g.seconds(0.65);
  expect((await run(g)).next).toBe(1);
  await g.hold('KeyD', 0.93);
  await g.hold('KeyW', 0.94);
  await g.seconds(0.3);
  expect((await run(g)).next).toBe(1);
  await g.hold('KeyA', 0.4);
  await g.seconds(0.36);
  expect(await run(g)).toMatchObject({ next: 2, bonus: 2 });
  expect((await g.props('dino')).length).toBeGreaterThanOrEqual(2);
  await g.hold('KeyS', 0.93);
  await g.hold('KeyA', 0.56);
  await g.seconds(0.25);
  expect(await run(g)).toMatchObject({ next: 1, bonus: 0 });
  const rows = await page.evaluate(() => (window as any).__silly.playStats.activityRows());
  expect(rows.find((r: { key: string }) => r.key === 'Sprint · Vulkaansprong · Tweeling').counts).toMatchObject({ start: 2, leave: 1 });
  g.expectNoErrors();
});

test('walking starts only the runner on the flag and going the wrong way warns before leaving', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.join('kb2');
  await g.hold('ArrowRight', 0.84);
  await g.seconds(0.25);
  expect((await run(g, 1)).next).toBe(1);
  expect((await run(g)).next).toBe(0);
  await g.hold('ArrowDown', 2.92);
  expect((await run(g, 1)).next).toBe(1);
  await g.seconds(3.2);
  expect(await run(g, 1)).toMatchObject({ next: 0, message: expect.stringContaining('Terug') });
  await g.hold('ArrowUp', 2.96);
  await g.seconds(0.15);
  expect((await run(g, 1)).next).toBe(1);
  expect((await run(g)).next).toBe(0);
  g.expectNoErrors();
});
