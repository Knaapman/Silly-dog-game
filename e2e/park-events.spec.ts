import { expect, test } from '@playwright/test';
import { Game } from './game';

async function play(g: Game, invite = '') {
  await g.open(7, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  await g.teleport(0, 2, 1, 10);
  await g.seconds(0.5);
}

const status = (g: Game) => g.page.evaluate(() => {
  const s = (window as any).__silly;
  const { dino, chick } = s.runtime.debugInfo.parkEvents;
  return {
    dino: dino.phase, chick: chick.phase, age: dino.age, helpers: [...dino.helpers],
    split: s.views.views.split,
    totals: s.playStats.activityRows().filter((r: any) => r.key.startsWith('Verrassing · ')).map((r: any) => r.counts)
  };
});

test('the first invitation waits for play time and two children can lead different animals in split screen', async ({ page }) => {
  const g = new Game(page);
  await play(g);
  await g.seconds(26);
  expect((await status(g)).dino).toBe('idle');
  await g.state('g=>g.setMenuOpen(true)');
  await g.seconds(4);
  expect((await status(g)).dino).toBe('idle');
  await g.state('g=>g.setMenuOpen(false)');
  await g.seconds(3.2);
  expect(await status(g)).toMatchObject({ dino: 'invited', totals: [] });
  await g.tap('KeyR');
  expect(await status(g)).toMatchObject({ dino: 'active', helpers: [0] });
  await g.join('kb2');
  // Farm coordinates relative to the Dino Valley map origin.
  await g.teleport(1, 116, 1, 116);
  await g.seconds(1.2);
  expect((await status(g)).split).toBe(true);
  for (let i = 0; i < 16 && (await status(g)).chick === 'idle'; i++) await g.seconds(10);
  expect((await status(g)).chick).toBe('invited');
  await g.tap('Slash');
  expect(await status(g)).toMatchObject({ dino: 'active', chick: 'active', totals: [{ start: 1 }, { start: 1 }] });
  await g.teleport(1, 110, 1, 104);
  await g.seconds(0.5);
  expect(await status(g)).toMatchObject({ dino: 'active', chick: 'celebrating' });
  await g.teleport(0, 8, 1, 28);
  await g.seconds(0.6, true);
  expect(await status(g)).toMatchObject({ dino: 'celebrating', totals: [{ start: 1, finish: 1 }, { start: 1, finish: 1 }] });
  g.expectNoErrors();
});

test('map travel keeps one rescue, opting out cancels it and leaves the original ice postcard available', async ({ page }) => {
  const g = new Game(page);
  await play(g, 'dino');
  await g.tap('KeyR');
  expect((await status(g)).dino).toBe('active');
  for (const id of [-1, -4]) {
    await page.evaluate(id => (window as any).__silly.useJourney.getState().visit(id), id);
    await g.seconds(0.75);
    expect(await status(g)).toMatchObject({ dino: 'active', totals: [{ start: 1 }] });
  }
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ surprises: false }));
  await g.seconds(0.25);
  expect(await status(g)).toMatchObject({ dino: 'idle', helpers: [], totals: [{ start: 1, leave: 1 }] });
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useJourney.getState().visit(-1);
    s.useBook.setState({ target: 'ice', owner: 0 });
  });
  await g.seconds(0.75);
  await g.teleport(0, -5.5, 1, 10.1);
  await g.seconds(0.45);
  expect(await page.evaluate(() => (window as any).__silly.useBook.getState().personal[0])).toContain('ice');
  await g.state('g=>g.resetPark()');
  await g.seconds(0.4);
  expect((await status(g)).totals).toEqual([{ start: 1, leave: 1 }]);
  g.expectNoErrors();
});

test('a sprint or playground game only excludes its own participants', async ({ page }) => {
  const g = new Game(page);
  await play(g, 'dino');
  await g.join('kb2');
  await g.teleport(0, 9, 1, 3);
  await g.seconds(0.7);
  await g.tap('KeyR');
  await g.teleport(0, 2, 1, 10);
  await g.teleport(1, 4, 1, 10);
  await g.seconds(0.6);
  await g.tap('KeyR');
  expect((await status(g)).dino).toBe('invited');
  await g.tap('Slash');
  expect(await status(g)).toMatchObject({ dino: 'active', helpers: [1] });
  await g.state('g=>g.leave(1)');
  await g.seconds(0.2);
  expect((await status(g)).helpers).toEqual([]);
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-1));
  await g.seconds(1);
  const eligible = () => page.evaluate(() => {
    const r = (window as any).__silly.runtime;
    return r.debugInfo.parkEvents.hat.can(r.players.get(0));
  });
  expect(await eligible()).toBe(true);
  await g.teleport(0, 36, 1, 22);
  await g.seconds(0.5);
  await g.tap('KeyR');
  await g.seconds(0.2);
  expect(await eligible()).toBe(false);
  await g.teleport(0, 0, 1, 4);
  await g.seconds(0.3);
  expect(await eligible()).toBe(true);
  g.expectNoErrors();
});
