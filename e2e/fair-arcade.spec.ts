import { test, expect } from '@playwright/test';
import { Game } from './game';

test('a solo fair driver gets a moving buddy in a separate car, respecting follow-only mode and the exit', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: true, buddyHelp: 0 }));
  await g.state("g => g.start('kb1',false,-8)");
  await g.seconds(1);
  await g.state('g => g.addBuddy()');
  await g.seconds(1);
  const seats = () => page.evaluate(() => {
    const r = (window as any).__silly.runtime;
    const driver = r.vehicleOf.get(r.players.get(0));
    const buddy = r.vehicleOf.get(r.players.get(1));
    return {
      child: !!driver?.bumper,
      friend: !!buddy?.bumper,
      separate: driver !== buddy,
      x: buddy?.bumper?.x, z: buddy?.bumper?.z
    };
  });
  await g.teleport(0, -13.22, 1, -23);
  await g.seconds(1);
  expect(await seats()).toMatchObject({ child: true, friend: false });
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ buddyHelp: 1 }));
  await g.seconds(.8);
  const first = await seats();
  expect(first).toMatchObject({ child: true, friend: true, separate: true });
  await g.seconds(.65);
  const later = await seats();
  expect(Math.hypot(later.x - first.x, later.z - first.z)).toBeGreaterThan(.25);
  await g.tap('Space');
  await g.seconds(.3);
  expect(await seats()).toMatchObject({ child: false, friend: false });
  g.expectNoErrors();
});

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
