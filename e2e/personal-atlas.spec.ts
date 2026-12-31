import { expect, test } from '@playwright/test';
import { Game } from './game';

async function split(game: Game, pads: boolean) {
  const { page } = game;
  if (pads) await game.withPads();
  await game.open(1, { fresh: true });
  await page.evaluate(pads => {
    const w = window as any;
    w.__silly.useSettings.getState().set({ quality: 'low', buddy: false, split: true });
    if (pads) {
      w.__addPad(0);
      w.__addPad(1);
    }
    w.__silly.useGame.getState().start(pads ? 'pad0' : 'kb1', false, -1);
  }, pads);
  await game.seconds(.9);
  await game.join(pads ? 'pad1' : 'kb2');
  // While both kids still share a camera the atlas pauses everybody.
  if (pads) await game.pad(0, 6);
  else await page.keyboard.press('v');
  expect(await game.state('g => g.mapSlot')).toBeNull();
  await page.locator('[data-place=farm]').click();
  await game.seconds(1.3);
  expect((await game.player(0)).z).toBeGreaterThan(100);
}

test('one child can browse by controller while the other plays in the other half', async ({ page }) => {
  const game = new Game(page);
  await split(game, true);
  await game.pad(0, 6);
  const pane = page.getByTestId('personal-map-0');
  const atlas = pane.getByTestId('atlas');
  await expect(atlas).toBeVisible();
  const bounds = await pane.boundingBox();
  expect(bounds!.width).toBeCloseTo((await page.evaluate(() => innerWidth)) / 2, 0);
  expect(await atlas.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const reader = await game.player(0);
  const other = await game.player(1);
  await page.evaluate(() => {
    const pads = (window as any).__pads;
    pads[0].axes[0] = 1;
    pads[1].axes[0] = -1;
  });
  await game.seconds(.58);
  await page.evaluate(() => {
    const pads = (window as any).__pads;
    pads[0].axes[0] = pads[1].axes[0] = 0;
  });
  await expect(atlas.locator('[data-place=yard]')).toHaveAttribute('data-focus', 'true');
  expect((await game.player(0)).x).toBeCloseTo(reader.x, 1);
  expect((await game.player(1)).x).toBeLessThan(other.x - 1);
  await game.pad(0, 2);
  await expect(pane.getByTestId('chapter-stickers')).toBeVisible();
  await game.pad(1, 0);
  expect((await game.player(1)).y).toBeGreaterThan(other.y + .2);
  await pane.getByTestId('chapter-stickers').click();
  await expect(pane.getByTestId('sticker-album')).toBeVisible();
  await game.pad(0, 1);
  await game.pad(0, 1);
  await expect(pane).toHaveCount(0);
  await game.pad(1, 6);
  await expect(page.getByTestId('personal-map-1')).toBeVisible();
  await page.evaluate(() => (window as any).__unplug(1));
  await game.seconds(2);
  await expect(page.getByTestId('atlas')).toHaveCount(0);
  game.expectNoErrors();
});

test('a personal map leaves arrow keys free and asks before a shared world change', async ({ page }) => {
  const game = new Game(page);
  await split(game, false);
  await page.keyboard.press('v');
  const pane = page.getByTestId('personal-map-0');
  await expect(pane).toBeVisible();
  const before = await game.player(1);
  await game.hold('ArrowLeft', .58);
  expect((await game.player(1)).x).toBeLessThan(before.x - 1);
  await expect(pane.locator('[data-place=home]')).toHaveAttribute('data-focus', 'true');
  await pane.locator('[data-place=islands]').click();
  await expect(pane.getByTestId('shared-trip')).toBeVisible();
  await game.tap('Enter'); // second child's jump cannot accept the group trip
  await expect(pane.getByTestId('shared-trip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(pane.getByTestId('atlas')).toBeVisible();
  await pane.locator('[data-place=islands]').click();
  await page.keyboard.press('Space');
  await pane.locator('.postcards button').first().click();
  await game.seconds(.6);
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(0);
  await expect(pane).toHaveCount(0);
  game.expectNoErrors();
});
