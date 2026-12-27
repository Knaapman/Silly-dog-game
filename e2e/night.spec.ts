import { expect, test } from '@playwright/test';
import { Game } from './game';

async function arrive(g: Game, id = -1, pads = false) {
  if (pads) await g.withPads();
  await g.open(3, { on: ['night', 'weather'] });
  await g.page.evaluate(pads => {
    const w = window as any;
    if (pads) {
      w.__addPad(0, 'standard', 'Pad');
      w.__addPad(1, 'standard', 'Pad');
    }
    w.__silly.useSettings.getState().set({ quality: 'low', buddy: false, night: 'night' });
  }, pads);
  await g.state("g=>g.start('" + (pads ? 'pad0' : 'kb1') + "',false," + id + ")");
  await g.seconds(1.55);
}

function read(g: Game) {
  return g.page.evaluate(() => {
    const s = (window as any).__silly, d = s.runtime.debugInfo.night;
    return {
      level: d.clock.level, age: d.clock.age, phase: d.clock.phase, stars: d.sky.stars, sparks: d.sky.sparks.length,
      trails: d.trails.map((t: any) => ({ route: t.route, mask: t.mask, step: t.step, done: t.done })),
      wings: s.scene.getObjectByName('Lichtvleugels')?.visible,
      fireworks: s.scene.getObjectByName('Maanvuurwerk')?.visible,
      playing: !!s.scene.getObjectByName('Uilenpad'),
      faults: s.faults.messages
    };
  });
}

test('a shooting star lands within walking distance and gives a temporary trail', async ({ page }) => {
  const game = new Game(page);
  await arrive(game);
  expect(await read(game)).toMatchObject({ level: 1, wings: true, phase: 'night' });
  await game.screenshot('test-results/magic-night.png');
  await game.seconds(1.8);
  const { x, z } = (await read(game)).stars[0];
  await game.teleport(0, x, 1, z);
  await game.seconds(.65);
  expect((await read(game)).stars).toHaveLength(0);
  await game.hold('KeyA', .78);
  expect((await read(game)).sparks).toBeGreaterThan(5);
  await game.seconds(16);
  expect(await read(game)).toMatchObject({ sparks: 0, faults: [] });
  game.expectNoErrors();
});

test('two children wake an owl, switch districts and finish their illuminated shortcut after sunrise', async ({ page }) => {
  const game = new Game(page);
  await arrive(game);
  await game.join('kb2');
  const route = (await read(game)).trails[0].route;
  for (const slot of [0, 1]) {
    const [x, z] = route.bugs[slot];
    await game.teleport(slot, x, 1, z);
  }
  await game.seconds(.65);
  expect((await read(game)).trails[0].mask).toBe(3);
  const [x, z] = route.bugs[2];
  await game.teleport(1, x, 1, z);
  await game.seconds(.7);
  expect((await read(game)).trails[0].mask).toBe(7);
  for (const id of [-9, -1]) {
    await page.evaluate(id => (window as any).__silly.useJourney.getState().visit(id), id);
    await game.seconds(1.2);
    expect((await read(game)).trails[0].mask).toBe(7);
  }
  await page.evaluate(() => {
    const api = (window as any).__silly;
    api.useSettings.getState().set({ night: 'auto' });
    api.runtime.debugInfo.night.clock.age = 299.8;
  });
  await game.seconds(.4);
  expect(await read(game)).toMatchObject({ phase: 'day', wings: false });
  for (const [px, pz] of route.path) {
    await game.teleport(0, px, 1, pz);
    await game.seconds(.55);
  }
  expect((await read(game)).trails[0].done).toBe(true);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ surprises: false }));
  await game.seconds(.2);
  expect(await read(game)).toMatchObject({ playing: false, faults: [] });
  game.expectNoErrors();
});

test('the grown-up controller can hold the sky steady, time pauses, and the wheel lights up at the top', async ({ page }) => {
  const game = new Game(page);
  await arrive(game, -8, true);
  await game.join('pad1');
  await game.state('g=>g.setMenuOpen(true)');
  await game.seconds(.2);
  const row = page.locator('[data-setting=night]');
  await expect(row).toBeVisible();
  const index = await row.evaluate(n => Number(n.parentElement!.dataset.menuRow));
  for (let i = 0; i < index; i++) await game.pad(0, 13);
  await game.pad(0, 14);
  expect((await read(game)).level).toBe(0);
  await game.pad(0, 14);
  const age = (await read(game)).age;
  await game.seconds(.65);
  expect((await read(game)).age).toBe(age);
  await game.pad(0, 15);
  await game.pad(0, 15);
  expect((await read(game)).level).toBe(1);
  await game.pad(0, 1);
  for (const slot of [0, 1]) await game.teleport(slot, -27 + (slot ? .7 : -.7), 1, -21.1);
  await game.seconds(5);
  expect((await read(game)).fireworks).toBe(false);
  await game.seconds(5.96);
  expect((await read(game)).fireworks).toBe(true);
  for (const slot of [0, 1]) expect((await game.player(slot)).y).toBeGreaterThan(14);
  await game.screenshot('test-results/magic-wheel.png');
  await game.seconds(3);
  expect(await read(game)).toMatchObject({ fireworks: false, faults: [] });
  game.expectNoErrors();
});

test('one child can follow the forest owl in the rain without needing a second player or a button', async ({ page }) => {
  const game = new Game(page);
  await arrive(game, -9);
  await page.evaluate(() => (window as any).__silly.runtime.debugInfo.weather.age = 100);
  await game.seconds(2);
  const route = (await read(game)).trails[1].route;
  for (const [x, z] of [...route.bugs, ...route.path]) {
    await game.teleport(0, x, 1, z);
    await game.seconds(.62);
  }
  await game.seconds(.32);
  expect((await read(game)).trails[1].done).toBe(true);
  expect(await page.evaluate(() => {
    const api = (window as any).__silly;
    return [api.runtime.debugInfo.weather.phase, api.scene.getObjectByName('Maanpaddenstoelen').visible];
  })).toEqual(['rain', true]);
  await game.screenshot('test-results/magic-forest.png');
  game.expectNoErrors();
});
