import { test, expect } from '@playwright/test';
import { Game } from './game';

test('Sneeuwberg: two sleds, manual jumps, a shared finish, rolling snow and tandem skating', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-6)");
  await g.seconds(1);
  await g.join('kb2');
  const place = (slot: number, x: number, y: number, z: number) =>
    page.evaluate(
      ([slot, x, y, z]) => {
        const b = (window as any).__silly.runtime.players.get(slot).getBody();
        b.setTranslation({ x, y, z }, true);
        b.setLinvel({ x: 0, y: 0, z: 0 }, true);
      },
      [slot, x, y, z]
    );
  const poses = (name: string) =>
    page.evaluate(
      (name) =>
        (window as any).__silly.scene.getObjectByName(name).children.map((m: any) => ({
          x: m.position.x,
          y: m.position.y,
          z: m.position.z,
          shown: m.visible,
          col: m.material?.color.getHexString(),
          size: m.scale.x
        })),
      name
    );

  await place(0, 30.9, 9, -35);
  await place(1, 41.5, 11, -42);
  await g.seconds(2.94, true);
  expect((await g.player(0)).launched).toBe(true);
  expect((await g.player(1)).launched).toBe(true);
  await g.tap('Enter');
  await g.seconds(0.34);
  const a = await g.player(0),
    b = await g.player(1);
  expect(a.x).toBeLessThan(33);
  expect(b.x).toBeGreaterThan(40);
  expect(a.y - (-a.z - 12) / 2.8).toBeLessThan(1.8);
  expect(b.y - (-b.z - 12) / 2.8).toBeGreaterThan(2.9);
  await g.seconds(9);
  for (const slot of [0, 1]) {
    const p = await g.player(slot);
    expect(p.launched).toBe(false);
    expect(p.z).toBeGreaterThan(39);
    expect(Math.abs(p.x - 34)).toBeLessThan(4);
  }
  for (const c of ['blue', 'black']) expect((await poses('Pisteprijzen-' + c))[0].col).toEqual('ffdd3d');

  await place(0, -19.2, 1, -5);
  await g.seconds(0.3);
  await g.hold('KeyD', 0.62);
  const rolling = (await poses('Rolsneeuw'))[1];
  expect(rolling.shown).toBe(true);
  expect(rolling.x).toBeGreaterThan(-17);
  expect(rolling.size).toBeGreaterThan(1.08);
  await g.hold('KeyD', 1.25);
  await g.seconds(0.95);
  expect((await poses('Sneeuwpop'))[0].shown).toBe(true);
  for (let i = 0; i < 2; i++) {
    await place(1, -8, 1, -4);
    await g.seconds(0.35);
    await g.tap('Slash');
    await g.seconds(1.1);
  }
  expect((await poses('Sneeuwpop'))[2].shown).toBe(true);
  const hat = () =>
    page.evaluate(() => {
      const hat = (window as any).__silly.scene.getObjectByName('Sneeuwmuts');
      return hat.visible ? hat.userData.slot : -1;
    });
  await g.tap('Slash');
  await g.seconds(0.4);
  expect(await hat()).toBe(1);
  // Separate, then meet on foot. Staying together mustn't keep passing it.
  await g.hold('ArrowRight', 0.73);
  await g.seconds(0.24);
  const a0 = await g.player(0),
    b1 = await g.player(1);
  await g.hold('KeyD', (b1.x - a0.x) / 8.5);
  await g.seconds(0.45);
  expect(await hat()).toBe(0);
  for (const [i, mark] of (await poses('Schaatsacht')).entries()) {
    await place(i % 2, mark.x, 1, mark.z);
    await g.seconds(0.26);
  }
  await g.seconds(1);
  const flock = await poses('IJsdans');
  for (const penguin of flock) expect(Math.hypot(penguin.x + 30, penguin.z - 29)).toBeLessThan(5);
  expect(flock.some((penguin: { y: number }) => penguin.y > 0.68)).toBe(true);
  g.expectNoErrors();
});
