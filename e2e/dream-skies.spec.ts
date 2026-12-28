import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Dromenland: walk the rainbow, light the constellation together', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.state("g=>g.start('kb1',false,-1)");
  await game.seconds(0.55);
  await game.join('kb2');
  await page.evaluate(() => (window as any).__silly.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] }));
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=moon]').click();
  await game.seconds(1.2);

  await game.teleport(0, -34, 1, -5);
  await game.seconds(0.5);
  await game.hold('KeyW', 3.65);
  await game.seconds(0.35);
  const courtyard = await game.player(0);
  expect(courtyard.z).toBeLessThan(-27);
  expect(courtyard.y).toBeGreaterThan(6);

  await game.teleport(0, 27, 10, 44);
  await game.seconds(0.65);
  expect((await game.player(0)).y).toBeGreaterThan(9);
  for (const [x, z, u, v] of [
    [12, -24, 48, -39],
    [20, -28, 37, -43],
    [27, -27, 44, -27],
    [34, -32, 45, -20]
  ]) {
    await game.teleport(0, x, 1, z);
    await game.teleport(1, u, 1, v);
    await game.seconds(0.4);
  }
  await game.seconds(0.9);
  const constellation = await page.evaluate(() => {
    const lines = (window as any).__silly.scene.getObjectByName('Sterrenlijnen');
    return { height: lines.position.y, count: lines.children.filter((line: any) => line.visible).length };
  });
  expect(constellation.count).toBe(7);
  expect(constellation.height).toBeGreaterThan(2);

  game.expectNoErrors();
});

for (const kind of ['Droomwalvis', 'Droomhaas']) {
  test(kind + ' • run in, jump, steer together, land, relaunch and hand over', async ({ page }) => {
    const g = new Game(page);
    await g.open();
    await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
    await page.evaluate(() => (window as any).__silly.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] }));
    await g.state("g=>g.start('kb1',false,-2)");
    await g.seconds(1);
    await g.join('kb2');
    await page.locator('[title="Sound off"]').click();
    const info = () =>
      page.evaluate((kind) => {
        const obj = (window as any).__silly.scene.getObjectByName(kind);
        return { ...obj.userData, x: obj.position.x, y: obj.position.y, z: obj.position.z };
      }, kind);
    const keys = async (down: boolean, ...codes: string[]) => {
      for (const key of codes) await (down ? page.keyboard.down(key) : page.keyboard.up(key));
    };
    const hare = kind === 'Droomhaas';
    if (hare) {
      await keys(true, 'KeyA', 'ArrowLeft');
      await g.seconds(3.46);
      await keys(false, 'KeyA', 'ArrowLeft');
      await g.seconds(0.35);
    }
    const walk = hare ? ['KeyS', 'ArrowDown'] : ['KeyW', 'ArrowUp'];
    await keys(true, ...walk);
    await g.seconds(hare ? 1.34 : 0.47);
    expect((await info()).riders).toBe(0);
    await keys(true, 'Space', 'Enter');
    await g.seconds(0.72);
    await keys(false, ...walk);
    await g.seconds(0.4);
    expect(await info()).toMatchObject({ driver: 0, riders: 2 });
    await keys(true, 'KeyD', 'ArrowLeft');
    const before = await info();
    await g.seconds(1.25);
    await keys(false, 'Space', 'Enter', 'KeyD', 'ArrowLeft');
    const high = await info();
    expect(high.x).toBeGreaterThan(before.x + 8);
    expect(high.y).toBeGreaterThan(before.y + 5);
    await g.seconds(4.8);
    expect(await info()).toMatchObject({ landed: true, riders: 2 });
    await g.hold('Space', 1.25);
    expect((await info()).y).toBeGreaterThan(7);
    await g.tap('KeyE');
    expect(await info()).toMatchObject({ driver: 1, riders: 1 });
    await keys(true, 'ArrowUp', 'KeyS');
    await g.seconds(2);
    await keys(false, 'ArrowUp', 'KeyS');
    expect((await info()).z).toBeLessThan(high.z - 14);
    expect((await g.player(0)).launched).toBe(false);
    await expect(page.getByTestId('split-frames')).toBeVisible();
    await g.tap('ShiftRight');
    await g.seconds(1.45);
    expect((await g.player(1)).launched).toBe(false);
    expect((await info()).riders).toBe(0);
    await g.hold('Enter', 1.45);
    expect(await info()).toMatchObject({ driver: 1, riders: 1, landed: false });
    g.expectNoErrors();
  });
}

test('HORI and Stadia share a whale, shower a star and land on the castle with the keyboard players', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    const w = window as any;
    w.__addPad(0, '', 'HORIPAD S');
    w.__addPad(1, 'standard', 'Stadia Controller');
    w.__silly.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
    w.__silly.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state("g=>g.start('pad0',false,-2)");
  await g.seconds(1);
  await g.join('pad1');
  await g.join('kb1');
  await g.join('kb2');
  const drive = async (x: number, z: number, sec: number) => {
    await page.evaluate(
      ([x, z]) => {
        const w = window as any;
        w.__pads[0].axes[0] = x;
        w.__pads[0].axes[1] = z;
      },
      [x, z]
    );
    await g.seconds(sec);
  };
  await page.keyboard.down('KeyW');
  await page.keyboard.down('ArrowUp');
  await page.evaluate(() => {
    (window as any).__pads[1].axes[1] = -1;
  });
  await drive(0, -1, 0.58);
  await page.keyboard.down('Space');
  await page.keyboard.down('Enter');
  await page.evaluate(() => {
    const w = window as any;
    w.__press(0, 2, true);
    w.__press(1, 0, true);
  });
  await drive(0, -1, 1);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('Space');
  await page.keyboard.up('Enter');
  await page.evaluate(() => {
    const w = window as any;
    w.__pads[1].axes[1] = 0;
    w.__press(1, 0, false);
  });
  const whale = () =>
    page.evaluate(() => {
      const w = (window as any).__silly.scene.getObjectByName('Droomwalvis');
      return { ...w.userData, x: w.position.x, z: w.position.z };
    });
  expect(await whale()).toMatchObject({ driver: 0, riders: 4 });
  await drive(1, 0, 1.25);
  await drive(0, -1, (24 + (await whale()).z) / 9.6);
  await drive(0, 0, 0.4);
  await g.pad(1, 3);
  await g.seconds(0.25);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Grote Beer').children[0].scale.x)).toBeGreaterThan(2);
  await drive(-1, 0, (34 + (await whale()).x) / 9.6);
  await drive(0, -1, (35 + (await whale()).z) / 9.6);
  await page.evaluate(() => (window as any).__press(0, 2, false));
  await drive(0, 0, 3.8);
  expect(await whale()).toMatchObject({ landed: true, riders: 4 });
  await g.pad(0, 1);
  expect((await whale()).driver).toBe(1);
  await g.pad(1, 1);
  await g.seconds(1.4);
  for (const slot of [0, 1]) {
    const p = await g.player(slot);
    expect(p.y).toBeCloseTo(6.5, 0);
    expect(Math.hypot(p.x + 34, p.z + 35)).toBeLessThan(5.4);
  }
  expect(await whale()).toMatchObject({ driver: 2, riders: 2 });
  g.expectNoErrors();
});
