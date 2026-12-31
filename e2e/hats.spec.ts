import { expect, test } from '@playwright/test';
import { Game } from './game';

// Mirrors pegPosition() in HatRack.tsx: heads along x, facing the plaza.
const RACK = { x: -10.85, z: -10.3, spacing: 0.85, count: 7 };
const pegX = (i: number) => RACK.x + (i - (RACK.count - 1) / 2) * RACK.spacing;

test('all hats work immediately and finding a star keeps your chosen hat', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  const hat = () => game.state<string>('(g) => g.players[0].hat');

  expect(await hat()).toBe('none');
  for (const choice of ['party', 'crown', 'tophat', 'propeller', 'flower', 'cowboy', 'duck', 'none']) {
    await game.tap('Digit2');
    expect(await hat()).toBe(choice);
  }

  // The rack works before the first star too.
  const walkInto = async (i: number) => {
    await game.teleport(0, pegX(i), 1, RACK.z + 2);
    await game.seconds(0.5);
    await game.hold('KeyW', 0.8);
    await game.seconds(0.3);
  };
  await walkInto(2);
  expect(await hat()).toBe('propeller');

  await game.teleport(0, -6, 4.6, -2);
  await game.seconds(0.5);
  expect(await page.evaluate(() => (window as any).__silly.useProgress.getState().starsEver)).toBe(1);
  expect(await hat()).toBe('propeller');
  await expect(page.getByTestId('hat-unlock')).toHaveCount(0);

  // the rack: walk into the party hat to wear it
  await walkInto(0);
  expect(await hat()).toBe('party');
  await game.teleport(0, pegX(3), 1, RACK.z + 3.5);
  await game.seconds(1);
  await game.screenshot('test-results/hat-rack.png');

  await game.tap('Digit2');
  expect(await hat()).toBe('crown');
  game.expectNoErrors();
});
