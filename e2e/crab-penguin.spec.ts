import { expect, test } from '@playwright/test';
import { Game } from './game';

async function invite(g: Game, invite: 'crab' | 'penguin') {
  await g.open(1, { on: ['parkEvents'], invite });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state(invite === 'crab' ? "g=>g.start('kb1',false,-7)" : "g=>g.start('kb1',false,-6)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate((id) => {
    const s = (window as any).__silly, e = s.runtime.debugInfo.parkEvents[id];
    const group = s.scene.getObjectByName(id === 'crab' ? 'Krabbenband' : 'IJsfeest');
    return {
      phase: e.phase, helpers: [...e.helpers], step: e.step, visible: !!group?.visible, mounted: !!group,
      rings: group?.children.slice(0, 3).map((child: any) => child.children[3].visible),
      totals: s.playStats.activityRows().find((r: any) => r.key === e.label)?.counts
    };
  }, invite);
}

async function go(g: Game, x: number, z: number, slot = 0) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(0.55);
}

async function roundTrip(g: Game, area: number) {
  for (const id of [-1, area]) {
    await g.page.evaluate(id => (window as any).__silly.useJourney.getState().visit(id), id);
    await g.seconds(0.86);
  }
}

test('children join the crab band separately and can return to play the last shell', async ({ page }) => {
  const g = new Game(page), read = await invite(g, 'crab');
  await go(g, 1, 10.36);
  await g.seconds(1.1);
  expect(await read()).toMatchObject({ phase: 'invited', helpers: [], visible: true });
  await g.tap('KeyR');
  await g.seconds(0.28);
  await g.screenshot('test-results/round-crab.png');
  expect(await read()).toMatchObject({ phase: 'active', step: 2, helpers: [0], rings: [true, false, true] });
  await roundTrip(g, -7);
  expect(await read()).toMatchObject({ step: 2, helpers: [0], totals: { start: 1 } });
  await g.join('kb2');
  await go(g, 4.15, 10, 1);
  expect(await read()).toMatchObject({ step: 2, helpers: [0] });
  await g.tap('Slash');
  expect(await read()).toMatchObject({ step: 6, helpers: [0, 1] });
  await go(g, -2.15, 10);
  expect(await read()).toMatchObject({ phase: 'celebrating', step: 7, totals: { start: 1, finish: 1 } });
  await g.seconds(5.2);
  expect(await read()).toMatchObject({ phase: 'cooldown', mounted: false });
  g.expectNoErrors();
});

test('jump beside the penguins in any order and resume the rescue after map travel', async ({ page }) => {
  const g = new Game(page), read = await invite(g, 'penguin');
  await go(g, -6, 22.15);
  await g.seconds(1.3);
  expect(await read()).toMatchObject({ phase: 'invited', step: 0, visible: true });
  await g.screenshot('test-results/round-penguin.png');
  await g.tap('Space');
  await g.seconds(1.12);
  expect(await read()).toMatchObject({ phase: 'active', step: 2, helpers: [0], rings: [true, false, true] });
  await roundTrip(g, -6);
  expect(await read()).toMatchObject({ phase: 'active', step: 2, rings: [true, false, true] });
  await g.join('kb2');
  await go(g, -9.65, 23.2, 1);
  await g.tap('Enter');
  await g.seconds(0.55);
  expect(await read()).toMatchObject({ phase: 'active', step: 3, helpers: [0, 1] });
  await go(g, -2.35, 23.2);
  await g.tap('Space');
  await g.seconds(1.8, true);
  expect(await read()).toMatchObject({ phase: 'celebrating', rings: [false, false, false], totals: { start: 1, finish: 1 } });
  await g.seconds(3.4);
  expect(await read()).toMatchObject({ phase: 'cooldown', mounted: false });
  g.expectNoErrors();
});

test('one child can play all three parts of the band, including walking off and back onto a played shell', async ({ page }) => {
  const g = new Game(page), read = await invite(g, 'crab');
  await go(g, -2.15, 10);
  await g.tap('KeyR');
  await go(g, -2.15, 12.6);
  await go(g, -2.15, 10);
  expect(await read()).toMatchObject({ phase: 'active', step: 1, helpers: [0] });
  await g.hold('KeyD', 1.22);
  expect(await read()).toMatchObject({ phase: 'celebrating', step: 7, helpers: [0] });
  g.expectNoErrors();
});

test('a solo rescue needs a separate jump by each penguin and finishes with a belly slide', async ({ page }) => {
  const g = new Game(page), read = await invite(g, 'penguin');
  for (const [x, z] of [[-2.35, 23.2], [-9.65, 23.2], [-6, 22.15]]) {
    await go(g, x, z);
    await g.tap('KeyK');
    await g.seconds(1.11);
  }
  await g.seconds(0.65, true);
  expect(await read()).toMatchObject({ phase: 'celebrating', helpers: [0], step: 7 });
  const sliding = await page.evaluate(() => (window as any).__silly.scene.getObjectByName('IJsfeest')
    .children.slice(0, 3).every((friend: any) => friend.children[0].rotation.x > 1 && !friend.children[1].visible));
  expect(sliding).toBe(true);
  g.expectNoErrors();
});
