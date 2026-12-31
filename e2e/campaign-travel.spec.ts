import { expect, test } from '@playwright/test';
import { districtGates, gates } from '../src/game/lands/gates';
import { byId } from '../src/game/campaign/catalog';
import { zone } from '../src/game/worldspace';
import { hubX } from '../src/game/sky/state';
import { Game } from './game';

async function fresh(g: Game) {
  await g.open(1, { fresh: true });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(.9);
}

test('new family sees three areas, walks first and takes a personal trip after visiting', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  await g.join('kb2');
  await page.keyboard.press('v');
  await expect(page.locator('[data-place=yard]')).toBeDisabled();
  await expect(page.locator('[data-place=moon]')).toBeDisabled();
  await expect(page.locator('[data-place=wheel]')).toBeDisabled();
  const farm = page.locator('[data-place=farm]');
  await expect(farm).toContainText('Loop erheen');
  await farm.click();
  await g.seconds(.5);
  expect((await g.player(0)).z).toBeLessThan(12);
  await g.teleport(0, 0, 1, 69);
  await g.seconds(.6);
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().visited)).toContain(-5);
  await g.teleport(0, 0, 1, 2);
  const before = await g.player(1);
  await page.keyboard.press('v');
  await expect(farm).not.toContainText('Loop erheen');
  await farm.click();
  await g.seconds(.55);
  expect((await g.player(0)).z).toBeGreaterThan(100);
  expect((await g.player(1)).z).toBeCloseTo(before.z, 0);
  g.expectNoErrors();
});

test('the mountain hedge explains the lock and clears after the kite finale', async ({ page },info) => {
  const g = new Game(page);
  await fresh(g);
  await g.teleport(0,0,1,-65);
  await g.seconds(.8);
  const mountain = () => page.evaluate(() => {
    const root=(window as any).__silly.scene;
    return root.getObjectByName('Gesloten · Sneeuwberg')?.position.z;
  });
  expect(await mountain()).toBeCloseTo(-70.5);
  await g.screenshot(info.outputPath('mountain-gate.png'));
  await g.hold('KeyW',1.2);
  expect((await g.player()).z).toBeGreaterThan(-71);
  await page.evaluate(() => (window as any).__silly.useCampaign.setState({chapter:3}));
  await g.seconds(.45);
  expect(await mountain()).toBeUndefined();
  await g.hold('KeyW',1.2);
  expect((await g.player()).z).toBeLessThan(-71);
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

test('a high flight, a map shortcut and a sky portal cannot skip chapter access', async ({ page }) => {
  const g = new Game(page);
  await fresh(g);
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] });
    s.useJourney.getState().visit(-2);
  });
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-1);
  await g.teleport(0, -128, 58, 0);
  await g.seconds(.35);
  expect(Math.abs((await g.player()).x)).toBeLessThan(6);
  const closed = gates.find(k => k.to === -8)!;
  await g.teleport(0, closed.x, 1, closed.z + 2.2);
  await g.seconds(.6);
  await g.hold('KeyW', .5);
  expect(Math.abs((await g.player()).x - hubX)).toBeLessThan(20);
  g.expectNoErrors();
});

test('a district gate returns to its own doorstep, even when a sibling stays behind', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.join('kb2');
  for (const door of districtGates) {
    await g.teleport(0, door.x, 1, door.z + 2.35);
    await g.seconds(.75);
    await g.hold('KeyW', .49);
    const entered = await g.player();
    expect.soft(Math.abs(entered.x - door.exitX), 'arrive ' + door.to + ' ' + JSON.stringify(entered)).toBeLessThan(1.3);
    await g.seconds(.3);
    await g.hold('KeyS', .86);
    const p = await g.player();
    expect.soft(Math.abs(p.x - door.x), 'return ' + door.to + ' ' + JSON.stringify(p)).toBeLessThan(1.3);
    expect.soft(p.z).toBeGreaterThan(door.z);
    expect.soft(Math.abs((await g.player(1)).x)).toBeLessThan(8);
  }
  g.expectNoErrors();
});

test('a portrait atlas shows local tasks and keeps the selected child on the ground', async ({ page }) => {
  const g = new Game(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await fresh(g);
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await expect(page.locator('[data-activity]')).toHaveCount(5);
  await expect(page.locator('[data-activity=post]')).toBeInViewport();
  await expect(page.getByLabel('Naar de finale')).toContainText('Feest voor Beer');
  await expect(page.getByLabel('Naar de finale')).toBeInViewport({ratio:1});
  const overview=page.getByLabel('Alle avonturen');
  expect(await overview.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  await page.getByLabel('Volgende avonturen').click();
  await expect(page.locator('[data-activity=apples]')).toBeInViewport();
  await expect(page.getByLabel('Naar de finale')).toContainText('Spetterbaai');
  await page.getByLabel('Alle avonturen').click();
  await expect(page.locator('[data-quest=story1]')).toBeDisabled();
  await page.getByLabel('Volgende avonturen').click();
  await page.locator('[data-activity=post]').click();
  await g.seconds(.3);
  expect(await page.evaluate(() => (window as any).__silly.useCampaign.getState().players[0].active)).toBe('post');
  expect((await g.player()).y).toBeLessThan(2);
  g.expectNoErrors();
});
