import { expect, test } from '@playwright/test';
import { Game } from './game';

async function open(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}

async function enter(g: Game, slot = 0) {
  await g.teleport(slot, -31.9, 1, slot ? -7.2 : -8.45);
  await g.seconds(.62);
  await g.tap(slot ? 'Enter' : 'Space');
  await g.seconds(.58);
}

const status = (g: Game) => g.page.evaluate(() => {
  const w = (window as any).__silly, s = w.useCinema.getState();
  return {
    watching: w.useStudio.getState().watching, split: w.views.views.split,
    recent: s.recent.map((f: any) => f.kind), clips: s.program.length,
    current: s.current?.kind, cast: s.current?.cast.map((a: any) => a.slot),
    favorites: s.favorites.map((f: any[]) => f.length), paused: s.paused, ended: s.ended
  };
});

test('an actual tumble survives a trip home, plays on screen, pauses and can be saved using only stick and confirm', async ({ page }) => {
  const g = new Game(page);
  await open(g);
  await g.seconds(1.3);
  await g.tap('KeyF');
  await g.seconds(2.4);
  expect((await status(g)).recent).toContain('tumble');
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await page.locator('[data-quest=club]').click();
  await g.seconds(1);
  await enter(g);
  expect(await status(g)).toMatchObject({ watching: [0], current: 'tumble', cast: [0] });
  await g.seconds(3.14);
  await g.screenshot('test-results/magic-cinema.png');
  await g.tap('Space');
  expect((await status(g)).paused).toBe(true);
  await g.seconds(4);
  expect((await status(g)).ended).toBe(false);
  await g.tap('KeyD');
  await g.tap('Space');
  expect((await status(g)).favorites).toEqual([1]);
  await g.tap('KeyA');
  await g.tap('Space');
  await g.seconds(4);
  expect((await status(g)).ended).toBe(true);
  await g.tap('KeyA');
  await g.tap('Space');
  expect((await status(g)).watching).toEqual([]);
  await enter(g);
  expect((await status(g)).favorites).toEqual([1]);
  expect((await status(g)).recent).toEqual(['tumble']);
  const heart = page.getByRole('button', { name: 'Favoriet weghalen' });
  await expect(heart).toBeVisible();
  await heart.click();
  await heart.click();
  expect((await status(g)).favorites).toEqual([]);
  g.expectNoErrors();
});

test('friends share one projection, pass the controls on exit, and keep playing in the other half', async ({ page }) => {
  const g = new Game(page);
  await open(g);
  await g.join('kb2');
  await g.tap('KeyF');
  await g.seconds(2.5);
  await enter(g);
  expect(await status(g)).toMatchObject({ watching: [0], split: true, cast: [0, 1] });
  const before = await g.player(1);
  await g.hold('ArrowRight', 0.52);
  expect((await g.player(1)).x).toBeGreaterThan(before.x);
  await enter(g, 1);
  expect(await status(g)).toMatchObject({ watching: [0, 1], split: false });
  await expect(page.locator('[data-studio=film]')).toHaveCount(1);
  await g.seconds(1.6);
  await g.screenshot('test-results/cinema-friends.png');
  await g.tap('KeyE');
  expect(await status(g)).toMatchObject({ watching: [1], split: true });
  await g.tap('Enter');
  expect((await status(g)).paused).toBe(true);
  await g.tap('ShiftRight');
  expect((await status(g)).watching).toEqual([]);
  g.expectNoErrors();
});

test('three distinct jokes make a single favorite that outlives the session', async ({ page }) => {
  const g = new Game(page);
  await open(g);
  await g.tap('KeyF');
  await g.seconds(3.2);
  await g.teleport(0, 16, 1, 6);
  await g.seconds(.5);
  await g.tap('KeyQ');
  await g.tap('Space');
  await g.seconds(2.4);
  await g.tap('KeyQ');
  await g.teleport(0, -10, 1, 11);
  await g.seconds(.5);
  await g.tap('KeyQ');
  await g.teleport(0, -12, 1, 16);
  await g.seconds(.5);
  await g.tap('Space');
  await g.seconds(2.4);
  // Pour on dry land. In the pond it immediately refills.
  await g.teleport(0, -10, 1, 10);
  await g.seconds(.5);
  await g.tap('KeyQ');
  await g.tap('KeyQ');
  expect((await status(g)).recent).toEqual(expect.arrayContaining(['tumble', 'circus', 'fish']));
  await enter(g);
  expect((await status(g)).clips).toBe(3);
  await page.getByRole('button', { name: 'Favoriet bewaren' }).click({ timeout: 5000 });
  expect((await status(g)).favorites).toEqual([3]);
  const jokes = [(await status(g)).current];
  for (let i = 0; i < 2; i++) {
    await g.seconds(6.68, true);
    jokes.push((await status(g)).current);
  }
  expect(new Set(jokes).size).toBe(3);
  await g.seconds(6.6);
  expect((await status(g)).ended).toBeTruthy();
  await g.tap('KeyE');
  await g.state('g=>g.backToTitle()');
  await g.seconds(.2);
  expect(await status(g)).toMatchObject({ recent: [], clips: 0, favorites: [3] });
  g.expectNoErrors();
});
