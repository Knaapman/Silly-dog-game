import { expect, test } from '@playwright/test';
import { districtGates, gates } from '../src/game/lands/gates';
import { byId } from '../src/game/campaign/catalog';
import { zone } from '../src/game/worldspace';
import { levelX, levels } from '../src/game/sky/state';
import { Game } from './game';

async function fresh(g: Game) {
  await g.open(1, { fresh: true });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(.9);
}

test('a new family can travel straight to each area without taking the other child along', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  await g.join('kb2');
  const before = await g.player(1);
  await page.keyboard.press('v');
  for (const place of ['home', 'yard', 'farm', 'beach', 'winter', 'dino', 'moon', 'forest', 'wheel']) {
    const card = page.locator('[data-place=' + place + ']');
    await expect(card).toBeEnabled();
    await expect(card).not.toContainText('Loop erheen');
  }
  await page.locator('[data-place=farm]').click();
  await g.seconds(.55);
  expect((await g.player(0)).z).toBeGreaterThan(100);
  expect((await g.player(1)).z).toBeCloseTo(before.z, 0);
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().visited)).toContain(-5);
  g.expectNoErrors();
});

test('the mountain is walkable without playing a finale', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  await g.teleport(0,0,1,-65);
  await g.seconds(.8);
  expect(await page.evaluate(() => !!(window as any).__silly.scene.getObjectByName('Gesloten · Sneeuwberg'))).toBe(false);
  await g.hold('KeyW',1.2);
  expect((await g.player()).z).toBeLessThan(-71);
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().visited)).toContain(-6);
  g.expectNoErrors();
});

test('the lamb invitation is on grass outside the bouncing hay bales', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  const step = byId.get('lambs')!.steps[0];
  const farm = zone(step.area);
  await g.teleport(0, farm.x, 1, farm.z);
  await g.seconds(.5);
  await g.teleport(0, farm.x + step.x, 1, farm.z + step.z);
  await g.seconds(.75);
  expect((await g.player()).y).toBeLessThan(1.5);
  await g.tap('KeyR');
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().players[0].active)).toBe('lambs');
  g.expectNoErrors();
});

test('a new player can fly over Dinovallei and travel straight to Dromenland', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  await g.teleport(0, -128, 58, 0);
  await g.seconds(.35);
  expect((await g.player()).x).toBeCloseTo(-128, 0);
  await page.keyboard.press('v');
  await page.locator('[data-place=moon]').click();
  await g.seconds(.65);
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-2);
  g.expectNoErrors();
});

for (const [label, doors] of [['district', districtGates], ['hub', gates.filter(g => g.to !== -1)]] as const) {
  test('every ' + label + ' gate offers three levels and a way back without earning stars', async ({ page }) => {
    const g = new Game(page);
    await fresh(g);
    await g.join('kb2');
    for (const door of doors) for (const level of levels) {
      await g.teleport(0, door.x + (level - 2) * 1.37, 1, door.z + 2.35);
      await g.seconds(.75);
      await g.hold('KeyW', .49);
      const entered = await g.player();
      const route = 'area ' + door.to + ' level ' + level;
      expect(Math.abs(entered.x - levelX(door.exitX, level)), 'arrive ' + route).toBeLessThan(1.3);
      await g.seconds(.3);
      await g.hold('KeyS', .86);
      const p = await g.player();
      expect(Math.abs(p.x - door.x), 'return ' + route).toBeLessThan(1.3);
      expect(p.z).toBeGreaterThan(door.z);
      expect(Math.abs((await g.player(1)).x)).toBeLessThan(8);
    }
    expect(await page.evaluate(() => (window as any).__silly.useSky.getState().best)).toEqual({});
    g.expectNoErrors();
  });
}

test('a portrait atlas shows local tasks and keeps the selected child on the ground', async ({ page }) => {
  const g = new Game(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(g);
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await expect(page.locator('[data-activity]')).toHaveCount(6);
  await expect(page.locator('[data-activity=post]')).toBeInViewport();
  await expect(page.locator('[data-activity=bear]')).toBeInViewport({ratio:1});
  await expect(page.locator('[data-activity=bear]')).toBeEnabled();
  const overview=page.getByLabel('Alle avonturen');
  expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.getByLabel('Volgende avonturen').click();
  await expect(page.locator('[data-activity=apples]')).toBeInViewport();
  await expect(page.locator('[data-activity=bear]')).toBeEnabled();
  await page.getByLabel('Alle avonturen').click();
  await expect(page.locator('[data-quest=story1]')).toBeEnabled();
  await page.getByLabel('Vorige avonturen').click();
  await expect(page.locator('[data-activity]')).toHaveCount(7);
  await expect(page.locator('[data-activity]').last()).toBeInViewport();
  await page.getByLabel('Alle avonturen').click();
  await page.getByLabel('Volgende avonturen').click();
  await page.locator('[data-activity=post]').click();
  await g.seconds(.3);
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().players[0].active)).toBe('post');
  expect((await g.player()).y).toBeLessThan(2);
  g.expectNoErrors();
});
