import { test, expect } from '@playwright/test';
import { Game } from './game';
async function start(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}
const read = (g: Game) =>
  g.page.evaluate(() => {
    const s = (window as any).__silly,
      p = s.runtime.players.get(0);
    return {
      ...s.scene.getObjectByName('Winkelstraat').userData,
      x: p.position.x,
      z: p.position.z,
      hand: s.runtime.debugInfo.playItems.find((i: any) => i.holder === p)?.kind,
      riders: s.scene.getObjectByName('Dierenambulance').userData.riders
    };
  });
test('carry an ingredient to the counter and serve the customer', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, -9, 1, 39);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.31);
  await g.seconds(0.21);
  await g.tap('KeyQ');
  await g.seconds(0.18);
  expect((await read(g)).hand, JSON.stringify(await read(g))).toBe('apple');
  await g.hold('KeyW', 0.5);
  await g.seconds(0.2);
  await g.tap('KeyQ');
  await g.seconds(0.2);
  expect((await read(g)).hand, JSON.stringify(await read(g))).toBe('plate');
  await g.hold('KeyA', 0.66);
  await g.hold('KeyW', 0.46);
  await g.seconds(0.2);
  await g.tap('KeyQ');
  await g.seconds(0.24, true);
  expect((await read(g)).served, JSON.stringify(await read(g))).toBe(1);
  g.expectNoErrors();
});
test('deliver the blue parcel to the round sign and start again', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, 11, 1, 37);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.31);
  await g.seconds(0.21);
  await g.tap('KeyQ');
  await g.seconds(0.18);
  expect((await read(g)).hand, JSON.stringify(await read(g))).toBe('round');
  await g.hold('KeyD', 0.38);
  await g.hold('KeyW', 1.57);
  await g.seconds(0.31);
  await g.tap('KeyQ');
  await g.seconds(0.22);
  expect((await read(g)).delivered, JSON.stringify(await read(g))).toBe(1);
  await g.hold('KeyS', 1.57);
  await g.hold('KeyA', 0.38);
  await g.seconds(1.24);
  await g.tap('KeyQ');
  await g.seconds(0.18);
  expect((await read(g)).hand, JSON.stringify(await read(g))).toBe('round');
  g.expectNoErrors();
});
test('take a teddy to the vet, apply a bandage and drive away in the ambulance', async ({ page }) => {
  const g = new Game(page);
  await start(g);
  await g.teleport(0, -22, 1, 39);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.31);
  await g.seconds(0.21);
  await g.tap('KeyQ');
  await g.seconds(0.18);
  expect((await read(g)).hand, JSON.stringify(await read(g))).toBe('bear');
  await g.hold('KeyW', 0.55);
  await g.seconds(0.24);
  await g.tap('KeyQ');
  await g.seconds(0.2);
  await g.tap('KeyR');
  await g.seconds(0.23);
  expect((await read(g)).treated, JSON.stringify(await read(g))).toBe(1);
  await g.hold('KeyW', 0.68);
  await g.hold('KeyD', 0.73);
  await g.seconds(0.28);
  await g.tap('KeyR');
  await g.seconds(0.32);
  expect((await read(g)).riders, JSON.stringify(await read(g))).toBe(1);
  await g.hold('KeyD', 0.86);
  await g.seconds(0.25);
  expect((await read(g)).x).toBeGreaterThan(-10);
  await g.tap('Space');
  await g.seconds(0.23);
  expect((await read(g)).riders).toBe(0);
  g.expectNoErrors();
});
