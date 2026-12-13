import { expect, test } from '@playwright/test';
import { Game } from './game';
import { zone } from '../src/game/worldspace';

test('Lichttocht: children take turns lighting three summits, wrong calls never erase progress', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.7);
  await g.join('kb2');
  const stage = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lichttocht')?.userData.stage ?? 0);
  expect(await stage()).toBe(0);
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await page.locator('[data-quest=beacon]').click();
  await g.seconds(0.3);
  await g.tap('KeyR');
  expect(await stage()).toBe(1);

  // Enter the district together before checking the actual platform and physical horn button.
  async function summit(id: number, x: number, y: number, z: number, slot: number) {
    const origin = zone(id);
    await g.teleport(0, origin.x, 1, origin.z);
    await g.teleport(1, origin.x + 3, 1, origin.z);
    await g.seconds(0.5);
    await g.teleport(slot, origin.x + x, y + 0.4, origin.z + z);
    await g.teleport(1 - slot, origin.x + x - 4, 1, origin.z + z + 3);
    await g.seconds(0.6);
    expect((await g.player(slot)).y).toBeCloseTo(y, 0);
  }
  await summit(-7, 40.5, 6.8, -22.67, 0);
  expect(await stage()).toBe(1);
  await g.tap('KeyR');
  await expect.poll(stage).toBe(2);
  await g.tap('KeyR');
  expect(await stage()).toBe(2);
  await summit(-8, -27, 3.7, 17, 1);
  await g.tap('Slash');
  await expect.poll(stage).toBe(3);
  await summit(-4, 30, 7.65, -31.9, 0);
  await g.tap('KeyR');
  await expect.poll(stage).toBe(4);
  await g.seconds(4, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lichtdans').children.length)).toBe(3);
  g.expectNoErrors();
});
