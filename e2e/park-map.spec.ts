import { expect, test } from '@playwright/test';
import { Game } from './game';

test('a picture on both maps leads back to the pump using just a controller, then disappears', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open(5, { on: ['parkEvents'], invite: 'balloons' });
  await page.evaluate(() => {
    (window as any).__addPad(0);
    (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await game.state("g=>g.start('pad0',false,-8)");
  await game.seconds(1.2);
  const atlas = page.getByTestId('atlas');
  const resume = page.locator('[data-resume=balloons]');
  const pump = () => page.evaluate(() => {
    const api = (window as any).__silly;
    const e = api.runtime.debugInfo.parkEvents.balloons;
    return { area: api.useJourney.getState().island, step: e.step, phase: e.phase, trail: e.trailFor };
  });
  await game.pad(0, 11);
  await expect(atlas).toBeVisible();
  await expect(resume).toHaveCount(0);
  await game.pad(0, 1);
  await game.teleport(0, 6, 1, 8);
  await game.seconds(0.65);
  await game.pad(0, 0);
  await game.seconds(1.2);
  expect(await pump()).toMatchObject({ step: 1, phase: 'active' });
  await game.pad(0, 11);
  await game.pad(0, 0);
  await game.seconds(1);
  expect((await pump()).area).toBe(-1);
  await game.pad(0, 11);
  await expect(resume).toBeVisible();
  await expect(resume).toHaveAccessibleName(/Ballonnenfeest.*Kermis/);
  await game.pad(0, 15);
  await game.pad(0, 12);
  await game.pad(0, 0);
  await expect(page.locator('[data-unfinished=balloons]')).toHaveCount(1);
  await game.screenshot('test-results/round-walk.png');
  await game.pad(0, 1);
  await game.pad(0, 13);
  await game.pad(0, 13);
  await game.pad(0, 13);
  await expect(resume).toHaveAttribute('data-focus', 'true');
  await game.screenshot('test-results/round-map.png');
  await game.pad(0, 0);
  await game.seconds(1);
  expect(await pump()).toMatchObject({ area: -8, step: 1, trail: 0 });
  await game.screenshot('test-results/round-return.png');
  // Follow the lit trail on foot, from the normal Kermis arrival point.
  await page.evaluate(() => (window as any).__pads[0].axes.splice(0, 2, 0.77, 0.64));
  await game.seconds(0.82);
  await page.evaluate(() => (window as any).__pads[0].axes.splice(0, 2, 0, 0));
  await game.seconds(0.45);
  expect((await pump()).trail, JSON.stringify(await game.player())).toBeNull();
  for (let i = 0; i < 3; i++) {
    await game.pad(0, 0);
    await game.seconds(1.12);
  }
  expect((await pump()).phase, JSON.stringify(await game.player())).toBe('celebrating');
  await game.pad(0, 11);
  await expect(atlas).toBeVisible();
  await expect(resume).toHaveCount(0);
  game.expectNoErrors();
});

test('on a phone a local return leaves a sibling in their own district, with no second start', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const game = new Game(page);
  await game.open(5, { on: ['parkEvents'], invite: 'dino' });
  await game.state("g=>g.start('kb1',false,-4)");
  await game.seconds(1);
  await game.join('kb2');
  await game.teleport(0, 2, 1, 10);
  await game.teleport(1, 116, 1, 116);
  await game.seconds(0.75);
  await game.tap('KeyR');
  await game.seconds(0.5);
  const before = await game.player(1);
  await page.keyboard.press('v');
  await expect(page.locator('[data-resume=dino]')).toBeInViewport();
  await game.screenshot('test-results/round-phone.png');
  await page.locator('[data-resume=dino]').click();
  await game.seconds(0.6);
  const after = await game.player(1);
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(1);
  expect(await page.evaluate(() => (window as any).__silly.playStats.activityRows()
    .filter((r: any) => r.key.startsWith('Verrassing · ')).map((r: any) => r.counts))).toEqual([{ start: 1 }]);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ surprises: false }));
  await game.seconds(0.2);
  await page.keyboard.press('v');
  await expect(page.getByTestId('atlas')).toBeVisible();
  await expect(page.locator('[data-resume]')).toHaveCount(0);
  game.expectNoErrors();
});
