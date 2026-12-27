import { expect, test } from '@playwright/test';
import { Game } from './game';

async function arrive(g: Game) {
  await g.open(3, { on: ['parkEvents'], invite: 'balloons' });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-8)");
  await g.seconds(1.2);
}

function read(g: Game) {
  return g.page.evaluate(() => {
    const api = (window as any).__silly;
    const e = api.runtime.debugInfo.parkEvents.balloons;
    const dog = api.scene.getObjectByName('Ballonhond');
    const row = api.playStats.activityRows().find((r: any) => r.key === e.label);
    return { phase: e.phase, step: e.step, helpers: [...e.helpers].sort(), y: dog?.position.y, size: dog?.scale.x, counts: row?.counts };
  });
}

test('four jumps inflate and release a balloon dog, including after a map trip', async ({ page }) => {
  const g = new Game(page);
  await arrive(g);
  await g.teleport(0, 6, 1, 8);
  await g.seconds(0.7);
  const initial = await read(g);
  expect(initial.phase).toBe('invited');
  expect(initial.counts).toBeUndefined();
  await g.tap('Space');
  await g.seconds(1.2);
  expect(await read(g)).toMatchObject({ phase: 'active', step: 1, counts: { start: 1 } });
  expect((await read(g)).size).toBeGreaterThan(initial.size);
  for (const id of [-1, -8]) {
    await page.evaluate(id => (window as any).__silly.useJourney.getState().visit(id), id);
    await g.seconds(0.8);
    expect((await read(g)).step).toBe(1);
  }
  await g.teleport(0, 6, 1, 8);
  await g.seconds(0.6);
  for (let n = 2; n <= 4; n++) {
    await g.tap('Space');
    await g.seconds(1.2);
    expect((await read(g)).step).toBe(n);
  }
  await g.seconds(2.04, true);
  expect(await read(g)).toMatchObject({ phase: 'celebrating', helpers: [0], counts: { start: 1, finish: 1 } });
  expect((await read(g)).y).toBeGreaterThan(0.78);
  await g.screenshot('test-results/round-balloons.png');
  await g.seconds(3.4);
  expect((await read(g)).phase).toBe('cooldown');
  expect((await read(g)).size).toBeUndefined();
  g.expectNoErrors();
});

test('two children jump together on the pump, with one shared finish', async ({ page }) => {
  const g = new Game(page);
  await arrive(g);
  await g.join('kb2');
  await g.teleport(0, 5.15, 1, 8);
  await g.teleport(1, 6.85, 1, 8);
  await g.seconds(0.6);
  for (let pair = 1; pair <= 2; pair++) {
    await page.keyboard.down('Space');
    await page.keyboard.down('Enter');
    await g.seconds(0.1);
    await page.keyboard.up('Space');
    await page.keyboard.up('Enter');
    if (pair === 1) {
      // The first player stays in the air longer. This still counts as a
      // single landing, independently of the second player's jump.
      await g.seconds(0.13);
      await g.tap('Space');
      await g.seconds(1.2);
    } else await g.seconds(1.08);
    expect((await read(g)).step).toBe(2 * pair);
  }
  expect(await read(g)).toMatchObject({ phase: 'celebrating', helpers: [0, 1], counts: { start: 1, finish: 1 } });
  g.expectNoErrors();
});
