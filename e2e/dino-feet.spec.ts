import { expect, test } from '@playwright/test';
import { Game } from './game';

test('a blue dinosaur walks on the grass and lands after following jumps and travelling', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const api = (window as any).__silly;
    api.useSettings.getState().set({ quality: 'low', buddy: false });
    const homes = api.useGardens.getState().homes.slice();
    homes[0] = { ...homes[0], active: 0, residents: [{ color: '#5ec8f2', fed: 1, hat: 0 }] };
    api.useGardens.setState({ homes });
    api.useGame.getState().start('kb1', false, -1);
  });
  const pet = () => page.evaluate(() => {
    const api = (window as any).__silly;
    const d = api.scene.getObjectByName('Babydino');
    const p = api.runtime.players.get(0);
    const { x, y, z } = d.parent.position;
    return {
      feet: y + d.position.y, z, mode: d.userData.mode, island: api.useJourney.getState().island,
      distance: Math.hypot(x - p.position.x, z - p.position.z), call: p.noiseAt
    };
  });
  const onGround = async () => {
    const d = await pet();
    expect(Math.abs(d.feet), JSON.stringify(d)).toBeLessThan(.05);
    return d;
  };
  await g.seconds(1);
  await g.teleport(0, -38, 1, -35);
  await g.seconds(1.35);
  const caughtUp = await onGround();
  expect(caughtUp.distance).toBeLessThan(3);
  await g.hold('KeyW', 1.8);
  expect((await onGround()).z).toBeLessThan(caughtUp.z - 5);

  // Echo the first hop, land once even if the player double jumps.
  await g.tap('Space');
  await g.seconds(.32);
  expect((await pet()).feet).toBeGreaterThan(.45);
  await g.tap('Space');
  await g.seconds(.7);
  await onGround();

  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-6));
  await g.seconds(.35);
  expect((await onGround()).island).toBe(-6);
  await g.tap('KeyZ');
  await g.seconds(.2);
  expect((await onGround()).mode).toBe('wait');
  await g.tap('KeyZ');
  await g.seconds(.2);
  expect((await onGround()).mode).toBe('follow');

  // Ordinary calls used to stack upward impulses on this tiny body.
  await g.hold('KeyA', 1);
  await g.seconds(.7);
  const before = await onGround();
  expect(before.distance).toBeLessThan(3);
  for (let i = 0; i < 6; i++) {
    await g.tap('KeyR');
    await g.seconds(.25);
    await onGround();
  }
  expect((await pet()).call).toBeGreaterThan(before.call);
  g.expectNoErrors();
});
