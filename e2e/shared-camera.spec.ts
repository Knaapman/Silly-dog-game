import { expect, test } from '@playwright/test';
import { Game } from './game';

test('a truck crew shares one view and a third child can rejoin safely beside them', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(0.55);
  await game.join('kb2');
  await game.join('touch');
  await game.teleport(0, -16, 1, -9);
  await game.teleport(1, 16, 1, 9);
  await game.seconds(0.35);
  await game.teleport(2, 16.9, 1, 9);
  await game.seconds(1.7, true);
  await expect(page.getByTestId('split-frames')).toHaveAttribute('data-slots', '0,1');
  await expect(page.getByTestId('split-view-1')).toHaveAttribute('data-members', '1,2');
  for (const slot of [1, 2]) expect((await game.player(slot)).launched).toBe(true);
  await game.tap('KeyH');
  await game.seconds(0.7);
  const p = await game.player(0);
  expect(p.launched).toBe(false);
  const distance = Math.hypot(p.x - 16, p.z - 9);
  expect(distance).toBeGreaterThan(2);
  expect(distance).toBeLessThan(7.5);
  await game.seconds(3.2);
  await expect(page.getByTestId('split-frames')).toHaveCount(0);
  game.expectNoErrors();
});
