import { expect, test } from '@playwright/test';
import { Game } from './game';

async function start(g: Game, invite: 'bear' | 'bridge') {
  await g.open(1, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state(invite === 'bear' ? "g=>g.start('kb1',false,-1)" : "g=>g.start('kb1',false,-3)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate((id) => {
    const s = (window as any).__silly, runtime = s.runtime.debugInfo;
    const e = runtime.parkEvents[id];
    const items = runtime.playItems.filter((i: any) => i.kind === (id === 'bear' ? 'rescue' : 'block'));
    return {
      phase: e.phase, step: e.step, helpers: [...e.helpers],
      held: items.find((i: any) => i.holder)?.holder.slot,
      cargo: items.filter((i: any) => i.car).map((i: any) => i.car.id),
      ready: items.filter((i: any) => !i.holder && !i.car && !i.ready).length
    };
  }, invite);
}
async function visit(g: Game, x: number, z: number, slot = 0) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(0.47);
}

test('a lost bear returns, waits for an examination and bandage, hugs and flips', async ({ page }) => {
  const g = new Game(page), read = await start(g, 'bear');
  await visit(g, 1.65, 32);
  await g.seconds(1.3);
  await g.screenshot('test-results/bear-invitation.png');
  await visit(g, 0, 29);
  expect(await read()).toMatchObject({ phase: 'invited', ready: 1 });
  await g.tap('KeyQ');
  expect(await read()).toMatchObject({ phase: 'active', held: 0 });
  await g.tap('KeyQ');
  await g.seconds(8.4);
  expect(await read()).toMatchObject({ phase: 'active', ready: 1 });
  await g.tap('KeyQ');
  await visit(g, -22, 32);
  await g.tap('KeyQ');
  await g.tap('KeyR');
  await visit(g, -22.75, 34.18);
  await g.seconds(1.1);
  await g.screenshot('test-results/bear-clinic.png');
  expect(await read()).toMatchObject({ step: 1, ready: 0 });
  await visit(g, -24.8, 32);
  await g.tap('KeyR');
  await g.seconds(25);
  expect(await read()).toMatchObject({ phase: 'active', step: 2, ready: 0 });
  await visit(g, -22, 32);
  await g.tap('KeyR');
  await g.seconds(4.05, true);
  expect(await read()).toMatchObject({ phase: 'celebrating', helpers: [0] });
  const y = await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Knuffelredding').children[1].position.y);
  expect(y).toBeGreaterThan(2.4);
  await g.seconds(1.1);
  expect(await read()).toMatchObject({ phase: 'cooldown', ready: 0 });
  g.expectNoErrors();
});

test('bring the bear by ambulance and let a sibling finish the treatment', async ({ page }) => {
  const g = new Game(page), read = await start(g, 'bear');
  await g.join('kb2');
  await visit(g, -16, 27);
  await g.tap('KeyR');
  await g.hold('KeyD', 1.45);
  await g.tap('KeyQ');
  expect(await read()).toMatchObject({ phase: 'active', cargo: ['ambulance'] });
  await g.hold('KeyA', 1.98);
  await g.hold('KeyS', 0.43);
  await g.tap('KeyQ');
  expect(await read()).toMatchObject({ step: 1, cargo: [] });
  await g.hold('KeyD', 0.85);
  await visit(g, -24.8, 32, 1);
  await g.tap('Slash');
  await visit(g, -22, 32, 1);
  await g.tap('Slash');
  expect(await read()).toMatchObject({ phase: 'celebrating', helpers: [0, 1] });
  g.expectNoErrors();
});

test('two helpers repair the ford without changing their saved building lot', async ({ page }) => {
  const g = new Game(page), read = await start(g, 'bridge');
  await visit(g, -20.29, 18.18);
  await g.seconds(1.2);
  await g.screenshot('test-results/broken-bridge.png');
  // Storage is disabled in test mode. Inspect the live saved-lot model instead.
  const saved = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Bouwveld').userData.cells);
  const before = await saved();
  expect(before).toHaveLength(20);
  await g.join('kb2');
  await visit(g, -21.46, 19.5);
  await g.tap('KeyR');
  expect(await read()).toMatchObject({ phase: 'active', step: 0 });
  await visit(g, -24, 11);
  await g.tap('KeyQ');
  await visit(g, -17.9, 18.6);
  await g.tap('KeyQ');
  expect(await read()).toMatchObject({ phase: 'active', step: 1 });
  await visit(g, -21, 8, 1);
  await g.tap('ControlRight');
  await visit(g, -16.3, 18.6, 1);
  await g.tap('ControlRight');
  await g.seconds(3.5, true);
  await g.screenshot('test-results/repaired-bridge.png');
  expect(await read()).toMatchObject({ phase: 'celebrating', helpers: [0, 1], step: 2 });
  const stage = await page.evaluate(() => {
    const [, spans, lights, truck] = (window as any).__silly.scene.getObjectByName('Hulpbrug').children;
    return { built: spans.children.every((s: any) => s.children[0].visible && !s.children[1].visible),
      lit: lights.visible, across: truck.position.x > 3 };
  });
  expect(stage).toEqual({ built: true, lit: true, across: true });
  expect(await saved()).toEqual(before);
  g.expectNoErrors();
});

test('a single driver can carry both loose blocks, repair and cross the bridge', async ({ page }) => {
  const g = new Game(page), read = await start(g, 'bridge');
  await visit(g, -24, -29);
  await g.hold('KeyS', 3.84);
  await g.seconds(0.5);
  await g.tap('KeyQ');
  await g.tap('KeyQ');
  expect((await read()).cargo).toEqual(['quarryTruck', 'quarryTruck']);
  await g.hold('KeyS', 1.02);
  await g.hold('KeyD', 0.67);
  await g.seconds(0.36);
  await g.tap('KeyQ');
  await g.tap('KeyQ');
  expect(await read()).toMatchObject({ phase: 'celebrating', helpers: [0], cargo: [] });
  await g.seconds(5.1);
  await g.hold('KeyD', 0.91);
  expect((await g.player()).x).toBeGreaterThan(-12);
  g.expectNoErrors();
});
