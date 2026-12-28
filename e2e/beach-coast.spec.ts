import { expect, test } from '@playwright/test';
import { Game } from './game';

test('Spetterbaai: walk onto the ship and lighthouse, share a raft and find the cave treasure', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.62);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=beach]').click();
  await g.seconds(1);
  // Start at the foot of the ramps. Both summits must be reachable without a jump.
  async function walk(from: number, z: number, to: number) {
    await g.teleport(0, from, 1, z);
    await g.seconds(0.5);
    const key = to > from ? 'KeyD' : 'KeyA';
    await page.keyboard.down(key);
    for (let i = 0; i < 55; i++) {
      await g.seconds(0.1);
      if (((await g.player(0)).x - to) * (to - from) >= 0) break;
    }
    await page.keyboard.up(key);
    await g.seconds(0.6);
    return g.player(0);
  }
  const deck = await walk(-19, -17, -39);
  expect(deck.x).toBeLessThan(-38);
  expect(deck.y).toBeGreaterThan(2.4);
  const light = await walk(18, -23, 39.6);
  expect(light.y).toBeGreaterThan(6.6);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Vuurtorenlicht').scale.x)).toBeGreaterThan(1.5);
  await g.teleport(0, -21, 1, 9);
  await g.teleport(1, -20, 1, 9);
  await g.seconds(2.3);
  for (const slot of [0, 1]) expect((await g.player(slot)).launched).toBe(true);
  await g.tap('Slash');
  await g.seconds(7.5);
  for (const slot of [0, 1]) {
    const p = await g.player(slot);
    expect(p.launched).toBe(false);
    expect(p.x).toBeLessThan(-33);
    expect(p.z).toBeGreaterThan(23);
  }
  await g.teleport(0, -43, 1, 27.2);
  await g.seconds(0.8, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Schatdeksel').rotation.x)).toBeLessThan(-1.3);
  g.expectNoErrors();
});
