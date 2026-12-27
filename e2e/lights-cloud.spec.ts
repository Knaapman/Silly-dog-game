import { expect, test } from '@playwright/test';
import { Game } from './game';

async function play(g: Game, invite: 'lights' | 'cloud') {
  await g.open(3, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => {
    const s = (window as any).__silly;
    s.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
    s.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state(invite === 'lights' ? "g=>g.start('kb1',false,-9)" : "g=>g.start('kb1',false,-2)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate((id) => {
    const s = (window as any).__silly;
    const event = s.runtime.debugInfo.parkEvents[id];
    const totals = s.playStats.activityRows().find((r: any) => r.key === event.label)?.counts;
    return { phase: event.phase, step: event.step, helpers: [...event.helpers], totals };
  }, invite);
}

async function travel(g: Game, id: number) {
  await g.page.evaluate((next) => (window as any).__silly.useJourney.getState().visit(next), id);
  await g.seconds(0.85);
}

async function stand(g: Game, slot: number, x: number, z: number) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(0.7);
}

test('a solo player calls fireflies and keeps lit lanterns through map travel', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g, 'lights');
  await stand(g, 0, -7, -4);
  expect(await read()).toMatchObject({ phase: 'invited', step: 0 });
  await stand(g, 0, -2, 2);
  await g.tap('KeyR');
  await stand(g, 0, -7, -4);
  expect(await read()).toMatchObject({ phase: 'active', step: 1 });
  await travel(g, -1);
  await travel(g, -9);
  await stand(g, 0, -7, -4);
  expect(await read()).toMatchObject({ step: 1, helpers: [0] });
  await stand(g, 0, 3, -4);
  await stand(g, 0, -2, -8);
  await stand(g, 0, -2, 2);
  expect(await read()).toMatchObject({ phase: 'celebrating', step: 7, totals: { start: 1, finish: 1 } });
  g.expectNoErrors();
});

test('only children who called the fireflies can light a lantern', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g, 'lights');
  await g.join('kb2');
  await stand(g, 0, -2, 1);
  await g.tap('KeyR');
  await stand(g, 1, 3, -4);
  expect(await read()).toMatchObject({ phase: 'active', step: 0, helpers: [0] });
  await stand(g, 1, -6, 1);
  await g.tap('Slash');
  await stand(g, 1, 3, -4);
  await stand(g, 0, -7, -4);
  expect(await read()).toMatchObject({ phase: 'active', step: 5, helpers: [0, 1] });
  await stand(g, 1, -2, -8);
  expect(await read()).toMatchObject({ phase: 'celebrating', totals: { start: 1, finish: 1 } });
  g.expectNoErrors();
});

test('the sleeping cloud waits for a jump on each different pillow, including after a map trip', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g, 'cloud');
  await stand(g, 0, -11, 12);
  expect(await read()).toMatchObject({ phase: 'invited', step: 0 });
  await g.tap('Space');
  await g.seconds(0.5);
  expect((await g.player()).y).toBeGreaterThan(3);
  expect(await read()).toMatchObject({ phase: 'active', step: 2 });
  await travel(g, -1);
  await travel(g, -2);
  await stand(g, 0, -11, 12);
  await g.tap('Space');
  await g.seconds(0.2);
  expect(await read()).toMatchObject({ step: 2 });
  await stand(g, 0, -6.6, 11);
  await g.tap('Space');
  await stand(g, 0, -15.4, 11);
  await g.tap('Space');
  await g.seconds(1.7);
  await stand(g, 0, -11, 14);
  expect(await read()).toMatchObject({ phase: 'celebrating', step: 7, totals: { start: 1, finish: 1 } });
  await g.seconds(3);
  expect((await read()).phase).toBe('cooldown');
  g.expectNoErrors();
});

test('two simultaneous jumps on different clouds count once per colour', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g, 'cloud');
  await g.join('kb2');
  await stand(g, 0, -15.4, 11);
  await stand(g, 1, -6.6, 11);
  await page.keyboard.down('Space');
  await g.tap('Enter');
  await page.keyboard.up('Space');
  await g.seconds(0.15);
  expect(await read()).toMatchObject({ phase: 'active', step: 5, helpers: [0, 1] });
  await stand(g, 1, -11, 12);
  await g.tap('Enter');
  await g.seconds(1.8, true);
  expect(await read()).toMatchObject({ phase: 'celebrating', step: 7, totals: { start: 1, finish: 1 } });
  g.expectNoErrors();
});
