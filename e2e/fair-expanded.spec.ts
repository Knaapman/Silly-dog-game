import { test, expect } from '@playwright/test';
import { Game } from './game';

test('fairground: ride together, exit independently, then find the mirror and the ghost choir', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.6);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=quests]').click();
  await page.locator('[data-place=carnival]').click();
  await g.seconds(1.2);
  await g.teleport(0, -27, 1, -21.1);
  await g.teleport(1, -26, 1, -21.1);
  await g.seconds(9.8, true);
  for (const slot of [0, 1]) {
    const kid = await g.player(slot);
    expect(kid.launched).toBe(true);
    expect(kid.y).toBeGreaterThan(14);
  }
  await g.tap('Space');
  await g.seconds(2.4);
  expect((await g.player(0)).launched).toBe(false);
  expect((await g.player(1)).launched).toBe(true);
  await g.teleport(0, 25, 1, -6.1);
  await g.seconds(6.6);
  const train = await g.player(0);
  expect(train.launched).toBe(true);
  expect(train.z).toBeLessThan(-17);
  expect(train.y).toBeGreaterThan(4);
  expect((await g.player(1)).launched).toBe(false);
  await g.teleport(1, 21, 1, 31.2);
  await g.seconds(0.5, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lachspiegels').children[1].visible)).toBe(true);
  await g.seconds(10);
  expect((await g.player(0)).launched).toBe(false);
  await g.teleport(0, -27, 4, 17);
  await g.seconds(0.8);
  await g.tap('KeyR');
  await g.seconds(0.31, true);
  const high = await page.evaluate(() =>
    (window as any).__silly.scene.getObjectByName('Spokenkoor').children.some((m: any) => m.position.y > 6)
  );
  expect(high).toBe(true);
  g.expectNoErrors();
});

test('two HORIPAD players choose the wheel, walk straight on and ride to the top without a jump', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    for (const i of [0, 1]) (window as any).__addPad(i, '', 'HORIPAD S (Vendor: 0f0d Product: 00c1)');
  });
  await g.state("g=>g.start('pad0',false,-1)");
  await g.seconds(0.7);
  await g.join('pad1');
  await g.pad(0, 6);
  await g.pad(0, 3); // HORI top button switches to a shared trip
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => {
      (window as any).__pads[0].axes[9] = 0.714;
    });
    await g.seconds(0.1);
    await page.evaluate(() => {
      (window as any).__pads[0].axes[9] = 1.2857;
    });
    await g.seconds(0.15);
  }
  await expect(page.locator('[data-place=wheel]')).toHaveAttribute('data-focus', 'true');
  await g.pad(0, 2);
  await g.seconds(1);
  await page.evaluate(() => {
    for (const p of (window as any).__pads.slice(0, 2)) p.axes[1] = -1;
  });
  await g.seconds(1.2);
  await page.evaluate(() => {
    for (const p of (window as any).__pads.slice(0, 2)) p.axes[1] = 0;
  });
  await g.seconds(9.35, true);
  for (const slot of [0, 1]) expect((await g.player(slot)).y).toBeGreaterThan(14);
  await g.pad(0, 2);
  await g.seconds(2.4);
  expect((await g.player(0)).launched).toBe(false);
  expect((await g.player(1)).launched).toBe(true);
  g.expectNoErrors();
});
