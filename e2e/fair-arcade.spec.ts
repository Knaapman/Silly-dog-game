import { test, expect } from '@playwright/test';
import { Game } from './game';

test('time the claw and the coaster horn, then drive two bumper cars and exit independently', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(
    () => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && !!(window as any).__silly?.step
  );
  await g.state("g=>g.start('kb1',false,-8)");
  await page.waitForFunction(() => !!(window as any).__silly?.scene?.getObjectByName('World Kermis'));
  await g.seconds(0.8);
  await g.teleport(0, -40, 1, -7.95);
  await g.seconds(0.6);
  const toy = () =>
    page.evaluate(() => {
      const box = (window as any).__silly.scene.getObjectByName('Grijpmachine •');
      const cue = box.getObjectByName('Toeterknop');
      const bear = box.getObjectByName('Knuffelbeer');
      return { ready: cue.visible && cue.scale.x > 1.1, y: bear.position.y, z: bear.position.z };
    });
  for (let i = 0; i < 42 && !(await toy()).ready; i++) await g.seconds(0.1);
  expect((await toy()).ready).toBe(true);
  await g.tap('KeyR');
  await g.seconds(1.13);
  expect((await toy()).y).toBeGreaterThan(3);
  await g.seconds(0.58);
  expect((await toy()).z).toBeGreaterThan(2.5);
  await g.seconds(0.3);
  expect((await toy()).z).toBeLessThan(1);

  await g.teleport(0, 25, 1, -6.1);
  await g.seconds(2.55);
  const horn = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Toeter!').visible);
  for (let i = 0; i < 18 && !(await horn()); i++) await g.seconds(0.2);
  expect(await horn()).toBe(true);
  await g.tap('KeyR');
  expect(await horn()).toBe(false);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lichtbogen').children[0].visible)).toBe(true);
  await g.tap('Space');
  await g.seconds(2.6);
  await g.join('kb2');
  await g.teleport(0, -13.22, 1, -23);
  await g.teleport(1, -6.26, 1, -23);
  await g.seconds(0.56);
  expect((await g.player(0)).launched).toBe(true);
  expect((await g.player(1)).launched).toBe(true);
  await g.hold('KeyW', 1.4);
  expect((await g.player(0)).z).toBeLessThan(-33);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Lichtjacht').position.x)).toBeGreaterThan(0);
  await g.tap('Space');
  await g.seconds(2.2);
  expect((await g.player(0)).launched).toBe(false);
  expect((await g.player(1)).launched).toBe(true);
  g.expectNoErrors();
});
