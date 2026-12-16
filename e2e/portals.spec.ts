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
  return g;
}
test('walk through every window, turn back through its partner, never change the map anchor', async ({ page }) => {
  const g = await park(page);
  for (const gate of gates.filter((d) => d.to !== -1)) {
    await g.teleport(0, gate.x, 1, gate.z + 2.35);
    await g.seconds(0.2);
    await g.seconds(0.45);
    await g.hold('KeyW', 0.49);
    const p = await g.player();
    expect(Math.abs(p.x - gate.exitX), 'arrive ' + gate.to).toBeLessThan(1.2);
    expect(p.z).toBeLessThan(gate.exitZ);
    await g.hold('KeyS', 1.04);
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
  await g.teleport(0, d.x, 1, d.z + 2);
  await g.teleport(1, d.x + 4, 1, d.z + 2);
  await g.seconds(0.4);
  await g.seconds(0.55, true);
  const view = () =>
    page.evaluate(() => {
      const s = (window as any).__silly,
        u = s.scene.getObjectByName('Portal Kermis').getObjectByName('Doorkijk').material.uniforms;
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
test('a locked dream door cannot bypass the six photos', async ({ page }) => {
  const g = await park(page, false);
  const d = gates.find((d) => d.to === -2)!;
  await g.teleport(0, d.x, 1, d.z + 2);
  await g.seconds(0.55);
  await g.hold('KeyW', 0.75);
  const p = await g.player();
  expect(Math.abs(p.x - d.x)).toBeLessThan(1);
  expect(p.z).toBeLessThan(d.z);
  g.expectNoErrors();
});
test('the home tile is personal even when the map is centred on the farm', async ({ page }) => {
  const g = await park(page);
  await g.join('kb2');
  await page.keyboard.press('v');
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
