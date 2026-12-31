import { test, expect } from '@playwright/test';
import { Game } from './game';

test('siblings keep separate button labels at the play field and the ambulance', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.join('kb2');
  const buttons = (name: string) => page.evaluate((name) => {
    const s = (window as any).__silly;
    const sprites: any[] = [];
    s.scene.getObjectByName(name).traverseVisible((o: any) => { if (o.isSprite) sprites.push(o); });
    return {
      count: sprites.length,
      maps: new Set(sprites.map(o => o.material.map)).size,
      owners: [0, 1].map(slot => sprites.filter(o => o.layers.isEnabled(s.views.hintLayer(slot))).length)
    };
  }, name);
  // Two different invitations, then the very same vehicle.
  await g.teleport(0, 36, 1, 22);
  await g.teleport(1, 40, 1, 22);
  await g.seconds(.5);
  expect(await buttons('Speelveld')).toEqual({ count: 2, maps: 2, owners: [1, 1] });
  await g.teleport(0, -17.5, 1, 27);
  await g.teleport(1, -14.5, 1, 27);
  await g.seconds(1.7,true);
  expect(await buttons('Dierenambulance')).toEqual({ count: 2, maps: 2, owners: [1, 1] });
  expect((await buttons('Speelveld')).count).toBe(0);
  // Both signs are anchored at exactly the same world point and rendered
  // with the same scale. Their displayed centres must differ by a full sign.
  const centres = await page.evaluate(() => {
    const sprites: {x:number;y:number}[] = [];
    (window as any).__silly.scene.getObjectByName('Dierenambulance').traverseVisible((o:any) => {
      if (o.isSprite && o.material.opacity > .9) sprites.push({x:o.center.x,y:o.center.y});
    });
    return sprites;
  });
  expect(centres).toHaveLength(2);
  expect(Math.max(Math.abs(centres[0].x-centres[1].x),Math.abs(centres[0].y-centres[1].y))).toBeGreaterThan(1);
  g.expectNoErrors();
});

test('walk up to a balloon, keep it up, leave the field and start tag', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  const score = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Speelveld').userData);
  await g.teleport(0, 36, 1, 25);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.25);
  await g.seconds(0.15);
  await g.tap('KeyR');
  await g.seconds(0.3, true);
  expect((await score()).mode, JSON.stringify(await g.player())).toBe(1);
  await g.hold('KeyW', 0.64);
  await g.seconds(1.38);
  expect((await score()).score, JSON.stringify(await g.player())).toBeGreaterThan(0);
  await g.hold('KeyS', 1.98);
  await g.seconds(0.22);
  expect((await score()).mode).toBe(-1);
  await g.hold('KeyD', 0.56);
  await g.hold('KeyW', 1.52);
  await g.seconds(0.3);
  await g.tap('KeyR');
  await g.seconds(0.2);
  expect((await score()).mode, JSON.stringify(await g.player())).toBe(2);
  g.expectNoErrors();
});
test('a sibling opts into hide and seek, hides and jumps back out', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false, split: true }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.join('kb2');
  const field = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Speelveld').userData);
  await g.teleport(0, 44, 1, 25);
  await g.teleport(1, 38, 1, 25);
  await g.seconds(0.5);
  await g.hold('KeyW', 0.25);
  await g.seconds(0.15);
  await g.tap('KeyR');
  await g.seconds(0.2);
  expect((await field()).mode).toBe(3);
  expect((await field()).kids).toBe(1);
  await g.hold('ArrowUp', 0.42);
  await g.seconds(0.16);
  await g.tap('Slash');
  await g.seconds(0.2);
  expect((await field()).kids, JSON.stringify(await g.player(1))).toBe(2);
  await g.hold('ArrowUp', 0.27);
  await g.seconds(0.18);
  await g.tap('Slash');
  await g.seconds(0.2);
  expect((await field()).hidden, JSON.stringify(await g.player(1))).toBe(1);
  await g.tap('Enter');
  await g.seconds(0.22);
  expect((await field()).hidden).toBe(0);
  g.expectNoErrors();
});
