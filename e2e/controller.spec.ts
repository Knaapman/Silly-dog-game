import { expect, test } from '@playwright/test';
import { Game } from './game';

const players = (game: Game) =>
  game.page.evaluate(() => (window as any).__silly.useGame.getState().players.map((p: any) => ({ slot: p.slot, source: p.source, asleep: !!p.asleep, species: p.species })));

test('a controller starts the game, joins, naps when unplugged and wakes when back', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await page.evaluate(() => (window as any).__addPad(0, 'standard', 'Xbox Pad A'));
  await game.pad(0, 0, 0.1); // any button on the title screen starts
  await game.seconds(1.5);
  expect(await players(game)).toMatchObject([{ source: 'pad0' }]);

  // hold Start: the grown-ups menu; B closes it
  await game.pad(0, 9, 1.2);
  expect(await page.evaluate(() => (window as any).__silly.useGame.getState().menuOpen)).toBe(true);
  await game.pad(0, 1, 0.1);
  await game.seconds(0.2);
  expect(await page.evaluate(() => (window as any).__silly.useGame.getState().menuOpen)).toBe(false);

  // unplug: napping, not gone; the same pad in another port wakes the same animal
  await page.evaluate(() => (window as any).__unplug(0));
  await game.seconds(2);
  expect(await players(game)).toMatchObject([{ slot: 0, asleep: true }]);
  await page.evaluate(() => (window as any).__addPad(2, 'standard', 'Xbox Pad A'));
  await game.pad(2, 0, 0.1);
  await game.seconds(0.5);
  expect(await players(game)).toMatchObject([{ slot: 0, source: 'pad2', asleep: false }]);
  game.expectNoErrors();
});

test('HORI Pad Mini (Switch layout, not recognised by the browser): A on the right jumps', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await page.evaluate(() => (window as any).__addPad(0, '', 'HORIPAD S (Vendor: 0f0d Product: 00c1)'));
  await game.pad(0, 2, 0.1); // A (right) starts the game
  await game.seconds(2);
  // joining with a button: first choose an animal. The stick looks through them, A picks.
  expect(await game.state<boolean>('(g) => !!g.players[0].picking')).toBe(true);
  await expect(page.getByTestId('animal-picker-0')).toBeVisible();
  const stick = (x: number) => page.evaluate((x) => ((window as any).__pads[0].axes[0] = x), x);
  await stick(1);
  await game.seconds(0.1);
  await stick(0);
  await game.seconds(0.1);
  expect(await game.state<string>('(g) => g.players[0].species')).toBe('goat');
  await game.pad(0, 2, 0.1);
  expect(await game.state<boolean>('(g) => !!g.players[0].picking')).toBe(false);
  await game.seconds(2);
  const y0 = (await game.player()).y;
  await game.pad(0, 2, 0.1); // A again: jump
  expect(await game.maxY(0, 0.6)).toBeGreaterThan(y0 + 1);

  // B (bottom) is the headbutt, not a jump
  await game.seconds(1);
  const y1 = (await game.player()).y;
  await game.pad(0, 1, 0.1);
  expect(await game.maxY(0, 0.5)).toBeLessThan(y1 + 0.3);
  game.expectNoErrors();
});

test('mouse start, two pads and a shared atlas controlled by the opener', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await game.seconds(0.3);
  await page.evaluate(() => {
    (window as any).__addPad(0, '', 'HORIPAD S');
    (window as any).__addPad(1);
  });
  const hat = async (direction: number) => {
    await page.evaluate(value => ((window as any).__pads[0].axes[9] = value), direction);
    await game.seconds(0.1);
    await page.evaluate(() => ((window as any).__pads[0].axes[9] = 1.2857));
    await game.seconds(0.1);
  };
  await hat(-0.428);
  await game.pad(1, 0);
  expect(await players(game)).toMatchObject([{ source: 'pad0' }, { source: 'pad1' }]);
  await expect(page.locator('.picker-preview')).toHaveCount(2);
  await game.seconds(0.65);
  await game.pad(0, 2);
  await game.pad(1, 0);
  await game.seconds(0.3);
  await game.pad(0, 6);
  const atlas = page.getByTestId('atlas');
  await expect(atlas).toBeVisible();
  const focus = atlas.locator('[data-place][data-focus=true]');
  const initial = await focus.getAttribute('data-place');
  await game.pad(1, 15);
  await game.pad(1, 0);
  await page.keyboard.press('Space');
  await expect(focus).toHaveAttribute('data-place', initial!);
  await hat(-0.428);
  await expect(focus).not.toHaveAttribute('data-place', initial!);
  await game.pad(0, 1);
  await expect(atlas).toBeHidden();
  game.expectNoErrors();
});

test('only a deliberate trigger hold rejoins a friend, and releasing it leaves the map closed', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await page.evaluate(() => (window as any).__addPad(0, '', 'HORIPAD S'));
  await game.start('pad0');
  await game.join('kb2');
  await game.teleport(0, -16, 1, 4);
  await game.teleport(1, 2, 1, 20);
  await game.seconds(0.9);
  const distance = async () => {
    const [a, b] = [await game.player(0), await game.player(1)];
    return Math.hypot(a.x - b.x, a.z - b.z);
  };
  await game.pad(0, 10);
  await game.pad(0, 11);
  expect(await distance()).toBeGreaterThan(10);
  expect(await game.state('g => g.mapOpen')).toBe(false);
  await game.pad(0, 6, 0.8);
  await game.seconds(0.5);
  expect(await distance()).toBeLessThan(5);
  expect(await game.state('g => g.mapOpen')).toBe(false);
  await game.pad(0, 6);
  expect(await game.state('g => g.mapOpen')).toBe(true);
  game.expectNoErrors();
});
