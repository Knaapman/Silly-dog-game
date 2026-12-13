import { test, expect } from '@playwright/test';
import { Game } from './game';
import { zone } from '../src/game/worldspace';

test('Kuikenpad: follow feathers together, call the mountain chick and lead it home', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-5)");
  await g.seconds(0.8);
  await g.join('kb2');
  const step = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Kuikenpad').userData);
  const place = async (slot: number, id: number, x: number, z: number, y = 1) => {
    await page.evaluate(
      ([slot, x, y, z]) => {
        const b = (window as any).__silly.runtime.players.get(slot).getBody();
        b.setTranslation({ x, y, z }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      },
      [slot, x + zone(id).x - zone(-5).x, y, z + zone(id).z - zone(-5).z]
    );
    await g.seconds(0.65);
  };
  await place(0, -5, -7, -7);
  expect((await step()).stage).toBe(2);
  await place(1, -1, 0, 20);
  expect((await step()).stage).toBe(2);
  await g.tap('Enter');
  await g.seconds(0.62);
  expect((await step()).stage).toBe(3);
  await place(0, -1, -5, -19);
  await g.tap('Space');
  await g.seconds(0.28);
  expect((await step()).stage).toBe(3);
  await g.tap('Space');
  await g.seconds(0.48);
  expect((await step()).stage).toBe(4);
  await place(0, -6, 30, -43, 11);
  expect((await step()).stage).toBe(4);
  await g.tap('KeyR');
  await g.seconds(0.12);
  expect((await step()).stage).toBe(5);
  await place(0, -1, 0, 20);
  await g.tap('Space');
  await g.seconds(0.62);
  expect((await step()).stage).toBe(6);
  await place(0, -5, -7, -7);
  expect(await step()).toMatchObject({ stage: 0, done: true });
  g.expectNoErrors();
});
