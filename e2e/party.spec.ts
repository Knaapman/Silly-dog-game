import { expect, test } from '@playwright/test';
import { Game } from './game';

type Party = 'ice' | 'hat';
async function invite(g: Game, invite: Party) {
  await g.open(1, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1.35);
  expect((await status(g, invite)).phase).toBe('invited');
}
async function status(g: Game, id: Party) {
  return g.page.evaluate(id => {
    const e = (window as any).__silly.runtime.debugInfo.parkEvents[id];
    return { phase: e.phase, step: e.step, helpers: [...e.helpers] };
  }, id);
}
async function visit(g: Game, x: number, z: number, slot = 0, seconds = 0.4) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(seconds);
}

test('chase the hat solo, pick it up at the last stop and bring it back to Grandpa', async ({ page }) => {
  const g = new Game(page);
  await invite(g, 'hat');
  await visit(g, -15, -3.4, 0, 1.3);
  expect(await status(g, 'hat')).toMatchObject({ phase: 'active', step: 1 });
  await visit(g, -10, 1, 0, 1.3);
  await visit(g, -6, 6.2);
  expect((await status(g, 'hat')).step).toBe(2);
  await g.tap('KeyQ');
  await g.seconds(0.2);
  expect((await status(g, 'hat')).step).toBe(3);
  await visit(g, -16, -7.5);
  expect((await status(g, 'hat')).phase).toBe('celebrating');
  await g.seconds(1, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Waterpret').children[0].position.y)).toBeGreaterThan(4);
  await g.seconds(4);
  expect((await status(g, 'hat')).phase).toBe('cooldown');
  g.expectNoErrors();
});

test('a second child can recover the hat after the first carrier leaves', async ({ page }) => {
  const g = new Game(page);
  await invite(g, 'hat');
  await g.join('kb2');
  await visit(g, -15, -3.4, 1, 1.3);
  await visit(g, -10, 1, 1, 1.3);
  await visit(g, -6, 6.2, 1);
  await g.tap('ControlRight');
  expect((await status(g, 'hat')).step).toBe(3);
  await g.state('g=>g.leave(1)');
  await visit(g, -6, 6.2);
  expect((await status(g, 'hat')).step).toBe(2);
  await g.tap('KeyQ');
  await visit(g, -16, -7.5);
  expect((await status(g, 'hat')).phase).toBe('celebrating');
  g.expectNoErrors();
});

test('try the wrong flavour, add the missing scoop, then serve all three neighbours together', async ({ page }) => {
  const g = new Game(page);
  await invite(g, 'ice');
  await g.join('kb2');
  await visit(g, -5.5, 10.1);
  await visit(g, -1.82, 10.25);
  await visit(g, 1.44, 14.7);
  expect(await status(g, 'ice')).toMatchObject({ phase: 'active', step: 0 });
  await visit(g, 1.44, 8.4);
  await visit(g, 1.44, 14.7);
  expect((await status(g, 'ice')).step).toBe(2);
  await visit(g, -5.5, 10.1, 1);
  await visit(g, -1.82, 10.25, 1);
  await visit(g, -1.82, 14.7, 1);
  expect((await status(g, 'ice')).step).toBe(3);
  await visit(g, -5.5, 10.1);
  await visit(g, 4.5, 10.3);
  await visit(g, 4.5, 14.7);
  await g.seconds(0.32, true);
  expect(await status(g, 'ice')).toMatchObject({ phase: 'celebrating', helpers: [0, 1] });
  const party = () => page.evaluate(() => {
    const scene = (window as any).__silly.scene;
    const foam = scene.getObjectByName('IJssnorren');
    return [scene.getObjectByName('Reuzenijsje').visible, foam.visible && foam.children.filter((m: any) => m.visible).length];
  });
  expect(await party()).toEqual([true, 2]);
  await g.seconds(5);
  expect(await party()).toEqual([false, false]);
  await visit(g, -5.5, 10.1);
  await visit(g, 7, 10.8);
  expect(await page.evaluate(() => (window as any).__silly.useBook.getState().personal[0])).toEqual(expect.arrayContaining(['ice', 'visitor']));
  g.expectNoErrors();
});

test('a solo player can finish the ice party after travelling away and coming back', async ({ page }) => {
  const g = new Game(page);
  await invite(g, 'ice');
  for (const [x, z] of [[4.5, 10.3], [1.44, 8.4], [-1.82, 10.25]]) {
    await visit(g, -5.5, 10.1);
    await visit(g, x, z);
    await visit(g, x, 14.7);
    if (x === 4.5) {
      for (const id of [-4, -1]) {
        await page.evaluate(id => (window as any).__silly.useJourney.getState().visit(id), id);
        await g.seconds(0.7);
        expect(await status(g, 'ice')).toMatchObject({ phase: 'active', step: 4 });
      }
    }
  }
  expect(await status(g, 'ice')).toMatchObject({ phase: 'celebrating', helpers: [0] });
  g.expectNoErrors();
});
