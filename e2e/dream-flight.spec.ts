import { test, expect } from '@playwright/test';
import { Game } from './game';
import { meadow, nests, roost } from '../src/game/village/dream-flight';

test('Dromenland: a deliberate held jump takes off, siblings share drifting nests and reunite the flock', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1');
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
