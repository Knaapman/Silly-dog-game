import { test, expect } from '@playwright/test';
import { Game } from './game';
import { perches } from '../src/game/lands/wildwood-canopy';

test('Springbos: walk across the suspension bridge, jump and reunite a family together', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(() => !!(window as any).__silly?.world && typeof (window as any).__silly.step === 'function');
  await g.state("g=>g.start('kb1',false,-9)");
  await g.seconds(1.5);
  await g.teleport(0, -11, 7, -18);
  await g.seconds(0.6);
  await g.hold('KeyD', 2.4);
  const mid = await g.player();
  expect(mid.x).toBeGreaterThan(7);
  expect(mid.y).toBeGreaterThan(5);
  expect(mid.y).toBeLessThan(5.85);
  await g.hold('KeyD', 2.46);
  await g.seconds(0.35);
  const nest = await g.player();
  expect(nest.x).toBeGreaterThan(28);
  expect(nest.x).toBeLessThan(33);
  expect(nest.y).toBeGreaterThan(6.3);
  const awake = () =>
    page.evaluate(
      () => (window as any).__silly.scene.getObjectByName('wildwood-owls').children.filter((b: any) => b.userData.awake).length
    );
  expect(await awake()).toBe(0);
  await page.keyboard.down('KeyD');
  await g.tap('Space');
  await g.seconds(0.7);
  await page.keyboard.up('KeyD');
  await g.seconds(0.5);
  expect(await awake()).toBe(1);
  await g.join('kb2');
  for (const [i, p] of perches.entries()) {
    if (i === 0) continue;
    await g.teleport(i % 2, p.x, p.y + 1, p.z);
    await g.seconds(0.55);
  }
  expect(await awake()).toBe(5);
  await g.teleport(1, 30, 7, -18);
  await g.seconds(1.8, true);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('wildwood-crown').visible)).toBe(false);
  const chicks = await page.evaluate(() =>
    (window as any).__silly.scene.getObjectByName('wildwood-owls').children.map((b: any) => b.position.y)
  );
  expect(Math.max(...chicks)).toBeGreaterThan(9);

  g.expectNoErrors();
});

test('one player below the owls keeps the other player’s route solid in both directions', async ({page}) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(() => !!(window as any).__silly?.world && typeof (window as any).__silly.step === 'function');
  await g.state("g=>g.start('kb1',false,-9)");
  await g.seconds(1.5);
  await g.join('kb2');
  await g.teleport(1, 36, 0.8, -23);
  await g.teleport(0, 37, 7, -18);
  await g.seconds(1.5, true);
  expect((await g.player(1)).y).toBeLessThan(2);
  expect((await g.player()).y).toBeGreaterThan(6);
  const solid = async (name: string) => expect(await page.evaluate(name => {
    const m = (window as any).__silly.scene.getObjectByName(name).material;
    return m.opacity === 1 && m.depthWrite && !m.transparent;
  }, name)).toBe(true);
  await solid('wildwood-nest');
  await g.screenshot('test-results/owls.jpg');
  for (const dir of [-1, 1]) {
    await g.teleport(1, 10, 0.8, -18);
    await g.teleport(0, dir < 0 ? 30 : -10, 7, -18 + dir * 1.89);
    await g.seconds(0.7);
    const key = dir < 0 ? 'KeyA' : 'KeyD';
    await page.keyboard.down(key);
    for (let n = 0; n < 24; n++) {
      await g.seconds(0.2, n === 11);
      expect((await g.player()).y).toBeGreaterThan(4.85);
      if (n === 11) {
        await solid('wildwood-rope-bridge');
        await g.screenshot('test-results/crossing.jpg');
      }
    }
    await page.keyboard.up(key);
    const end = await g.player();
    expect(dir < 0 ? end.x < -6 : end.x > 26).toBe(true);
  }
  g.expectNoErrors();
});

test('Springbos: walking diagonally into either ramp rope keeps the player on the slope', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-9)");
  await g.seconds(1.5);
  for (const side of ['KeyA', 'KeyD']) {
    await g.teleport(0, -11, 1, 7);
    await g.seconds(0.6);
    await page.keyboard.down('KeyW');
    await g.seconds(1);
    await g.hold(side, 1.35);
    await page.keyboard.up('KeyW');
    const p = await g.player();
    expect(Math.abs(p.x + 11)).toBeLessThan(2.4);
    expect(p.z).toBeLessThan(-4);
    expect(p.y).toBeGreaterThan(3);
  }
  g.expectNoErrors();
});
