import { test, expect } from '@playwright/test';
import { Game } from './game';
test('Springbos: walk to the bell and share the five musical jumps', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-9)");
  await g.seconds(1.5);
  await g.join('kb2');
  await g.teleport(0, -11, 1, 7);
  await g.seconds(0.6);
  await g.hold('KeyW', 2.92);
  await g.seconds(0.4, true);
  expect((await g.player(0)).y).toBeGreaterThan(6);
  const reward = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('wildwood-acorn').visible);
  expect(await reward()).toBe(false);
  const route = [
    [-41, -19],
    [-36, -22],
    [-31, -18],
    [-26, -21],
    [-21, -17]
  ];
  for (const [i, [x, z]] of route.entries()) {
    if (i === 0) {
      await g.teleport(0, x - 4.4, 1, z);
      await g.seconds(0.5);
      await page.keyboard.down('KeyD');
      await g.tap('Space');
      await g.seconds(0.52);
      await page.keyboard.up('KeyD');
    } else await g.teleport(i % 2, x, i + 2, z);
    await g.seconds(0.65);
    expect((await g.player(i % 2)).y).toBeGreaterThan(i + 1);
  }
  await g.teleport(0, -11, 7, -16);
  await g.seconds(0.7, true);
  expect(await reward()).toBe(true);
  await g.teleport(0, 28, 1, 27);
  await g.seconds(0.6);
  await g.tap('KeyR');
  await g.seconds(1, true);
  expect(
    await page.evaluate(() =>
      (window as any).__silly.scene
        .getObjectByName('wildwood-camp')
        .children.slice(1)
        .some((fox: any) => fox.position.y > 0)
    )
  ).toBe(true);
  g.expectNoErrors();
});
