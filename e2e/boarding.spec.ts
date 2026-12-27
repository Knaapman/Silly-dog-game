import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Sneeuwberg: jumping as the sleigh catches you boards once, a later jump frees you', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-6)");
  await g.seconds(1);
  await page.keyboard.down('KeyD');
  await page.keyboard.down('KeyW');
  await g.seconds(0.64);
  await page.keyboard.up('KeyW');
  await g.seconds(0.27);
  await page.keyboard.up('KeyD');
  expect((await g.player()).launched).toBe(true);
  await g.tap('Space');
  await g.seconds(1.7);
  expect((await g.player()).launched).toBe(true);
  await g.tap('Space');
  await g.seconds(1.8);
  expect((await g.player()).launched).toBe(false);
  g.expectNoErrors();
});

test('Sneeuwberg: launch the snowball before reaching the first snowman', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-6)");
  await g.seconds(1);
  await page.keyboard.down('KeyW');
  await g.seconds(.85);
  await g.tap('KeyR');
  await g.seconds(.34);
  await page.keyboard.up('KeyW');
  await g.tap('Space');
  await g.seconds(0.5);
  const p = await g.player();
  expect(p.z).toBeGreaterThan(-11);
  const result = await page.evaluate(
    () => (window as any).__silly.scene.getObjectByName('Sneeuwtopsprint').getObjectByName('Sprint 0').userData
  );
  expect(result).toMatchObject({ next: 2, bonus: 1 });
  g.expectNoErrors();
});
