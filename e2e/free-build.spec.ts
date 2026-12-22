import { test, expect } from '@playwright/test';
import { Game } from './game';
async function start(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-3)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}
const field = (g: Game) =>
  g.page.evaluate(() => {
    const s = (window as any).__silly,
      c = s.runtime.debugInfo.truck,
      p = s.runtime.players.get(0);
    return {
      cells: s.scene.getObjectByName('Bouwveld').userData.cells,
      x: p.position.x,
      z: p.position.z,
      angle: p.facing,
      cargo: c.cargo,
      riders: c.riders.length,
      chips: s.scene.getObjectByName('Brokstukken').children.filter((m: any) => m.visible).length
    };
  });
test('drive a load across the yard, stack it and pick up the wreckage', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  const p = await field(g);
  await g.hold('KeyW', Math.max(0, p.z / 8.5));
  await g.hold('KeyD', 0.57);
  await g.seconds(0.3);
  expect((await field(g)).riders, JSON.stringify(await field(g))).toBe(1);
  await g.hold('KeyS', 0.84);
  await g.seconds(0.4);
  const car = await field(g);
  await g.hold('KeyA', (car.x + 26.05) / 10.1);
  await g.seconds(0.6);
  await g.tap('KeyR');
  await g.seconds(0.3);
  const placed = await field(g);
  expect(placed.cells.flat().length, JSON.stringify(placed)).toBe(4);
  expect(placed.cargo).toBe(-1);
  await g.seconds(0.65);
  await g.tap('KeyR');
  await g.seconds(0.15);
  const after = await field(g);
  expect(after.cells.flat().length).toBe(3);
  expect(after.chips).toBeGreaterThan(0);
  expect(after.cargo).toBeGreaterThanOrEqual(0);
  g.expectNoErrors();
});
test('walk up to the field, build, climb, then use the hammer', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  const p = await field(g);
  await g.hold('KeyS', (8.2 - p.z) / 8.5);
  await g.hold('KeyA', 3.24);
  await g.seconds(0.45);
  await g.tap('KeyR');
  await g.seconds(0.3);
  const one = await field(g);
  expect(one.cells.flat().length, JSON.stringify(one)).toBe(4);
  await g.tap('KeyR');
  await g.seconds(0.35);
  expect((await field(g)).cells.flat().length).toBe(5);
  await page.keyboard.down('KeyA');
  await g.tap('Space');
  await g.seconds(0.13);
  await g.tap('Space');
  await g.seconds(0.18);
  await page.keyboard.up('KeyA');
  await g.seconds(0.9);
  expect((await g.player()).y, JSON.stringify(await field(g))).toBeGreaterThan(2);
  await g.hold('KeyD', 0.19);
  await g.seconds(0.4);
  const q = await field(g);
  await g.hold('KeyS', (13.7 - q.z) / 8.5);
  await g.seconds(0.3);
  await g.hold('KeyW', 0.63);
  await g.hold('KeyA', 0.12);
  await g.seconds(0.38);
  await g.tap('KeyR');
  await g.seconds(0.2);
  const after = await field(g);
  expect(after.cells.flat().length, JSON.stringify(after)).toBe(3);
  expect(after.chips).toBeGreaterThan(0);
  g.expectNoErrors();
});
test('walk from the second shelf across the paint to build and use a trampoline', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, -38.55, 1, 18.3);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.74);
  await g.seconds(0.23);
  await g.tap('KeyR');
  await g.seconds(0.28, true);
  const f = await field(g);
  expect(f.cells.flat(), JSON.stringify(f)).toContain(7);
  await g.hold('KeyW', 0.31);
  await g.seconds(0.21);
  expect((await g.player()).y, JSON.stringify(await g.player())).toBeGreaterThan(1.7);
  g.expectNoErrors();
});
test('an extra press after the double jump spins without spending the next jump', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.tap('Space');
  await g.seconds(0.18);
  await g.tap('Space');
  await g.seconds(0.17);
  await g.tap('Space');
  await g.seconds(0.08);
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.stunt?.kind)).toBe('spin');
  await g.seconds(1.6);
  await g.tap('Space');
  await g.seconds(0.16);
  expect((await g.player()).y).toBeGreaterThan(1.35);
  g.expectNoErrors();
});
