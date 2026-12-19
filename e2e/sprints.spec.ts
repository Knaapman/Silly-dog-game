import { test, expect } from '@playwright/test';
import { Game } from './game';
import { courses } from '../src/game/lands/courses';

test('seven courses require a start jump, check gates in order and track each runner independently', async ({ page }) => {
  test.setTimeout(280000);
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.7);
  await g.join('kb2');
  await page.evaluate(() => (window as any).__silly.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] }));
  for (const [id, place] of ['home', 'moon', 'yard', 'dino', 'farm', 'winter', 'beach', 'carnival'].entries()) {
    if (!id) continue;
    const c = courses[-id - 1];
    await page.keyboard.press('v');
    if (place === 'carnival') await page.locator('[data-place=quests]').click();
    await page.locator('[data-place=' + place + ']').click();
    await g.seconds(1);
    const check = (slot: number) =>
      page.evaluate(
        ([name, slot]) => (window as any).__silly.scene.getObjectByName(name)?.getObjectByName('Sprint ' + slot)?.userData.next ?? 0,
        [c.name, slot]
      );
    const gate = async (i: number) => {
      const [x, y, z] = c.points[i];
      await g.teleport(0, x, y + 0.08, z);
      await g.seconds(0.12);
    };
    await gate(0);
    expect(await check(0)).toEqual(0);
    await g.tap('Space');
    await g.seconds(0.15);
    expect(await check(0), place).toBe(1);
    await gate(2);
    expect(await check(0)).toBe(1);
    for (let i = 1; i < c.points.length; i++) {
      await gate(i);
      expect(await check(0), place + ' gate ' + i).toBe((i + 1) % c.points.length);
    }
    expect(await check(1)).toBe(0);
    const rows = await page.evaluate(() => (window as any).__silly.playStats.activityRows());
    const row = rows.find((r: { key: string }) => r.key === 'Sprint · ' + c.name);
    expect(row.counts).toMatchObject({ start: 1, finish: 1, goal: 1 });
    expect(row.counts.finishSeconds).toBeGreaterThan(0);
    expect(row.counts.leave).toBeUndefined();
  }
  g.expectNoErrors();
});

test('the first stretch of Vulkaansprong can be run from spawn with one manual jump', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-4)");
  await g.seconds(1);
  await g.hold('KeyD', 64 / 60);
  await g.seconds(0.75);
  await page.keyboard.down('KeyW');
  await g.tap('Space');
  await g.seconds(3.13);
  await page.keyboard.up('KeyW');
  await g.seconds(0.6);
  expect(
    await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Vulkaansprong').getObjectByName('Sprint 0').userData.next)
  ).toBe(3);
  g.expectNoErrors();
});
