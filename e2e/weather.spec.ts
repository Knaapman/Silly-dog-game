import { expect, test } from '@playwright/test';
import { Game } from './game';

async function arrive(g: Game) {
  await g.open(3, { on: ['weather'] });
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
      tracks: w.feet.get(api.runtime.players.get(0))?.color,
      snowman: api.scene.getObjectByName('Sneeuwvriend')?.parent.scale.x
    };
  });
}

// Skip only the wait; let the forecast choose the next sky and find
// accessible spots with the live physics world.
async function next(g: Game, sky: string) {
  await g.page.evaluate(() => (window as any).__silly.runtime.debugInfo.weather.age = 100);
  await g.seconds(2.1);
  const state = await read(g);
  expect(state?.sky).toBe(sky);
  expect(state?.spots.length).toBeGreaterThan(0);
  return state!.spots[0] as { x: number; z: number };
}

test('rain makes muddy paw prints, water washes them off and a rainbow rewards a walk through it', async ({ page }) => {
  const g = new Game(page);
  await arrive(g);
  expect((await read(g))?.sky).toBe('sun');
  const rain = await next(g, 'rain');
  await g.teleport(0, rain.x + 1.62, 1, rain.z);
  await g.seconds(.6);
  expect((await read(g))?.tracks).toBe('mud');
  await g.teleport(0, rain.x + 1.62, 1, rain.z + 1.8);
  await g.seconds(.6);
  expect((await read(g))?.prints).toBeGreaterThan(1);
  await g.teleport(0, rain.x - 1.62, 1, rain.z);
  await g.seconds(.6);
  expect((await read(g))?.tracks).toBe('');
  await g.teleport(0, 0, 1, 3);
  await g.seconds(.65);
  const bow = await next(g, 'rainbow');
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

test('wind lifts a deliberate jump and two children build a snowman together after map travel', async ({ page }) => {
  const g = new Game(page);
  await arrive(g);
  await next(g, 'rain');
  await next(g, 'rainbow');
  const wind = await next(g, 'wind');
  await g.teleport(0, wind.x, 1, wind.z);
  await g.seconds(1);
  expect((await g.player()).y).toBeLessThan(1);
  await g.tap('Space');
  expect(await g.maxY(0, 1)).toBeGreaterThan(4);
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-5));
  await g.seconds(1.5);
  expect((await read(g))?.sky).toBe('wind');
  await g.join('kb2');
  const snow = await next(g, 'snow');
  await g.teleport(0, snow.x - .86, 1, snow.z);
  await g.teleport(1, snow.x + .86, 1, snow.z);
  await g.seconds(.6);
  for (const [i, key] of ['Space', 'Enter', 'Space'].entries()) {
    await g.tap(key);
    await g.seconds(1.38);
    expect((await read(g))?.spots[0].hits).toBe(i + 1);
  }
  expect((await read(g))?.snowman).toBeGreaterThan(.9);
  g.expectNoErrors();
});
