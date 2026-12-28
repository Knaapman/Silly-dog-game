import { test, expect } from '@playwright/test';
import { Game } from './game';

test('a friend calls for a pail, then keeps a shared carrot growing', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(0.55);
  await game.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=beach]').click();
  await game.seconds(1);
  await game.teleport(0, 11.68, 1, 3.94);
  await game.teleport(1, 12, 1, -4.5);
  await game.seconds(0.8, true);
  const owners = () =>
    page.evaluate(() => {
      const albums = (window as any).__silly.useBook.getState().personal;
      return [0, 1].map((i) => albums[i].includes('castle'));
    });
  const catchHint = page.locator('[data-player-cue="1"][data-action="catchPail"]');
  await expect(catchHint).toBeVisible();
  expect(await owners()).toEqual([false, false]);
  await game.tap('Slash');
  await game.seconds(1.05, true);
  expect(await owners()).toEqual([true, true]);
  await expect(catchHint).toHaveCount(0);
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=farm]').click();
  await game.seconds(1);
  const golden = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Carrot 0').geometry.name === 'Golden carrot');
  await game.teleport(0, 7, 1, -10);
  await game.seconds(0.6);
  expect(await golden()).toBe(false);
  await game.teleport(0, 2, 1, -10);
  await game.teleport(1, 7, 1, -10);
  await game.seconds(0.6);
  expect(await golden()).toBe(true);
  await game.teleport(1, 1, 1, -5);
  await game.seconds(16);
  expect(await golden()).toBe(true);
  game.expectNoErrors();
});
