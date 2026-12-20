import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Dinovallei: cross two eggs while a sibling visits the souvenir at home, lead the babies away', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const api = (window as any).__silly;
    api.useSettings.getState().set({ quality: 'low', buddy: false });
    api.useBook.setState({ found: ['dino'] });
  });
  await g.state("g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await page.locator('[title="Sound off"]').click();
  await g.join('kb2');
  // Set up a second loaded district. Both players approach their own eggs on foot.
  await g.teleport(1, 128 - 12.9, 1, -2);
  await g.seconds(0.9);
  await page.keyboard.down('ArrowUp');
  await page.keyboard.down('KeyW');
  await page.keyboard.down('KeyA');
  await g.seconds(0.78);
  await page.keyboard.up('ArrowUp');
  await g.seconds(0.22);
  await page.keyboard.up('KeyA');
  await g.seconds(0.78);
  await page.keyboard.up('KeyW');
  await g.seconds(0.55);
  const babies = await g.props('dino');
  expect(
    babies.filter((b) => b.x > 100),
    JSON.stringify(babies)
  ).toHaveLength(1);
  const here = babies.filter((b) => b.x < 0);
  expect(here.length).toBeGreaterThanOrEqual(2);
  expect(here.every((b) => Math.abs(b.x + 6) < 3 && b.z < -4)).toBe(true);
  await g.hold('KeyA', 1);
  await g.seconds(0.65);
  expect((await g.props('dino')).filter((b) => b.x < -10).length).toBeGreaterThanOrEqual(2);
  g.expectNoErrors();
});

test('Dinovallei: approach the first spotted egg from behind, without crossing the flag', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await page.locator('[title="Sound off"]').click();
  await g.hold('KeyW', 1.36);
  await g.hold('KeyD', 1.15);
  await g.hold('KeyS', 0.26);
  await g.seconds(0.35);
  expect(await g.props('dino'), JSON.stringify(await g.player())).toHaveLength(1);
  const rows = await page.evaluate(() => (window as any).__silly.playStats.activityRows());
  expect(rows.some((r: { key: string }) => r.key.startsWith('Sprint ·'))).toBe(false);
  g.expectNoErrors();
});
