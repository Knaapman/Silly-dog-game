import { expect, test } from '@playwright/test';
import { Game } from './game';

async function start(game: Game) {
  await game.open();
  await game.page.getByLabel('Play', { exact: true }).click();
  await game.seconds(1.3);
  await game.page.getByTestId('animal-picker-go-0').click();
  await game.seconds(0.55);
}
async function call(game: Game, x: number, z: number, n = 1) {
  await game.teleport(0, x, 1, z);
  await game.seconds(0.55);
  for (let i = 0; i < n; i++) {
    await game.tap('KeyR');
    await game.seconds(0.68);
  }
}
const photos = (g: Game, slot = 0) => g.page.evaluate((i) => (window as any).__silly.useBook.getState().personal[i] as string[], slot);
test('Adopt a pet, furnish the house and build a treehouse together', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  // The heart offers all three companions even with an empty photo album.
  for (const kind of [1,2,3,0,1]) {
    await call(g, -10, -12);
    expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.home.pets[0])).toBe(kind);
  }
  await call(g, -11.9, -10);
  await g.join('kb2');
  await g.teleport(1, -23, 1, -10);
  await call(g, -24, -10.4, 3);
  expect(await photos(g)).toEqual(expect.arrayContaining(['adopt', 'treehouse']));
  expect(await photos(g, 1)).toContain('treehouse');
  expect(await photos(g, 1)).not.toContain('adopt');
  const saved = await page.evaluate(() => (window as any).__silly.runtime.debugInfo.home);
  expect(saved).toEqual({ pieces: [1, 0], pets: [1, 0, 0, 0], stage: 3 });
  await g.tap('KeyR');
  await g.seconds(1.65, true);
  expect((await g.player()).y).toBeGreaterThan(2.6);
  g.expectNoErrors();
});
test('A group photo, dancing, a bouncing egg and a bear', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.join('kb2');
  await g.teleport(1, -12, 1, 0.6);
  await call(g, -13.6, 0.7);
  await g.seconds(1.4, true);
  expect(await photos(g, 1)).toContain('portrait');
  await call(g, -21, 19);
  await call(g, 15.25, 4.7);
  await g.teleport(0, 12, 1, 1);
  await g.seconds(1.9, true);
  expect(await photos(g)).not.toContain('egg');
  await g.tap('KeyR');
  await g.seconds(0.36);
  expect(await photos(g)).toEqual(expect.arrayContaining(['portrait', 'bear', 'egg', 'disco']));
  g.expectNoErrors();
});
test('A driver and a helper share the hose and both earn the same discoveries', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.join('kb2');
  await g.teleport(0, 16, 1, 9);
  await g.teleport(1, 16.9, 1, 9);
  await g.seconds(1.8, true);
  const watered = () => page.evaluate(() => (window as any).__silly.runtime.debugInfo.fireTruck.watered);
  expect(await watered()).toEqual(0);
  await g.tap('Slash');
  await g.seconds(0.84);
  expect(await watered()).toEqual(1);
  for (const slot of [0, 1]) expect(await photos(g, slot)).toEqual(expect.arrayContaining(['firetruck', 'water']));
  await g.tap('KeyE');
  await g.seconds(0.18);
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.fireTruck.riders[0].slot)).toBe(1);
  await g.hold('ArrowLeft', 1);
  expect(await watered()).toEqual(1);
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.fireTruck.x)).toBeLessThan(14);
  g.expectNoErrors();
});
test('A sheep lands after a short hop, holding the button keeps it floating', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.state('g=>g.setSpecies(0,"sheep")');
  await g.seconds(1);
  await g.tap('KeyR');
  await g.seconds(1.65);
  expect((await g.player()).y).toBeLessThan(1.25);
  await g.hold('KeyR', 1.45);
  expect((await g.player()).y).toBeGreaterThan(2);
  await g.seconds(2, true);
  expect((await g.player()).y).toBeLessThan(1.25);
  g.expectNoErrors();
});

test('Drive Grandpa from his house to the trampoline and back to his chair', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, 6, 1, -3);
  await g.seconds(0.65);
  await g.hold('KeyS', 0.26);
  await g.seconds(0.7);
  await g.hold('KeyA', 1.31);
  await g.seconds(0.7);
  await g.tap('KeyR');
  await g.seconds(1.05);
  const position = () =>
    page.evaluate(() => {
      const s = (window as any).__silly,
        c = s.runtime.debugInfo.cart;
      return { x: c.x, z: c.z, aboard: c.grandpaAboard, opa: s.scene.getObjectByName('Opa').position.toArray() };
    });
  const outside = await position();
  expect(outside, JSON.stringify(outside)).toMatchObject({ aboard: true });
  await g.hold('KeyD', 1.86);
  await g.seconds(0.9, true);
  const jump = await position();
  expect(jump.opa[1], JSON.stringify(jump)).toBeGreaterThan(3);
  await g.seconds(3.65);
  expect(await page.evaluate(() => (window as any).__silly.usePhotos.getState().photos.filter((p: any) => p.stunt).length)).toBe(1);
  expect((await position()).opa[0]).toBe(-16);

  // The actual trolley only moves on a new visit. The extra passenger
  // leaves both seats free, and a child at the chair can still wake him.
  for (const place of ['yard', 'home']) {
    await page.keyboard.press('v');
    await page.locator('[data-place=' + place + ']').click();
    await g.seconds(1.1);
  }
  const reunion = await position();
  expect(reunion.x).toBeCloseTo(8.6);
  expect(reunion.z).toBeCloseTo(-2.35);
  expect(Math.hypot(reunion.opa[0] - reunion.x, reunion.opa[2] - reunion.z)).toBeLessThan(1.3);
  await g.teleport(0, reunion.x, 1, reunion.z);
  await g.seconds(0.65);
  expect((await position()).aboard).toBe(true);
  await g.join('kb2');
  await g.teleport(1, -16, 1, -9);
  await g.seconds(0.6);
  expect((await position()).opa[0]).toBe(-16);
  expect(await photos(g, 1)).toContain('wake');

  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useBook.getState().reset();
    s.useGame.getState().resetPark();
  });
  await g.seconds(1.1);
  expect(await position()).toMatchObject({ x: 6, z: -3, aboard: false });
  expect((await position()).opa[0]).toBe(-16);
  g.expectNoErrors();
});

test('Standing by Grandpa, bouncing and boarding the truck need extra actions for extra discoveries', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, -16, 1, -9);
  await g.seconds(2.6);
  expect(await photos(g)).not.toContain('cuddle');
  await g.tap('KeyR');
  await g.seconds(0.3);
  expect(await photos(g)).toContain('cuddle');
  await g.teleport(0, 12, 1, 1);
  await g.seconds(2.6);
  expect(await photos(g)).not.toContain('egg');
  await g.teleport(0, 16, 1, 9);
  await g.seconds(2.6);
  const count = () => page.evaluate(() => (window as any).__silly.runtime.debugInfo.fireTruck.watered);
  expect(await count()).toBe(0);
  await g.tap('KeyR');
  await g.seconds(0.92);
  expect(await count()).toBe(1);
  await g.tap('KeyR');
  await g.seconds(0.92);
  expect(await count()).toBe(2);
  await g.hold('KeyA', 1.18);
  await g.tap('KeyR');
  await g.seconds(1, true);
  expect(await count()).toBe(3);
  g.expectNoErrors();
});
test('A third player points out a distant flower from the ground', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.join('kb2');
  await g.join('touch');
  await g.teleport(0, 16, 1, 9);
  await g.teleport(1, 16.9, 1, 9);
  await g.teleport(2, 5, 1, 5);
  await g.seconds(0.88);
  await g.tap('Slash');
  await g.seconds(1, true);
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.fireTruck.blooms[2].open)).toBe(true);
  for (const slot of [0, 1, 2]) expect(await photos(g, slot)).toContain('water');
  g.expectNoErrors();
});
