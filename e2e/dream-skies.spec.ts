import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Dromenland: walk the rainbow, light the constellation together and hop off a flying hare', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(0.55);
  await game.join('kb2');
  await page.evaluate(() => (window as any).__silly.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] }));
  await page.keyboard.press('v');
  await page.locator('[data-place=moon]').click();
  await game.seconds(1.2);

  await game.teleport(0, -34, 1, -5);
  await game.seconds(0.5);
  await game.hold('KeyW', 3.65);
  await game.seconds(0.35);
  const courtyard = await game.player(0);
  expect(courtyard.z).toBeLessThan(-27);
  expect(courtyard.y).toBeGreaterThan(6);

  await game.teleport(0, 27, 10, 44);
  await game.seconds(0.65);
  expect((await game.player(0)).y).toBeGreaterThan(9);
  for (const [x, z, u, v] of [
    [12, -24, 48, -39],
    [20, -28, 37, -43],
    [27, -27, 44, -27],
    [34, -32, 45, -20]
  ]) {
    await game.teleport(0, x, 1, z);
    await game.teleport(1, u, 1, v);
    await game.seconds(0.4);
  }
  await game.seconds(0.9);
  const constellation = await page.evaluate(() => {
    const lines = (window as any).__silly.scene.getObjectByName('Sterrenlijnen');
    return { height: lines.position.y, count: lines.children.filter((line: any) => line.visible).length };
  });
  expect(constellation.count).toBe(7);
  expect(constellation.height).toBeGreaterThan(2);

  await game.teleport(0, -31, 1, 20);
  await game.teleport(1, -29, 1, 20);
  await game.seconds(4.5, true);
  for (const i of [0, 1]) {
    const p = await game.player(i);
    expect(p.launched).toBe(true);
    expect(p.y).toBeGreaterThan(7);
    expect(p.x).toBeLessThan(-38);
  }
  await game.tap('Space');
  await game.seconds(0.5);
  expect((await game.player(0)).launched).toBe(false);
  expect((await game.player(1)).launched).toBe(true);
  game.expectNoErrors();
});
