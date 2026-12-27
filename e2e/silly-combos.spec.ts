import { expect, test } from '@playwright/test';
import { Game } from './game';

async function start(g: Game, district: number, rescue = false) {
  await g.open(1, rescue ? { on: ['parkEvents'], invite: 'bear' } : {});
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state(`g=>g.start('kb1',false,${district})`);
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
}

async function visit(g: Game, x: number, z: number, slot = 0) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(0.47);
}

async function read(g: Game, slot = 0) {
  return g.page.evaluate(slot => {
    const s = (window as any).__silly, runtime = s.runtime.debugInfo;
    const root = s.scene.getObjectByName('Gekke combinaties').children[slot];
    const model = root.visible && root.children[0];
    const held = runtime.playItems.find((i: any) => i.holder?.slot === slot);
    const cargo = runtime.playItems.find((i: any) => i.car?.unit.riders?.[0]?.slot === slot);
    return {
      trick: model ? model.name : null,
      parts: model ? model.children.map((o: any) => [o.position.y, o.rotation.z]) : [],
      held: held?.kind,
      full: held?.full,
      cargo: cargo?.kind
    };
  }, slot);
}

test('a beach circus and fish fountain work side by side, then stop independently when thrown or emptied', async ({ page }) => {
  const g = new Game(page);
  await start(g, -7);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ zoom: 0.66 }));
  await g.join('kb2');
  await visit(g, 9, -3);
  await g.tap('KeyQ');
  await visit(g, 5, -4, 1);
  await g.tap('ControlRight');
  expect(await read(g)).toMatchObject({ held: 'ball', trick: null });
  expect(await read(g, 1)).toMatchObject({ held: 'bucket', full: false, trick: null });
  expect(await page.evaluate(() => (window as any).__silly.useClub.getState().cabinet)).not.toContain('silly');
  await visit(g, 2, 9, 1);
  await visit(g, -2, 5);
  await visit(g, 0.8, 5, 1);
  const keys = ['KeyA', 'KeyS', 'ArrowRight', 'ArrowDown'];
  for (const key of keys) await page.keyboard.down(key);
  await g.seconds(0.13);
  for (const key of keys) await page.keyboard.up(key);
  await g.tap('Space');
  await g.tap('Enter');
  await g.seconds(1.32);
  expect(await read(g)).toMatchObject({ held: 'ball', trick: 'circus' });
  expect(await read(g, 1)).toMatchObject({ held: 'bucket', full: true, trick: 'fish' });
  const cabinet: string[] = await page.evaluate(() => (window as any).__silly.useClub.getState().cabinet);
  expect(cabinet.filter(c => c === 'silly')).toHaveLength(1);
  await g.screenshot('test-results/update-combos.png');
  await g.tap('KeyQ');
  expect(await read(g)).toMatchObject({ trick: null });
  expect(await read(g, 1)).toMatchObject({ trick: 'fish' });
  await g.tap('ControlRight');
  expect(await read(g, 1)).toMatchObject({ held: 'bucket', full: false, trick: null });
  g.expectNoErrors();
});

test('running with a snowball forms a globe, turning off surprises restores ordinary play', async ({ page }) => {
  const g = new Game(page);
  await start(g, -6);
  await visit(g, -6, 5);
  await g.tap('KeyQ');
  expect(await read(g)).toMatchObject({ held: 'snow', trick: null });
  await g.hold('KeyW', 0.6);
  expect(await read(g)).toMatchObject({ held: 'snow', trick: 'globe' });
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ surprises: false }));
  await g.hold('KeyS', 0.55);
  expect(await read(g)).toMatchObject({ held: 'snow', trick: null });
  g.expectNoErrors();
});

test('the injured bear remains a patient when brought to the ambulance', async ({ page }) => {
  const g = new Game(page);
  await start(g, -1, true);
  await visit(g, 0, 29);
  await g.tap('KeyQ');
  await visit(g, -16, 27);
  await g.tap('KeyR');
  await g.seconds(0.43);
  expect(await read(g)).toMatchObject({ cargo: 'rescue', trick: null });
  expect(await page.evaluate(() => (window as any).__silly.useClub.getState().cabinet)).not.toContain('silly');
  g.expectNoErrors();
});

test('four animals with two keyboards and two pads can perform together, even with matching toys', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await start(g, -7);
  await page.evaluate(() => {
    (window as any).__addPad(0);
    (window as any).__addPad(1);
  });
  for (const source of ['kb2', 'pad0', 'pad1']) await g.join(source);
  // Both districts have one ball and one bucket. Bring the village pair to the beach.
  const homes = await page.evaluate(() => (window as any).__silly.runtime.debugInfo.playItems
    .filter((i: any) => i.kind === 'ball' || i.kind === 'bucket')
    .sort((a: any, b: any) => a.home.lengthSq() - b.home.lengthSq())
    .map((i: any) => ({ kind: i.kind, x: i.home.x, z: i.home.z })));
  const actions = async (slot: number, jump: boolean) => {
    if (slot < 2) await g.tap((jump ? ['Space', 'Enter'] : ['KeyQ', 'ControlRight'])[slot]);
    else await g.pad(slot - 2, jump ? 0 : 2);
  };
  for (let slot = 0; slot < 4; slot++) {
    const { x, z, kind } = homes[slot];
    await visit(g, x, z, slot);
    await actions(slot, false);
    expect((await read(g, slot)).held).toBe(kind);
    if (kind === 'bucket') await visit(g, 2, 9, slot);
    await visit(g, slot * 2 - 3, 4, slot);
    await actions(slot, true);
  }
  await g.seconds(0.65);
  const active = await Promise.all([0, 1, 2, 3].map(slot => read(g, slot)));
  expect(active.map(s => s.trick).sort()).toEqual(['circus', 'circus', 'fish', 'fish']);
  g.expectNoErrors();
});

for (const [area, item, x, z, vx, vz, trick] of [
  [-5, 'carrot', 6, -4, 4, 1, 'rabbits'],
  [-3, 'balloon', 8, 2, 5, 0, 'wings'],
  [-1, 'bear', -22, 36, -16, 27, 'doctor']
] as const) {
  test(`${item} cargo animates ${trick} while onboard, unloading still works`, async ({ page }) => {
    const g = new Game(page);
    await start(g, area);
    await visit(g, x, z);
    await g.tap('KeyQ');
    expect(await read(g)).toMatchObject({ held: item, trick: null });
    await visit(g, vx, vz);
    if (item === 'bear') await g.tap('KeyR');
    await g.seconds(0.38);
    const before = await read(g);
    expect(before).toMatchObject({ cargo: item, trick });
    await g.hold('KeyS', 0.58);
    expect((await read(g)).parts).not.toEqual(before.parts);
    await g.tap('KeyQ');
    expect((await read(g)).trick).toBeNull();
    g.expectNoErrors();
  });
}
