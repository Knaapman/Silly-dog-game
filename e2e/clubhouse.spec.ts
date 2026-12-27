import { expect, test } from '@playwright/test';
import { Game } from './game';

async function play(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate(() => (window as any).__silly.useClub.getState());
}

async function home(g: Game) {
  await g.page.keyboard.press('v');
  await g.page.locator('[data-place=quests]').click();
  await g.page.locator('[data-quest=club]').click();
  await g.seconds(1);
  expect((await g.player()).x).toBeCloseTo(-38, 0);
}

async function stand(g: Game, x: number, z: number, slot = 0) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(.5);
}

test('a circus ball travels through the map, earns a cup and stays on display', async ({ page }) => {
  const g = new Game(page), read = await play(g);
  await stand(g, 16, 5);
  await g.tap('KeyQ');
  await g.tap('Space');
  await g.seconds(1);
  expect((await read()).cabinet).toContain('silly');
  await home(g);
  await stand(g, -36.57, -6.6);
  await g.tap('KeyQ');
  expect((await read()).spots[2]).toBe('ball');
  await stand(g, -44, -2.4);
  await g.tap('KeyR');
  expect((await read()).theme).toBe(1);
  await stand(g, -32, -2.4);
  await g.tap('KeyR');
  await g.seconds(.4);
  await home(g);
  expect((await read()).cabinet).toEqual(['silly', 'ball']);
  expect((await read()).spots[2]).toBe('ball');
  await g.screenshot('test-results/update-club.png');
  g.expectNoErrors();
});

test('two decorators can change places independently and an interrupted move loses nothing', async ({ page }) => {
  const g = new Game(page), read = await play(g);
  await g.join('kb2');
  await home(g);
  await stand(g, -39.43, -3.4);
  await stand(g, -33.71, -3.4, 1);
  await g.tap('KeyQ');
  await g.tap('Slash');
  await stand(g, -42.29, -3.4);
  await g.tap('KeyQ');
  expect((await read()).spots.slice(4)).toEqual(['sofa', null, 'table', 'sofa']);
  await g.tap('KeyQ');
  await stand(g, -38, 2);
  await stand(g, -39.43, -3.4);
  await g.tap('KeyR');
  expect((await read()).spots.slice(4)).toEqual(['sofa', 'sofa', 'table', 'sofa']);
  g.expectNoErrors();
});
