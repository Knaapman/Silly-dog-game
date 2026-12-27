import { expect, test } from '@playwright/test';
import { Game } from './game';

async function play(g: Game, source = 'kb1') {
  await g.open(1, { on: ['night'] });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false, split: true }));
  await g.state("g=>g.start('" + source + "',false,-1)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}

async function enter(g: Game, touch = false) {
  await g.teleport(0, -44, 1, -7.95);
  await g.seconds(.8);
  if (touch) await g.page.getByLabel('Jump').tap();
  else await g.tap('Space');
  await g.seconds(.15);
  await expect(g.page.locator('[data-studio=draw]')).toHaveCount(1);
}
const books = (g: Game) => g.page.evaluate(() => {
  const s = (window as any).__silly;
  return s.useGallery.getState().albums.map((book: any, i: number) => ({
    active: book.active, count: book.drawings.length, ink: book.drawings[0]?.pixels.filter(Boolean).length,
    draft: book.draft?.pixels.filter(Boolean).length ?? 0, friend: s.scene.getObjectByName('Tekenvriend ' + i)?.userData
  }));
});
test('a new drawing comes to life, rides with its artist and waits in the gallery', async ({ page }) => {
  const g = new Game(page);
  await play(g);
  await enter(g);
  await g.tap('KeyR');
  await expect(page.locator('[data-tool=magic]')).toHaveAttribute('data-cursor', 'true');
  await g.tap('Space');
  await g.tap('Space');
  await g.hold('KeyA', .37);
  await g.tap('Space');
  await g.tap('KeyQ');
  await g.tap('KeyR');
  await expect(page.locator('[data-tool=life]')).toHaveAttribute('data-cursor', 'true');
  await g.screenshot('test-results/magic-draw.png');
  await g.tap('Space');
  await g.seconds(.9);
  await g.seconds(.8);
  await expect(page.locator('[data-studio=draw]')).toHaveCount(0);
  expect((await books(g))[0]).toMatchObject({ active: 0, count: 1, draft: 0, friend: { riding: false } });
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ zoom: .6 }));
  await g.teleport(0, -43.4, 1, -5);
  await g.seconds(.72);
  await g.screenshot('test-results/magic-pet.png');
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-5));
  await g.seconds(1.7);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ night: 'night' }));
  await g.seconds(.3);
  expect((await books(g))[0].friend.glow).toBeGreaterThan(.9);
  await g.hold('KeyR', .72);
  expect((await books(g))[0].friend.riding).toBe(true);
  const rider = await g.player();
  await g.hold('KeyS', .85);
  expect((await g.player()).z).toBeGreaterThan(rider.z + 4);
  await g.screenshot('test-results/magic-saddle.png');
  await g.tap('Space');
  await g.seconds(1.45);
  expect((await books(g))[0].friend.riding).toBe(false);
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-1));
  await g.seconds(.75);
  await enter(g);
  await page.locator('[data-tool=gallery]').click();
  await page.getByText('Thuisblijven', { exact: true }).click();
  await g.seconds(.3);
  expect((await books(g))[0]).toMatchObject({ active: -1, count: 1 });
  expect((await books(g))[0].friend).toBeUndefined();
  await enter(g);
  await page.locator('[data-tool=gallery]').click();
  await page.locator('[data-picture="0"]').click();
  await page.getByText('Kom mee!', { exact: true }).click();
  await g.seconds(.9);
  expect((await books(g))[0]).toMatchObject({ active: 0, count: 1, friend: { riding: false } });
  g.expectNoErrors();
});

test('four artists use two keyboards and two pads independently, even when the first leaves', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await play(g);
  await page.evaluate(() => { (window as any).__addPad(0); (window as any).__addPad(1); });
  for (const source of ['kb2', 'pad0', 'pad1']) await g.join(source);
  for (let i = 0; i < 4; i++) await g.teleport(i, -44.67 + i % 2 * 1.17, 1, -8.51 + (i >> 1) * 1.16);
  await g.seconds(.8);
  await g.tap('Space');
  await g.tap('Enter');
  await g.pad(0, 0);
  await g.pad(1, 0);
  await g.seconds(.28);
  const panels = page.locator('[data-studio=draw]');
  await expect(panels).toHaveCount(4);
  const rectangles = await panels.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
  expect(new Set(rectangles.map(r => [r.x, r.y].join(','))).size).toBe(4);
  await g.tap('Space');
  await g.hold('KeyD', .38);
  await g.tap('Space');
  await g.tap('Slash');
  await g.tap('Enter');
  // Only the D-pad and confirm: push past the edge to reach supplies.
  await g.pad(0, 15, 1.25);
  await expect(page.locator('[data-slot="2"][data-studio=draw] [data-tool=magic]')).toHaveAttribute('data-cursor', 'true');
  await g.pad(0, 0);
  await g.pad(1, 3);
  await g.pad(1, 0);
  await g.screenshot('test-results/magic-four.png');
  await g.tap('KeyE');
  await g.seconds(.2);
  await expect(panels).toHaveCount(3);
  expect((await books(g))[0].draft).toBeGreaterThan(30);
  await g.tap('Slash');
  await g.tap('Enter');
  for (const pad of [0, 1]) {
    await g.pad(pad, 3);
    await g.pad(pad, 0);
  }
  await g.seconds(1.5);
  await g.seconds(.6);
  await expect(panels).toHaveCount(0);
  const end = await books(g);
  expect(end.map((b: any) => b.count)).toEqual([0, 1, 1, 1]);
  expect(end[0].draft).toBeGreaterThan(30);
  g.expectNoErrors();
});

test.describe('finger painting', () => {
  test.use({ hasTouch: true });
  test('a touch stroke and a stamp survive closing the easel in portrait', async ({ page }) => {
    const g = new Game(page);
    await play(g, 'touch');
    await g.state('g=>g.setTouchUi(true)');
    await page.setViewportSize({ width: 390, height: 844 });
    await enter(g, true);
    await expect(page.getByLabel('Jump')).toHaveCount(0);
    await page.locator('[data-tool=purple]').tap();
    const sheet = page.locator('canvas[aria-label=Tekenpapier]');
    await sheet.tap({ position: { x: 95, y: 120 } });
    await page.locator('[data-tool=eye]').tap();
    await sheet.tap({ position: { x: 170, y: 140 } });
    await page.locator('[data-tool=exit]').tap();
    await g.seconds(.5);
    expect((await books(g))[0].draft).toBeGreaterThan(90);
    await enter(g, true);
    await page.locator('[data-tool=life]').tap();
    await g.seconds(1);
    expect((await books(g))[0].ink).toBeGreaterThan(90);
    await enter(g, true);
    await page.locator('[data-tool=magic]').tap();
    await page.evaluate(() => {
      const s = (window as any).__silly;
      s.useBook.getState().reset();
      s.useGame.getState().resetPark();
    });
    await g.seconds(.5);
    expect((await books(g))[0]).toMatchObject({ active: -1, count: 0, draft: 0 });
    g.expectNoErrors();
  });
});
