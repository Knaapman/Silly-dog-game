import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Sneeuwberg: take the chair together and ride the long forked sled down, then light both ice tunnels', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(0.55);
  await game.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=winter]').click();
  await game.seconds(1);
  // Absolute y in the flat adventure world. The mountains in the original park use different heights.
  const place = async (slot: number, x: number, y: number, z: number) => {
    await page.evaluate(
      ([slot, x, y, z]) => {
        const b = (window as any).__silly.runtime.players.get(slot).getBody();
        b.setTranslation({ x, y, z }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      },
      [slot, x, y, z]
    );
  };
  await place(0, 25.35, 1, -10);
  await place(1, 26.65, 1, -10);
  await game.seconds(4.9, true);
  for (const slot of [0, 1]) {
    const p = await game.player(slot);
    expect(p.launched).toBe(true);
    expect(p.z).toBeLessThan(-23);
    expect(p.y).toBeGreaterThan(5);
  }
  await game.seconds(4.8);
  for (const slot of [0, 1]) {
    const p = await game.player(slot);
    expect(p.y).toBeGreaterThan(10);
    expect(p.z).toBeLessThan(-39);
    expect(p.launched).toBe(false);
  }
  await place(0, 33.35, 11, -42);
  await place(1, 34.65, 11, -42);
  await game.seconds(9.8, true);
  // With the stick at rest, both children take the right lane around the snow hare.
  expect((await game.player(0)).x).toBeGreaterThan(37);
  await game.seconds(3.2);
  for (const slot of [0, 1]) {
    const p = await game.player(slot);
    expect(p.z).toBeGreaterThan(39);
    expect(p.launched).toBe(false);
    expect(await page.evaluate((i) => (window as any).__silly.useBook.getState().personal[i], slot)).toContain('sled');
  }
  for (const z of [-24, -40]) {
    await place(0, -36, 1, z);
    await place(1, -24, 1, z);
    await game.seconds(0.75);
  }
  const lit = await page.evaluate(
    () =>
      (window as any).__silly.scene.getObjectByName('IJskristallen').children.filter((m: any) => m.material.emissive.getHex() !== 0)
        .length
  );
  expect(lit).toBe(4);
  game.expectNoErrors();
});
