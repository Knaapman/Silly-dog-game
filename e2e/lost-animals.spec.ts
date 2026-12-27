import { expect, test } from '@playwright/test';
import { Game } from './game';

async function start(g: Game, invite: 'chick' | 'dino') {
  await g.open(1, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state(invite === 'chick' ? "g=>g.start('kb1',false,-5)" : "g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate((id) => {
    const s = (window as any).__silly, e = s.runtime.debugInfo.parkEvents[id];
    const family = s.scene.getObjectByName(id === 'chick' ? 'Gestreept kuiken' : 'Verdwaalde dino');
    const show = s.scene.getObjectByName(id === 'chick' ? 'Kippenpolonaise' : 'Bloemenfeest');
    return {
      phase: e.phase, helpers: [...e.helpers], shown: family?.visible, party: show?.visible,
      baby: family?.children[0].position.toArray(), quest: s.scene.getObjectByName('Kuikenpad').userData.stage
    };
  }, invite);
}

test('the striped chick rides on the tractor and celebrates separately from the mountain quest', async ({ page }) => {
  const g = new Game(page);
  const status = await start(g, 'chick');
  await g.teleport(0, -9.5, 1, 7);
  await g.seconds(0.9);
  expect(await status()).toMatchObject({ phase: 'invited', shown: true, party: false });
  await g.tap('KeyR');
  expect(await status()).toMatchObject({ phase: 'active', helpers: [0] });
  await g.teleport(0, 4, 1, 1);
  await g.seconds(0.5);
  expect((await status()).baby[1]).toBeGreaterThan(1.4);
  await g.hold('KeyA', 2.12);
  await g.hold('KeyW', 0.66);
  await g.seconds(0.4, true);
  expect(await status()).toMatchObject({ phase: 'celebrating', party: true, quest: 0 });
  await g.seconds(5);
  expect(await status()).toMatchObject({ phase: 'cooldown', shown: false, quest: 0 });
  g.expectNoErrors();
});

test('a child can lead the striped chick home entirely on foot', async ({ page }) => {
  const g = new Game(page);
  const status = await start(g, 'chick');
  await g.teleport(0, -12, 1, 6);
  await g.seconds(0.5);
  await g.tap('KeyR');
  await g.hold('KeyW', 0.7);
  expect((await status()).baby[2]).toBeLessThan(4);
  await g.teleport(0, -18, 1, -6);
  await g.seconds(0.45);
  expect(await status()).toMatchObject({ phase: 'celebrating', helpers: [0], quest: 0 });
  g.expectNoErrors();
});

test('four children can pass the chick along with keyboards and gamepads for a single shared finish', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  const status = await start(g, 'chick');
  await page.evaluate(() => {
    (window as any).__addPad(0);
    (window as any).__addPad(1);
  });
  await g.join('kb2');
  await g.join('pad0');
  await g.join('pad1');
  for (let slot = 0; slot < 4; slot++) {
    const [x, , z] = (await status()).baby;
    await g.teleport(slot, x - 1.7, 1, z);
    await g.seconds(0.5);
    if (slot < 2) await g.tap(slot === 0 ? 'KeyR' : 'Slash');
    else await g.pad(slot - 2, 3);
    expect((await status()).helpers).toContain(slot);
    await g.teleport(slot, x - 2, 1, z - 2.4);
    await g.seconds(0.46);
  }
  await g.teleport(3, -18, 1, -6);
  await g.seconds(0.6, true);
  expect(await status()).toMatchObject({ phase: 'celebrating', helpers: [0, 1, 2, 3] });
  const counts = await page.evaluate(() => (window as any).__silly.playStats.activityRows()
    .find((r: any) => r.key.startsWith('Verrassing · ')).counts);
  expect(counts).toEqual({ start: 1, finish: 1 });
  g.expectNoErrors();
});

test('a sibling can scout, call and take over the lost dinosaur without adding a nursery pet', async ({ page }) => {
  const g = new Game(page);
  const status = await start(g, 'dino');
  await g.join('kb2');
  await g.teleport(0, 2, 1, 10);
  await g.teleport(1, 8, 1, 28);
  await g.seconds(0.5);
  expect(await status()).toMatchObject({ phase: 'invited', helpers: [], shown: true });
  await g.tap('KeyR');
  await g.seconds(0.45);
  expect(await status()).toMatchObject({ phase: 'active', helpers: [0] });
  await g.teleport(1, 3.8, 1, 10);
  await g.seconds(0.5);
  await g.tap('Slash');
  expect(await status()).toMatchObject({ phase: 'active', helpers: [0, 1] });
  await g.hold('ArrowDown', 0.9);
  expect((await status()).baby[2]).toBeGreaterThan(12);
  await g.teleport(1, 8, 1, 28);
  await g.seconds(1.4, true);
  expect(await status()).toMatchObject({ phase: 'celebrating', party: true });
  expect(await g.props('dino')).toHaveLength(0);
  g.expectNoErrors();
});

test('a solo dinosaur rescue can continue after leaving the valley and coming back', async ({ page }) => {
  const g = new Game(page);
  const status = await start(g, 'dino');
  await g.teleport(0, 4, 1, 12);
  await g.seconds(0.9);
  await g.tap('KeyR');
  await g.teleport(0, 128, 1, 0);
  await g.seconds(0.8);
  expect(await status()).toMatchObject({ phase: 'active', helpers: [0] });
  await g.teleport(0, 6, 1, 20);
  // Let React mount the valley again before advancing the local follower.
  await g.seconds(0.8);
  await g.seconds(0.7);
  expect((await status()).baby[2]).toBeGreaterThan(17);
  await g.hold('KeyS', 0.94);
  await g.seconds(1.4);
  expect(await status()).toMatchObject({ phase: 'celebrating', party: true });
  g.expectNoErrors();
});
