import { expect, test } from '@playwright/test';
import { zone } from '../src/game/worldspace';
import { PUDDLE } from '../src/game/village/talent-ground';
import { pools as farmMud } from '../src/game/lands/farm-fields';
import { Game } from './game';

async function arrive(g: Game, fresh = false) {
  await g.open(3, { on: ['weather'], fresh });
  await g.page.evaluate(() => (window as any).__silly.useSettings.getState().set({ quality: 'low', buddy: false }));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1.2);
}

function read(g: Game) {
  return g.page.evaluate(() => {
    const api = (window as any).__silly;
    const w = api.runtime.debugInfo.weather;
    if (!w) return null;
    return {
      sky: w.phase, age: w.age, spots: w.patches, prints: w.prints.length,
      tracks: w.feet.get(api.runtime.players.get(0))?.color ?? '',
      siblingTracks: w.feet.get(api.runtime.players.get(1))?.color ?? '',
      snowman: api.scene.getObjectByName('Sneeuwvriend')?.parent.scale.x,
      snowballs: api.scene.getObjectByName('Sneeuwballen')?.children.filter((m: any) => m.children[0].visible).length,
      buttons: api.scene.getObjectByName('Springknoppen weer')?.children.map((m: any) => m.visible)
    };
  });
}

// Skip only the wait; let the forecast choose the next sky and find
// accessible spots with the live physics world.
async function next(g: Game, sky: string, expectSpot = sky !== 'rain') {
  await g.page.evaluate(() => (window as any).__silly.runtime.debugInfo.weather.age = 100);
  await g.seconds(2.1);
  const state = await read(g);
  expect(state?.sky).toBe(sky);
  if (expectSpot) expect(state?.spots.length).toBeGreaterThan(0);
  else expect(state?.spots).toEqual([]);
  return state!.spots as { x: number; z: number }[];
}

test('rain leaves paths clear when children split up, visit the farm and walk back together', async ({ page }) => {
  const g = new Game(page);
  await arrive(g, true);
  await g.join('kb2');
  await next(g, 'rain');
  const farm = zone(-5);
  const [x, z] = farmMud[0];
  await g.teleport(1, farm.x + x, 1, farm.z + z);
  await g.seconds(2);
  expect(await read(g)).toMatchObject({ sky: 'rain', spots: [], tracks: '', siblingTracks: 'mud' });
  for (const [x, z] of [[22,34], [0,70], [0,110], [-14,3], [0,3]]) {
    await g.teleport(0, x, 1, z);
    await g.seconds(1.6);
    expect(await read(g)).toMatchObject({ sky: 'rain', spots: [] });
  }
  await g.teleport(1, 0, 1, 5);
  await g.seconds(2);
  expect(await read(g)).toMatchObject({ sky: 'rain', spots: [] });
  g.expectNoErrors();
});

test('rain uses the village mud and pond for paw prints and a rainbow rewards a walk through it', async ({ page }) => {
  const g = new Game(page);
  await arrive(g, true);
  expect((await read(g))?.sky).toBe('sun');
  await next(g, 'rain');
  await g.teleport(0, PUDDLE.x, 1, PUDDLE.z);
  await g.seconds(.6);
  expect((await read(g))?.tracks).toBe('mud');
  await g.teleport(0, PUDDLE.x, 1, PUDDLE.z + 2.4);
  await g.seconds(.6);
  expect((await read(g))?.prints).toBeGreaterThan(1);
  await g.teleport(0, -12, 1, 16);
  await g.seconds(.6);
  expect((await read(g))?.tracks).toBe('');
  await g.teleport(0, 0, 1, 3);
  await g.seconds(.65);
  const [bow] = await next(g, 'rainbow');
  const cabinet = () => page.evaluate(() => (window as any).__silly.useClub.getState().cabinet);
  expect(await cabinet()).not.toContain('weather');
  await g.teleport(0, bow.x, 1, bow.z + .45);
  await g.seconds(.68, true);
  expect((await read(g))?.tracks).toBe('rainbow');
  expect(await cabinet()).toContain('weather');
  await g.screenshot('test-results/update-weather.png');
  await g.state('g=>g.setMenuOpen(true)');
  await g.seconds(.3);
  const paused = (await read(g))?.age;
  await g.seconds(.6);
  expect((await read(g))?.age).toBe(paused);
  await page.evaluate(() => (window as any).__silly.useSettings.getState().set({ surprises: false }));
  await g.seconds(.3);
  expect(await read(g)).toBeNull();
  g.expectNoErrors();
});

test('a fresh park keeps all weather games clear of the locked mountain hedge', async ({ page }, info) => {
  const g = new Game(page);
  await arrive(g, true);
  const mountain = zone(-6);
  const edge = mountain.z + mountain.h / 2;
  await g.teleport(0, mountain.x, 1, edge + 1.25);
  await g.seconds(1);
  expect((await g.player()).z).toBeCloseTo(edge + 1.25, 0);
  for (const sky of ['rain', 'rainbow', 'wind', 'snow']) await next(g, sky, false);
  await g.screenshot(info.outputPath('hedge.png'));
  await g.teleport(0, mountain.x, 1, edge + 11);
  await g.seconds(2);
  const spots = (await read(g))!.spots as { x: number; z: number }[];
  expect(spots.length).toBeGreaterThan(0);
  for (const patch of spots) expect(patch.z - edge).toBeGreaterThanOrEqual(10);
  g.expectNoErrors();
});

test('wind lifts a deliberate jump and two children build a snowman together after map travel', async ({ page }, info) => {
  const g = new Game(page);
  await arrive(g);
  await next(g, 'rain');
  await next(g, 'rainbow');
  const [wind] = await next(g, 'wind');
  expect((await read(g))?.buttons).toEqual([false, false, false, false]);
  await g.teleport(0, wind.x, 1, wind.z);
  await g.seconds(1);
  expect((await g.player()).y).toBeLessThan(1);
  expect((await read(g))?.buttons).toEqual([true, false, false, false]);
  await g.tap('Space');
  expect(await g.maxY(0, 1)).toBeGreaterThan(4);
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-5));
  await g.seconds(1.5);
  expect((await read(g))?.sky).toBe('wind');
  await g.join('kb2');
  const [snow] = await next(g, 'snow');
  await g.teleport(0, snow.x - .86, 1, snow.z);
  await g.teleport(1, snow.x + .86, 1, snow.z);
  await g.seconds(.6);
  expect(await read(g)).toMatchObject({ snowballs: 0, buttons: [true, true, false, false] });
  await g.screenshot(info.outputPath('snow-jump.png'));
  for (const [i, key] of ['Space', 'Enter', 'Space'].entries()) {
    await g.tap(key);
    await g.seconds(1.38);
    expect((await read(g))?.spots[0].hits).toBe(i + 1);
    expect((await read(g))?.snowballs).toBe(i + 1);
  }
  expect((await read(g))?.snowman).toBeGreaterThan(.9);
  expect((await read(g))?.buttons).toEqual([false, false, false, false]);
  await g.screenshot(info.outputPath('snow-finish.png'));
  g.expectNoErrors();
});
