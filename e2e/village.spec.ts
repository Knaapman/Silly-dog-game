import { expect, test } from '@playwright/test';
import { Game } from './game';

async function neighborhood(game: Game) {
  await game.open();
  await game.page.getByLabel('Play', { exact: true }).click();
  await game.seconds(1.3);
  await game.page.getByTestId('animal-picker-go-0').click();
  await game.seconds(0.45);
}
const found = (game: Game) => game.page.evaluate(() => (window as any).__silly.useBook.getState().found as string[]);
const zone = (game: Game) => game.page.evaluate(() => (window as any).__silly.useJourney.getState().island);

test('Choose a picture, help at home, get muddy, find ducklings, shake dry and open Dreamland without a quest order', async ({
  page
}) => {
  const game = new Game(page);
  await neighborhood(game);
  await page.keyboard.press('v');
  await expect(page.locator('[data-place=moon]')).toBeDisabled();
  await page.getByTestId('change-page').click();
  await page.locator('[data-find=wake]').click();
  await game.teleport(0, -16, 1, -9);
  await game.seconds(0.5);
  await game.tap('KeyR');
  await game.seconds(0.2);
  await game.teleport(0, -4, 1, -9);
  await game.seconds(4);
  expect(await found(game)).toEqual(expect.arrayContaining(['wake', 'wash', 'roof']));
  await game.teleport(0, -21, 1, 14);
  await game.seconds(0.65);
  await game.teleport(0, -12, 1, 16);
  await game.seconds(0.7);
  await game.tap('KeyR');
  await game.seconds(0.5, true);
  expect(await found(game)).toEqual(expect.arrayContaining(['mud', 'ducks', 'splash']));
  await page.keyboard.press('v');
  await page.locator('[data-place=moon]').click();
  await game.seconds(1.2);
  expect(await zone(game)).toBe(-2);
  await game.tap('Space');
  await game.seconds(1);
  expect(await found(game)).toContain('float');
  await game.teleport(0, -10, 1, 1);
  await game.seconds(0.6);
  await game.tap('KeyR');
  await game.seconds(0.65);
  expect(await found(game)).toContain('dream');
  await game.teleport(0, 0, 1, 10);
  await game.seconds(1);
  await game.tap('KeyR');
  await game.seconds(.25);
  expect(await zone(game)).toBe(-2);
  await game.hold('KeyR',.75);
  await game.seconds(1.3, true);
  expect(await zone(game)).toBe(-1);
  expect(await found(game)).toContain('dream');
  game.expectNoErrors();
});

test('Two friends ride the cart, meet up from split screen, take the bus and get home', async ({ page }) => {
  const game = new Game(page);
  await neighborhood(game);
  await game.join('kb2');
  await game.teleport(0, 6, 1, -3);
  await game.seconds(0.4);
  await game.teleport(1, 6, 1, -3);
  await game.seconds(0.45);
  expect(await found(game)).toEqual(expect.arrayContaining(['cart', 'taxi']));
  await game.tap('Enter');
  await game.tap('Space');
  await game.seconds(2);
  await game.teleport(0, 12, 1, 4);
  await game.teleport(1, -21, 1, 14);
  await game.seconds(0.85);
  await expect(page.getByTestId('rejoin-0')).toBeVisible();
  await game.tap('KeyH');
  await game.seconds(0.5);
  expect((await game.player(0)).x).toBeLessThan(-15);
  await game.teleport(1, 1.65, 1, -14.8);
  await game.seconds(0.9, true);
  await expect(page.locator('[data-player-cue="1"][data-action="bus"]')).toBeVisible();
  await game.teleport(0, 1.9, 1, -14);
  await game.seconds(0.6);
  await game.tap('KeyR');
  await game.seconds(0.2);
  await expect(page.getByTestId('atlas')).toBeVisible();
  await page.locator('[data-place=park]').click();
  await page.locator('[data-place=forest]').click();
  await game.seconds(2);
  expect(await zone(game)).toBeNull();
  expect((await game.player(0)).x).toBeCloseTo(-45, 0);
  await game.teleport(0, -45, 3.8, 12);
  await game.seconds(0.8);
  expect(await found(game)).toContain('forest');
  await page.keyboard.press('v');
  await page.getByTestId('home').click();
  await game.seconds(1.5, true);
  expect(await zone(game)).toBe(-1);
  expect(await game.state<number>('g=>g.players.length')).toBe(2);
  game.expectNoErrors();
});

test('An egg from Dinovallei hatches at home and the baby stays with the child', async ({ page }) => {
  const game = new Game(page);
  await neighborhood(game);
  await page.keyboard.press('v');
  await page.locator('[data-place=dino]').click();
  await game.seconds(1.3);
  expect(await zone(game)).toBe(-4);
  await game.teleport(0, -6, 1, -5);
  await game.seconds(0.8);
  expect(await found(game)).toContain('dino');
  await page.keyboard.press('v');
  await page.locator('[data-place=home]').click();
  await game.seconds(1);
  const babies = () =>
    page.evaluate(() => Array.from((window as any).__silly.runtime.props.values()).filter((item: any) => item.kind === 'dino').length);
  expect(await babies()).toBe(0);
  await game.teleport(0, -12.9, 1, -8);
  await game.seconds(2, true);
  expect(await babies()).toBe(1);
  await game.seconds(2);
  expect(await babies()).toBe(1);
  game.expectNoErrors();
});
