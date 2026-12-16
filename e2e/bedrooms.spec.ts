import { expect, test } from '@playwright/test';
import { Game } from './game';

test('Children can visit one another but only decorate their own bedroom', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.getByLabel('Play', { exact: true }).click();
  await g.seconds(1.3);
  await page.getByTestId('animal-picker-go-0').click();
  await g.seconds(0.55);
  await g.join('kb2');
  const rooms = () => page.evaluate(() => (window as any).__silly.runtime.debugInfo.bedrooms);
  async function use(slot: number, x: number, z: number) {
    await g.teleport(slot, x, 1.8, z);
    await g.seconds(0.56);
    await g.tap(slot ? 'Slash' : 'KeyR');
    await g.seconds(0.67);
  }
  await use(0, -13.76, -28.65);
  expect((await rooms())[0].paint).toBe(1);
  expect((await g.player(1)).z).toBeGreaterThan(-24);
  await use(0, -13.76, -32.52);
  await use(0, -6.24, -32.52);
  await use(0, -6.24, -28.65);
  expect((await rooms())[0]).toMatchObject({ plush: 1, furniture: 1, paint: 1 });
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.home.pets)).toEqual([1, 0, 0, 0]);
  await use(1, -13.76, -28.65);
  expect((await rooms())[0].paint).toBe(1);
  expect((await rooms())[1].paint).toBe(0);
  await use(1, 6.24, -28.65);
  expect((await rooms())[1].paint).toBe(1);
  await use(0, -10, -33.73);
  await g.seconds(1.65, true);
  expect((await rooms())[0].photo).toEqual(expect.any(Number));
  expect((await rooms())[1].photo).toBeNull();
  await page.evaluate(() => (window as any).__silly.useBook.getState().reset());
  await g.seconds(0.12);
  expect(await rooms()).toEqual(Array(4).fill({ paint: 0, plush: 0, furniture: 0, photo: null }));
  g.expectNoErrors();
});
