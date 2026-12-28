import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Dinovallei: a shared dig, music, a river crossing, the secret grotto and the leaf descent', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.6);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=dino]').click();
  await g.seconds(1);
  const visible = (id: string) => page.evaluate((name) => (window as any).__silly.scene.getObjectByName(name).visible, id);
  expect(await visible('Fossiel 0')).toBe(false);
  await g.teleport(0, -39, 1, 29);
  await g.teleport(1, -33, 1, 31);
  await g.seconds(0.55);
  await g.teleport(0, -27, 1, 29);
  await g.seconds(0.65, true);
  for (let i = 0; i < 3; i++) {
    expect(await visible('Fossiel ' + i)).toBe(true);
    expect(await visible('Graafheuvel ' + i)).toBe(false);
  }
  await g.teleport(0, 18, 1, 20);
  await g.teleport(1, -32, 3.8, -14);
  await g.seconds(0.9);
  expect(await visible('Zangbloem 0')).toBe(true);
  expect((await g.player(1)).y).toBeGreaterThan(2.4);
  await g.teleport(1, -32, 1, -26);
  await g.seconds(0.5);
  await g.hold('ArrowUp', 0.75);
  const cave = await g.player(1);
  expect(cave.z).toBeLessThan(-28.5);
  expect(cave.y).toBeLessThan(2);
  await g.teleport(0, 30, 8, -29.3);
  await g.teleport(1, 30.85, 8, -29.3);
  await g.seconds(1.7, true);
  for (const i of [0, 1]) expect((await g.player(i)).launched).toBe(true);
  await g.seconds(4);
  for (const i of [0, 1]) {
    const p = await g.player(i);
    expect(p.launched).toBe(false);
    expect(Math.hypot(p.x - 18, p.z + 8)).toBeLessThan(3);
  }
  g.expectNoErrors();
});
