import { expect, test } from '@playwright/test';
import { Game } from './game';

async function play(g: Game) {
  await g.open();
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.page.locator('[title="Sound off"]').click();
  return () => g.page.evaluate(() => (window as any).__silly.scene.getObjectByName('Samen op avontuur')?.userData);
}
async function openCards(g: Game) {
  await g.page.keyboard.press('v');
  await g.page.locator('[data-place=quests]').click();
  await expect(g.page.locator('[data-quest=lift]')).toHaveAttribute('data-focus', 'true');
}
async function choose(g: Game, name: string) {
  await openCards(g);
  await g.page.locator('[data-quest=' + name + ']').click();
  await g.seconds(.85);
}
async function travel(g: Game, id: number) {
  await g.page.evaluate(next => (window as any).__silly.useJourney.getState().visit(next), id);
  await g.seconds(.85);
}
async function stand(g: Game, x: number, z: number, slot = 0) {
  await g.teleport(slot, x, 1, z);
  await g.seconds(.7);
}

test('the farm star never steals a berry jump, even when returning to Bear after joining the flock', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g);
  await choose(g, 'story1');
  await stand(g, -8.5, 21);
  await g.tap('KeyR');
  await travel(g, -5);
  const race = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Hooibaalsprint').getObjectByName('Sprint 0').userData);
  await stand(g, -7.5, .5);
  expect(await race()).toMatchObject({ invited: true, next: 0 });
  await g.tap('Space');
  await stand(g, -9, 14);
  await g.tap('Space');
  await g.seconds(.25);
  expect(await read()).toMatchObject({ stage: 1, mask: 1 });
  await stand(g, -7.5, .5);
  await g.tap('KeyR');
  expect(await race()).toMatchObject({ invited: false, next: 1 });
  await stand(g, -5, 17);
  await g.tap('Space');
  await g.seconds(.25);
  expect(await read()).toMatchObject({ stage: 1, mask: 3 });
  expect((await race()).next).toBe(0);
  g.expectNoErrors();
});

test('a solo birthday party keeps picked berries through pauses, celebrates and replays', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g);
  expect(await read()).toBeUndefined();
  await openCards(g);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-quest=story1]')).toHaveAttribute('data-focus', 'true');
  await page.keyboard.press('Space');
  await g.seconds(.85);
  await stand(g, -8.5, 21);
  expect(await read()).toMatchObject({ id: 'story1', stage: 0 });
  await g.tap('KeyR');
  await expect.poll(read).toMatchObject({ stage: 1, mask: 0 });
  await travel(g, -5);
  await stand(g, -5, 17);
  expect(await read()).toMatchObject({ stage: 1, mask: 0 });
  await g.tap('Space');
  await g.seconds(.25);
  await expect.poll(read).toMatchObject({ stage: 1, mask: 2 });
  await choose(g, 'pause');
  expect(await read()).toBeUndefined();
  await travel(g, -9);
  await choose(g, 'story1');
  expect(await read()).toMatchObject({ stage: 1, mask: 2 });
  for (const x of [-9, -1]) {
    await stand(g, x, 14);
    await g.tap('Space');
    await g.seconds(.25);
  }
  await expect.poll(read).toMatchObject({ stage: 2 });
  await travel(g, -1);
  await stand(g, -7.2, 22.15);
  await g.tap('KeyR');
  await expect.poll(read).toMatchObject({ done: true });
  expect(await page.evaluate(() => (window as any).__silly.useClub.getState().cabinet)).toContain('story1');
  await g.seconds(.39, true);
  await g.screenshot('test-results/update-story.png');
  await g.seconds(7.5);
  await expect.poll(read).toBeUndefined();
  await choose(g, 'story1');
  expect(await read()).toMatchObject({ stage: 0, done: false });
  await openCards(g);
  await expect(page.locator('[data-quest=club]')).toContainText('1/5 bekers');
  g.expectNoErrors();
});

test('two children can share the kite, collect different bows, run the course in order and launch', async ({ page }) => {
  const g = new Game(page);
  const read = await play(g);
  await choose(g, 'story2');
  await stand(g, 4, 16);
  await g.tap('KeyR');
  expect(await read()).toMatchObject({ stage: 0 });
  await g.tap('KeyQ');
  await expect.poll(read).toMatchObject({ id: 'story2', stage: 1 });
  await travel(g, -9);
  await stand(g, 12, 17);
  expect(await read()).toMatchObject({ stage: 1, mask: 0 });
  await stand(g, 17, 10);
  await g.join('kb2');
  await stand(g, 9, 10, 1);
  await expect.poll(read).toMatchObject({ stage: 1, mask: 5 });
  await travel(g, -7);
  await travel(g, -9);
  await stand(g, 13, 14);
  await expect.poll(read).toMatchObject({ stage: 2 });
  await travel(g, -7);
  await stand(g, 9, 18);
  expect(await read()).toMatchObject({ stage: 2, mask: 0 });
  await stand(g, 4, 18, 1);
  await expect.poll(read).toMatchObject({ stage: 2, mask: 3 });
  await stand(g, 14, 18, 1);
  await expect.poll(read).toMatchObject({ stage: 3, done: false });
  await g.tap('Enter');
  await g.seconds(1.7, true);
  await expect.poll(read).toMatchObject({ done: true });
  expect(await page.evaluate(() => (window as any).__silly.useClub.getState().cabinet)).toContain('story2');
  g.expectNoErrors();
});

test('controller reaches a story and can pause it without touching the map', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    (window as any).__addPad(0);
    (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state("g=>g.start('pad0',false,-1)");
  await g.seconds(1.2);
  const cards = async () => {
    await g.pad(0, 6);
    await g.pad(0, 14);
    await expect(page.locator('[data-place=quests]')).toHaveAttribute('data-focus', 'true');
    await g.pad(0, 0);
  };
  await cards();
  await g.pad(0, 13);
  await g.pad(0, 15);
  await expect(page.locator('[data-quest=story2]')).toHaveAttribute('data-focus', 'true');
  await g.pad(0, 0);
  await g.seconds(.65);
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-3);
  await cards();
  await g.pad(0, 14);
  await expect(page.locator('[data-quest=pause]')).toHaveAttribute('data-focus', 'true');
  await g.pad(0, 0);
  await g.seconds(.35);
  expect(await page.evaluate(() => !!(window as any).__silly.scene.getObjectByName('Samen op avontuur'))).toBe(false);
  g.expectNoErrors();
});

test.describe('touch', () => {
  test.use({ hasTouch: true });
  test('portrait atlas retains all adventures and the club entrance', async ({ page }) => {
    const g = new Game(page);
    await play(g);
    await page.setViewportSize({ width: 390, height: 844 });
    await openCards(g);
    await expect(page.locator('[data-quest]')).toHaveCount(7);
    const club = page.locator('[data-quest=club]');
    await expect(club).toContainText('0/5 bekers');
    await expect(club).toBeInViewport({ ratio: 1 });
    await club.tap();
    await g.seconds(.6);
    expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().arrival)).toBe('club');
    g.expectNoErrors();
  });
});
