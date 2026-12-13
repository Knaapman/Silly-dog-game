import { expect, test } from '@playwright/test';
import { Game } from './game';
import { ZONES } from '../src/game/layout';

test('team trail: pause, guide both children, take turns, celebrate once', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  await page.keyboard.press('v');
  await page.locator('[data-place=park]').click();
  await page.locator('[data-park=trail]').click();
  await expect(page.getByTestId('park-map')).toBeVisible();
  const clock = () => page.evaluate(() => (window as any).__silly.clock.gameClock.time);
  const before = await clock();
  await game.seconds(0.5);
  expect(await clock()).toBe(before);
  await page.keyboard.press('Enter');
  await game.seconds(0.2);
  expect(await game.state<number>('g => g.players.length')).toBe(1);
  await game.join('kb2');
  const current = () =>
    page.evaluate(() => {
      const g = (window as any).__silly.guide.useGuide.getState().trail;
      return g?.stops[g.index].zone ?? null;
    });
  const arrows = () => page.evaluate(() => (window as any).__silly.guide.guideDebug.arrows.filter((a: any) => a.visible).length);
  expect(await arrows()).toBe(2);
  for (const [i, zone] of (['carnival', 'forest', 'farm'] as const).entries()) {
    expect(await current()).toBe(zone);
    const [x, z] = ZONES[zone];
    await game.teleport(i % 2, x, 2, z);
    await game.seconds(0.2);
  }
  expect(await current()).toBeNull();
  expect(await arrows()).toBe(0);
  expect(await game.state<number>('g => g.partyCount')).toBe(1);
  await expect(page.getByTestId('trail-badge')).toBeHidden();
  game.expectNoErrors();
});

test('a controller can switch from the album to the map and back to free play', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await game.start();
  await page.evaluate(() => (window as any).__addPad(0));
  await game.pad(0, 16);
  await game.pad(0, 2);
  await game.pad(0, 14); // wrap left to the park
  await game.pad(0, 0);
  await game.pad(0, 14); // wrap left to the trails
  await game.pad(0, 0);
  const map = page.getByTestId('park-map');
  await expect(map).toBeVisible();
  await game.pad(0, 15);
  await expect(map.locator('[data-focus=true]')).toHaveAttribute('data-zone', 'winter');
  await game.pad(0, 0);
  await expect(page.getByTestId('trail-badge')).toBeVisible();
  expect(await game.state<number>('g => g.players.length')).toBe(1);
  await page.getByTestId('map-button').click();
  await page.keyboard.press('Escape');
  await expect(map).toBeHidden();
  await page.getByTestId('trail-badge').click();
  await expect(page.getByTestId('trail-badge')).toBeHidden();
  game.expectNoErrors();
});

test('opening a map with a thumb on the joystick releases the stick', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start('touch');
  await page.evaluate(() => (window as any).__silly.useGame.getState().setTouchUi(true));
  await page.mouse.move(110, 340);
  await page.mouse.down();
  await page.mouse.move(180, 340, { steps: 4 });
  await game.seconds(0.25);
  const stick = () => page.evaluate(() => (window as any).__silly.input.getInput('touch').x);
  expect(await stick()).toBeGreaterThan(0.8);
  await page.keyboard.press('v');
  await page.locator('[data-place=park]').click();
  await page.locator('[data-park=trail]').click();
  await expect(page.getByTestId('park-map')).toBeVisible();
  await page.mouse.up();
  await page.locator('[data-zone=beach]').click();
  await game.seconds(0.25);
  expect(await stick()).toBe(0);
  game.expectNoErrors();
});

test('counter shortcuts guide repeat rounds and skip cats already caught', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useStickers.getState().earn('allcats');
    s.chase.useChase.setState({ tagged: [true, true, true, false] });
  });
  await page.getByTestId('cat-slots').click();
  await page.evaluate(() => (window as any).__silly.useStickers.getState().earn('goal'));
  await game.seconds(0.1);
  const offset = await page.evaluate(() => {
    const s = (window as any).__silly;
    const beam = s.guide.guideDebug.beams[0];
    const cat = s.chase.parkCats[3].position;
    return Math.hypot(cat.x - beam.x, cat.z - beam.z);
  });
  expect(offset).toBeLessThan(0.5);
  await page.getByTestId('treasure-slots').click();
  await expect(page.getByTestId('guide-badge').locator('[data-sticker=hunt]')).toBeVisible();
  await page.getByTestId('treasure-slots').click();
  await expect(page.getByTestId('guide-badge')).toBeHidden();
  game.expectNoErrors();
});
