import { hubX, lift } from '../src/game/sky/state';
import { test, expect, type Page } from '@playwright/test';
import { gates } from '../src/game/lands/gates';
import { Game } from './game';
async function park(page: Page, unlock = true) {
  const g = new Game(page);
  await page.goto('/?test=1');
  await page.waitForFunction(
    () => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && typeof (window as any).__silly?.step === 'function'
  );
  await page.evaluate((unlock) => {
    const s = (window as any).__silly;
    s.useSettings.getState().set({ quality: 'low', buddy: false });
    if (unlock) s.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] });
  }, unlock);
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.teleport(0, lift.x, 1, lift.z + 3.5);
  await g.seconds(0.5, true);
  await g.screenshot('test-results/lift.jpg');
  await g.hold('KeyW', 0.45);
  await g.seconds(0.6, true);
  expect(Math.abs((await g.player()).x - hubX)).toBeLessThan(2);
  await g.screenshot('test-results/hub.jpg');
  return g;
}
test('walk through every window, turn back through its partner, never change the map anchor', async ({ page }) => {
  const g = await park(page);
  for (const gate of gates.filter((d) => d.to !== -1)) {
    await g.teleport(0, gate.x - 1.37, 1, gate.z + 2.35);
    await g.seconds(0.2);
    await g.seconds(0.45);
    await g.hold('KeyW', 0.49);
    const p = await g.player();
    expect(Math.abs(p.x - gate.exitX), 'arrive ' + gate.to).toBeLessThan(1.2);
    expect(p.z).toBeLessThan(gate.exitZ);
    await g.seconds(0.25, true);
    await g.screenshot('test-results/sky' + gate.to + '.jpg');
    await g.hold('KeyS', 0.86);
    const q = await g.player();
    expect(Math.abs(q.x - gate.x), 'return ' + gate.to).toBeLessThan(1.2);
    expect(q.z).toBeGreaterThan(gate.z);
    expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-1);
  }
  g.expectNoErrors();
});
test('a live view, one traveller and one child who keeps playing, with cameras on both', async ({ page }) => {
  const g = await park(page);
  const d = gates.find((d) => d.to === -8)!;
  await g.join('kb2');
  await g.teleport(0, d.x - 1.37, 1, d.z + 2);
  await g.teleport(1, d.x + 4, 1, d.z + 2);
  await g.seconds(0.4);
  await g.seconds(0.55, true);
  const view = () =>
    page.evaluate(() => {
      const s = (window as any).__silly,
        u = s.scene.getObjectByName('Portal Draaimolen').getObjectByName('Doorkijk').material.uniforms;
      return [u.open.value, !!u.picture.value?.isRenderTargetTexture, s.gl.getRenderTarget() === null];
    });
  expect(await view()).toEqual([1, true, true]);
  await g.hold('KeyW', 0.48);
  await g.seconds(0.05, true);
  const [p, q] = await Promise.all([g.player(), g.player(1)]);
  expect(Math.abs(p.x - d.exitX)).toBeLessThan(1);
  expect(Math.abs(q.x - d.x - 4)).toBeLessThan(1);
  const cams = await page.evaluate(() => (window as any).__silly.views.views.list.map((v: any) => v.focus.x));
  expect(cams).toHaveLength(2);
  expect(Math.abs(cams[0] - p.x)).toBeLessThan(4);
  expect(Math.abs(cams[1] - q.x)).toBeLessThan(4);
  await g.hold('KeyS', 0.94);
  await g.seconds(3.35);
  expect(await page.evaluate(() => (window as any).__silly.views.views.split)).toBe(false);
  g.expectNoErrors();
});
test('the lift returns to the village without needing any photos', async ({ page }) => {
  const g = await park(page, false);
  await g.hold('KeyS', 1.25);
  const p = await g.player();
  expect(Math.abs(p.x - lift.x)).toBeLessThan(1);
  expect(p.z).toBeGreaterThan(lift.z);
  g.expectNoErrors();
});
test('the home tile is personal even when the map is centred on the farm', async ({ page }) => {
  const g = await park(page);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=farm]').click();
  await g.seconds(1.2);
  await g.teleport(0, 0, 1, 16);
  await g.teleport(1, -8, 1, 4);
  await g.seconds(0.5);
  await g.hold('KeyR', 0.8);
  await g.seconds(0.35);
  expect((await g.player(0)).z).toBeLessThan(-96);
  expect((await g.player(1)).z).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as any).__silly.useJourney.getState().island)).toBe(-5);
  g.expectNoErrors();
});

test('three gold diamonds, a secret, personal checkpoints and a saved finish', async ({ page }) => {
  const g = await park(page);
  const d = gates.find((k) => k.to === -9)!;
  await g.join('kb2');
  await g.teleport(1, hubX, 1, 1);
  await g.teleport(0, d.x - 1.37, 1, d.z + 2);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.45);
  const land = async (x: number, y: number, z: number) => {
    await g.teleport(0, d.exitX + x, y, z);
    await g.seconds(0.55);
  };
  await land(14, 3.55, -14);
  await land(0, 1, -28);
  await land(5, -3.3, -32);
  expect((await g.player()).z).toBeCloseTo(-28, 0);
  expect((await g.player(1)).x).toBeCloseTo(hubX, 0);
  await land(-14, 3.55, -42);
  await land(-21, 2, -42);
  await land(0, 1, -56);
  await land(14, 3.55, -70);
  await land(0, 1, -83);
  await expect(page.getByTestId('sky-run-0').getByLabel('3 van 3 sterren')).toBeVisible();
  await expect(page.getByTestId('sky-crown-0')).toHaveCount(0);
  await expect(page.locator('[data-player-cue="0"][data-action=replay]')).toContainText('Opnieuw');
  await g.hold('KeyR', 0.28);
  await g.seconds(0.1);
  expect((await g.player()).z).toBeCloseTo(-83, 0);
  await g.hold('KeyR', 0.95);
  await g.seconds(0.5);
  expect((await g.player()).z).toBeCloseTo(0.35, 0);
  expect((await g.player(1)).x).toBeCloseTo(hubX, 0);
  const state = () => page.evaluate(() => (window as any).__silly.useSky.getState());
  expect((await state()).slots[0]).toMatchObject({ checkpoint: 0, retries: 0, mask: 0, secret: false, finished: false });
  expect((await state()).best[-9]).toBe(3);
  await land(14, 3.55, -14);
  await land(0, 1, -28);
  await land(-14, 3.55, -42);
  await land(-21, 2, -42);
  await land(0, 1, -56);
  await land(14, 3.55, -70);
  await land(0, 1, -83);
  await expect(page.getByTestId('sky-crown-0')).toBeVisible();
  expect((await state()).crowns).toEqual([-9]);
  const counts = await page.evaluate(() => (window as any).__silly.playStats.activityRows()
    .find((r: { key: string }) => r.key === 'Boomtoppen 1').counts);
  expect(counts).toMatchObject({ start: 2, finish: 2, star3: 2, clean: 1, crown: 1, replay: 1, retry: 1 });
  expect(counts.leave).toBeUndefined();
  await g.screenshot('test-results/sky-crown.jpg');
  await g.hold('KeyA', 0.34);
  await g.hold('KeyW', 0.35);
  // The other player is parked at the landing spot. Arrive beside them.
  expect((await g.player()).x).toBeCloseTo(hubX - 1.65, 1);
  expect((await g.player(1)).x).toBeCloseTo(hubX, 0);
  await g.seconds(0.5, true);
  await expect(page.getByTestId('sky-best').first().getByLabel('Boomtoppen').getByLabel('Niveau 1, drie sterren en een kroon')).toBeAttached();
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await expect(page.locator('[data-quest=lift]')).toContainText('1/12 levels · 3/36 sterren');
  await expect(page.locator('[data-quest=lift]')).toContainText('1/12 kronen');
  await g.screenshot('test-results/sky-atlas.jpg');
  g.expectNoErrors();
});

test('shared camera waits for both players and requires a fresh hold to replay together', async ({ page }) => {
  const g = await park(page);
  const gate = gates.find((k) => k.to === -9)!;
  await g.join('kb2');
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ split: false }));
  for (const z of [0, -28, -56]) {
    await g.teleport(0, gate.exitX - 1, 1, z);
    await g.teleport(1, gate.exitX + 1, 1, z);
    await g.seconds(0.65);
  }
  await g.teleport(0, gate.exitX - 1, 1, -83);
  await g.seconds(0.6);
  await expect(page.getByTestId('sky-run-0').getByLabel('1 van 3 sterren')).toBeVisible();
  await expect(page.locator('[data-action=replay]')).toHaveCount(0);
  await page.keyboard.down('KeyR');
  await g.seconds(0.95);
  expect((await g.player(1)).z).toBeCloseTo(-56, 0);
  await g.teleport(1, gate.exitX + 1, 1, -83);
  await g.seconds(1.2);
  await page.keyboard.up('KeyR');
  await g.seconds(0.1);
  await expect(page.locator('[data-action=replay]')).toHaveCount(2);
  await g.screenshot('test-results/sky-together.jpg');
  await g.hold('Slash', 0.95);
  await g.seconds(0.5);
  for (const slot of [0, 1]) expect((await g.player(slot)).z).toBeCloseTo(0.35, 0);
  g.expectNoErrors();
});

test('high tide, a runaway cart and a rotating hand send the player back safely', async ({ page }) => {
  const g = await park(page);
  for (const [id, x, z, wait] of [
    [-7, 0, -8, 8],
    [-5, -1.6, -9, 4],
    [-8, -0.4, -19, 5.3]
  ]) {
    const d = gates.find((k) => k.to === id)!;
    await g.teleport(0, d.x - 1.37, 1, d.z + 2);
    await g.seconds(0.35);
    await g.hold('KeyW', 0.46);
    await g.teleport(0, d.exitX + x, 1, z);
    await g.seconds(wait);
    const p = await g.player();
    expect(p.x).toBeCloseTo(d.exitX - 0.92, 0);
    expect(p.z).toBeCloseTo(0, 0);
    expect(p.y).toBeGreaterThan(0);
  }
  g.expectNoErrors();
});
