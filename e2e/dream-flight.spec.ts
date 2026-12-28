import { test, expect } from '@playwright/test';
import { Game } from './game';
import { meadow, nests, roost } from '../src/game/village/dream-flight';

test('Dromenland: a deliberate held jump takes off, siblings share drifting nests and reunite the flock', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(
    () => typeof (window as any).__silly?.step === 'function' && !!(window as any).__silly?.scene?.getObjectByName('World De buurt')
  );
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
    s.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state("g=>g.start('kb1',false,-2)");
  await g.seconds(1.2);
  await g.join('kb2');
  await g.teleport(0, meadow.x, 1, meadow.z);
  await g.teleport(1, meadow.x - 2, 1, meadow.z);
  await g.seconds(0.85);
  expect((await g.player(0)).y).toBeLessThan(1);
  await g.hold('Space', 2.4);
  expect((await g.player(0)).y).toBeGreaterThan(9);
  expect((await g.player(1)).y).toBeLessThan(1);
  await g.seconds(1.84);
  expect((await g.player(0)).y).toBeLessThan(1);

  // Use each moving bird as the landing mark, then release the stick and
  // check that the deck carries the animal instead of sliding out from under it.
  for (const [i, n] of nests.entries()) {
    const slot = i % 2;
    const x = await page.evaluate((i) => (window as any).__silly.scene.getObjectByName('Sterrenkuikens').children[i].position.x, i);
    await g.teleport(slot, x, n.y + 1.01, n.z);
    await g.seconds(0.79);
    expect((await g.player(slot)).y).toBeGreaterThan(n.y + 0.2);
    const owner = await page.evaluate((i) => (window as any).__silly.scene.getObjectByName('Sterrenkuikens').userData.owners[i], i);
    expect(owner).toBe(slot);
  }
  await g.teleport(0, roost.x, roost.y + 1, roost.z);
  await g.seconds(0.84, true);
  expect(
    await page.evaluate(() => Number.isFinite((window as any).__silly.scene.getObjectByName('Sterrenkuikens').userData.finished))
  ).toBe(true);
  g.expectNoErrors();
});

test('fly the whale to a moving nest, get off for the chick and continue under your own wings', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const api = (window as any).__silly;
    api.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
    api.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state("g=>g.start('kb1',false,-2)");
  await g.seconds(1);
  await page.locator('[title="Sound off"]').click();
  const whale = () =>
    page.evaluate(() => {
      const w = (window as any).__silly.scene.getObjectByName('Droomwalvis');
      return { ...w.userData, x: w.position.x, z: w.position.z };
    });
  await page.keyboard.down('KeyW');
  await g.seconds(0.49);
  await page.keyboard.down('Space');
  await g.seconds(0.93);
  await page.keyboard.up('KeyW');
  expect((await whale()).riders).toBe(1);
  await g.hold('KeyD', nests[0].x / 9.6);
  await g.hold('KeyW', ((await whale()).z - nests[0].z) / 9.6);
  await page.keyboard.up('Space');
  await g.seconds(3.7);
  expect(await whale()).toMatchObject({ landed: true, riders: 1 });
  await g.tap('KeyE');
  await g.seconds(1.05);
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Sterrenkuikens').userData.owners[0])).toBe(0);
  await g.hold('KeyD', 0.67);
  await g.seconds(1.2);
  await g.hold('Space', 2.4);
  expect((await whale()).riders).toBe(0);
  expect((await g.player()).y).toBeGreaterThan(9);
  g.expectNoErrors();
});

test('fly alongside both little hares, then call to zoom away together', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const api = (window as any).__silly;
    api.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
    api.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.state("g=>g.start('kb1',false,-2)");
  await g.seconds(1);
  await page.locator('[title="Sound off"]').click();
  await g.hold('KeyA', 3.46);
  await g.seconds(0.3);
  await page.keyboard.down('KeyS');
  await g.seconds(1.38);
  await page.keyboard.down('Space');
  await g.seconds(0.53);
  await page.keyboard.up('KeyS');
  await g.seconds(0.81);
  await page.keyboard.up('Space');
  const hare = () =>
    page.evaluate(() => {
      const h = (window as any).__silly.scene.getObjectByName('Droomhaas');
      return { ...h.userData, x: h.position.x, y: h.position.y, z: h.position.z };
    });
  expect((await hare()).riders).toBe(1);
  for (let i = 0; i < 42; i++) {
    const h = await hare();
    if (h.friends === 2) break;
    if (h.y < 8.4) await g.hold('Space', 0.26);
    else await g.seconds(0.26);
  }
  const start = await hare();
  expect(start).toMatchObject({ friends: 2 });
  await page.keyboard.down('KeyD');
  await g.tap('KeyR');
  await g.seconds(0.53);
  await page.keyboard.up('KeyD');
  const end = await hare();
  expect(end.x - start.x).toBeGreaterThan(8);
  expect(end.friends).toBe(2);
  g.expectNoErrors();
});
