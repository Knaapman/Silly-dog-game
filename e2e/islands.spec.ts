import { expect, test } from '@playwright/test';
import { Game } from './game';
import { BONUS, CX, ISLANDS } from '../src/game/islands/journey';

test('finish three islands together, try the bonus and go back to free play', async ({ page }) => {
  const game = new Game(page);
  await game.open(1, { fresh: true });
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(1.2);
  await game.join('kb2');
  await page.keyboard.press('v');
  await page.locator('[data-place=islands]').click();
  const cards = page.locator('.postcards button');
  for (const id of ISLANDS.keys()) await expect(cards.nth(id)).toBeEnabled();
  for (const id of [2, 0, 1]) {
    const level = ISLANDS[id];
    await cards.nth(id).click();
    await game.seconds(1.4);
    const goal = page.getByTestId('objective');
    await expect(goal).toContainText(level.task);
    for (const [i, [x, z]] of level.stops.entries()) {
      await game.teleport(i % 2, CX + x, 1, z);
      await game.seconds(0.35);
    }
    await expect(goal).toContainText(level.finish);
    await game.teleport(0, CX + level.pad[0], 1, level.pad[1]);
    await game.seconds(0.2);
    await expect(goal).toContainText(level.prize);
    await game.seconds(3.7);
    await expect(page.getByTestId('atlas')).toBeHidden();
    await page.keyboard.press('v');
    await page.locator('[data-place=islands]').click();
    await expect(cards.nth(id)).toBeEnabled();
    await page.locator('.extra').click();
    await game.teleport(1, CX + BONUS[0], 1, BONUS[1]);
    await game.seconds(0.5);
    await page.keyboard.down('Slash');
    await game.seconds(0.2);
    await page.keyboard.up('Slash');
    await expect(goal).toContainText('Kies een eiland');
    await page.keyboard.press('v');
    await page.locator('[data-place=islands]').click();
    await expect(cards.nth(id)).toContainText('🏆');
  }
  await page.locator('.visit-park:not(.extra)').click();
  await game.seconds(1.8, true);
  await expect(page.getByTestId('objective')).toHaveCount(0);
  await page.keyboard.press('v');
  await expect(page.getByTestId('atlas')).toBeVisible();
  expect(await game.state<number>('g => g.players.length')).toBe(2);
  game.expectNoErrors();
});

test('free play stays open from the start', async ({ page }) => {
  const game = new Game(page);
  await game.open(1, { fresh: true });
  await page.getByLabel('Play', { exact: true }).click();
  await game.seconds(1.5);
  await page.getByTestId('animal-picker-go-0').click();
  await page.keyboard.press('v');
  await expect(page.locator('[data-place=park]')).toBeEnabled();
  await expect(page.locator('[data-place=islands]')).toBeEnabled();
  await page.locator('[data-place=home]').click();
  await game.seconds(1.5);
  await expect(page.getByTestId('objective')).toHaveCount(0);
  await page.keyboard.press('v');
  await expect(page.getByTestId('atlas')).toBeVisible();
  game.expectNoErrors();
});
