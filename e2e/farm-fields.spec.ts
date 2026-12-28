import { expect, test } from '@playwright/test';
import { Game } from './game';

test('farm loop: drive beyond the old fence, share the gates, pick fruit and feed a calf', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.6);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=farm]').click();
  await g.seconds(0.85);
  const showing = (name: string) => page.evaluate((name) => (window as any).__silly.scene.getObjectByName(name).visible, name);
  await g.teleport(0, 4, 1, 1);
  await g.seconds(0.75);
  await g.hold('KeyD', 2.55);
  expect((await g.player(0)).x).toBeGreaterThan(22);
  await g.teleport(1, 36, 1, -20.1);
  await g.seconds(0.65);
  expect(await showing('Farm apple 1')).toBe(true);
  await g.teleport(1, 35, 1, -11);
  await g.seconds(0.75, true);
  expect(await showing('Farm apple 1')).toBe(false);
  expect(await showing('Fed animal 0')).toBe(true);

  const calf = () =>
    page.evaluate(() => {
      const pos = (window as any).__silly.scene.getObjectByName('Fed animal 0').parent.position;
      return { x: pos.x, y: pos.y };
    });
  const first = await calf();
  await g.hold('ArrowLeft', 0.85);
  await g.seconds(0.5);
  expect((await calf()).x).toBeLessThan(first.x - 2.5);
  await g.tap('Enter');
  await g.seconds(0.21);
  expect((await calf()).y).toBeGreaterThan(0.85);

  await g.tap('Space');
  await g.seconds(1.6);
  for (const [slot, x, z] of [
    [1, -31, -8],
    [0, 12, -28],
    [1, 31, 8],
    [0, -12, 28]
  ]) {
    await g.teleport(slot, x, 1, z);
    await g.seconds(0.5);
  }
  for (let i = 0; i < 4; i++) expect(await showing('Farm gate ' + i)).toBe(true);
  await g.teleport(0, -32, 5.5, -36);
  await g.seconds(0.88, true);
  expect((await g.player(0)).y).toBeGreaterThan(4.5);
  g.expectNoErrors();
});
