import { expect, test } from '@playwright/test';
import { Game } from './game';

// The hot air balloon: climb in (friends too), up it goes, round a big loop high over the park,
// and back down, where everyone steps out. Jump to climb out on the way; an empty balloon comes
// home by itself. Playing alone, the buddy hops in too.

const balloon = (game: Game) =>
  game.page.evaluate(() => {
    const b = (window as any).__silly.runtime.debugInfo.balloon;
    return { mode: b.mode as string, riders: [...b.riders] as (number | null)[], y: b.pos.y as number, x: b.pos.x as number, z: b.pos.z as number, flights: b.flights as number, together: b.together as number, jumps: b.jumps as number };
  });
const pad = (game: Game) => game.page.evaluate(() => (window as any).__silly.layout.BALLOON as { pad: [number, number]; height: number });
const stickers = (game: Game) => game.page.evaluate(() => (window as any).__silly.useStickers.getState().got as string[]);
const ground = (game: Game, x: number, z: number) => game.page.evaluate(([x, z]) => (window as any).__silly.terrain.groundHeight(x, z) as number, [x, z] as const);

/** Run the game until the balloon is in this mode (or give up after `max` seconds). */
async function until(game: Game, mode: string, max: number) {
  for (let t = 0; t < max; t += 0.5) {
    if ((await balloon(game)).mode === mode) return true;
    await game.seconds(0.5);
  }
  return (await balloon(game)).mode === mode;
}

test('climb in with a friend: up it goes, round over the park, back down, and out you step (two stickers)', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  await game.join('kb2');
  const B = await pad(game);
  const [px, pz] = B.pad;
  // walk in from the south, one after the other
  await game.teleport(0, px, 0.1, pz + 2.2);
  await game.teleport(1, px + 3, 0.1, pz + 2.2);
  await game.seconds(0.4);
  await game.hold('KeyW', 0.8);
  let b = await balloon(game);
  expect(b.riders).toContain(0);
  expect(b.mode).toBe('boarding');
  await game.teleport(1, px + 0.4, 0.1, pz + 0.4);
  await game.seconds(0.3);
  b = await balloon(game);
  expect(b.riders).toContain(1);
  // up!
  expect(await until(game, 'rise', 4)).toBe(true);
  expect(await until(game, 'fly', 9)).toBe(true);
  b = await balloon(game);
  expect(b.y).toBeGreaterThan(B.height - 0.5);
  const me = await game.player(0);
  expect(me.y - (await ground(game, me.x, me.z))).toBeGreaterThan(12);
  expect(me.launched).toBe(true);
  const got = await stickers(game);
  expect(got).toContain('hotair');
  expect(got).toContain('hotairfriends');
  // floating off round its loop, the riders with it
  await game.seconds(12);
  b = await balloon(game);
  expect(Math.hypot(b.x - px, b.z - pz)).toBeGreaterThan(20);
  const there = await game.player(1);
  expect(Math.hypot(there.x - b.x, there.z - b.z)).toBeLessThan(1);
  await game.seconds(0.2, true);
  await game.screenshot('test-results/balloon-flying.png');
  // all the way round and down again: everybody steps out
  expect(await until(game, 'rest', 60)).toBe(true);
  b = await balloon(game);
  expect(b.riders.every((r) => r == null)).toBe(true);
  await game.seconds(2);
  for (const slot of [0, 1]) {
    const p = await game.player(slot);
    expect(p.launched).toBe(false);
    expect(Math.hypot(p.x - px, p.z - pz)).toBeLessThan(5);
    expect(p.y - (await ground(game, p.x, p.z))).toBeLessThan(1.2);
  }
  // and it's ready to go again
  expect(await until(game, 'wait', 4)).toBe(true);
  game.expectNoErrors();
});

test('first aboard steers and hovers, then the remaining passenger takes over and calls the balloon home', async ({ page }) => {
  const game = new Game(page);
  await game.open(1, { off: ['cats', 'birds'] });
  await game.start();
  await game.join('kb2');
  const { pad: [px, pz], height } = await pad(game);
  // Board in reverse controller order. The passenger cannot divert the tour.
  await game.teleport(1, px - 0.4, 0.1, pz - 0.4);
  await game.seconds(0.4);
  expect((await balloon(game)).riders).toContain(1);
  await game.teleport(0, px + 0.4, 0.1, pz + 0.4);
  await game.seconds(10.2);
  expect((await balloon(game)).riders).toContain(0);
  await game.hold('KeyA', 0.6);
  const tour = await balloon(game);
  expect(tour.mode).toBe('fly');

  await game.hold('ArrowLeft', 1.8);
  const west = await balloon(game);
  expect(west.mode).toBe('pilot');
  expect(west.x).toBeLessThan(tour.x - 3);
  await game.seconds(1.6);
  const stopped = await balloon(game);
  await game.seconds(0.6);
  const hover = await balloon(game);
  expect(hover.mode).toBe('pilot');
  expect(hover.y).toBeCloseTo(height, 0);
  expect(Math.hypot(hover.x - stopped.x, hover.z - stopped.z)).toBeLessThan(0.75);

  await game.tap('Enter');
  await game.seconds(0.2);
  const handover = await balloon(game);
  expect(handover.riders).not.toContain(1);
  expect(handover.riders).toContain(0);
  await game.hold('KeyW', 1.7);
  const north = await balloon(game);
  expect(north.mode).toBe('pilot');
  expect(north.z).toBeLessThan(handover.z - 3);
  await game.tap('KeyR');
  expect((await balloon(game)).mode).toBe('home');
  expect(await until(game, 'land', 14)).toBe(true);
  const landing = await balloon(game);
  expect(landing.riders).toContain(0);
  expect(Math.hypot(landing.x - px, landing.z - pz)).toBeLessThan(0.25);
  await game.seconds(7.1);
  const landed = await balloon(game);
  expect(landed.mode).toBe('rest');
  expect(landed.riders.every(r => r == null)).toBe(true);
  game.expectNoErrors();
});

test('connected park: steer from Spetterbaai with a gamepad, jump to the ground and let the empty balloon return', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await page.evaluate(() => {
    const w = window as any;
    w.__addPad(0);
    w.__silly.useSettings.getState().set({ quality: 'low', buddy: false });
    w.__silly.useGame.getState().start('pad0', false, -7);
  });
  // Wait for the new world and its balloon, not the previous classic fixture.
  const px = 48 - 128, pz = 27;
  await game.seconds(0.25);
  await page.waitForFunction(([x, z]) => {
    const s = (window as any).__silly;
    const pos = s?.runtime.debugInfo.balloon?.pos;
    return !!s?.scene?.getObjectByName('World Spetterbaai') && pos?.x === x && pos?.z === z;
  }, [px, pz]);
  await game.seconds(0.75);
  await game.teleport(0, px, 0.6, pz + 0.3);
  await game.seconds(10.5);
  const tour = await balloon(game);
  expect(tour.riders).toContain(0);
  expect(tour.mode).toBe('fly');
  await game.seconds(1);
  const cruising = await balloon(game);
  expect(Math.hypot(cruising.x - tour.x, cruising.z - tour.z)).toBeGreaterThan(1);

  await page.evaluate(() => { (window as any).__pads[0].axes[1] = 1; });
  await game.seconds(2.4);
  await page.evaluate(() => { (window as any).__pads[0].axes[1] = 0; });
  const flown = await balloon(game);
  expect(flown.mode).toBe('pilot');
  expect(flown.z).toBeGreaterThan(cruising.z + 3);
  await game.pad(0, 0);
  const empty = await balloon(game);
  expect(empty.riders.every(r => r == null)).toBe(true);
  expect(empty.mode).toBe('home');
  await game.seconds(4);
  const child = await game.player(0);
  expect(child.launched).toBe(false);
  expect(await page.evaluate(() => (window as any).__silly.runtime.players.get(0).grounded)).toBe(true);
  expect(Math.hypot(child.x - flown.x, child.z - flown.z)).toBeLessThan(7);
  expect(await until(game, 'rest', 18)).toBe(true);
  const returned = await balloon(game);
  expect(Math.hypot(returned.x - px, returned.z - pz)).toBeLessThan(0.1);
  expect(returned.flights).toBe(1);
  game.expectNoErrors();
});

test('jump out on the way: down you drop; playing alone, the buddy rode along and jumps out after you', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  const B = await pad(game);
  const [px, pz] = B.pad;
  await game.teleport(0, px + 2, 0.1, pz + 6);
  await page.evaluate(() => (window as any).__silly.useGame.getState().addBuddy());
  await game.seconds(1.5);
  const bot = await page.evaluate(() => [...(window as any).__silly.runtime.players.values()].find((p: any) => p.bot).slot as number);
  await game.teleport(0, px, 0.1, pz + 0.3);
  // the buddy boings over and climbs in too
  for (let i = 0; i < 12 && !(await balloon(game)).riders.includes(bot); i += 1) await game.seconds(0.25);
  let b = await balloon(game);
  expect(b.riders).toContain(0);
  expect(b.riders).toContain(bot);
  expect(await until(game, 'fly', 14)).toBe(true);
  await game.seconds(4);
  // jump!
  await game.tap('Space');
  await game.seconds(0.1);
  b = await balloon(game);
  expect(b.riders).not.toContain(0);
  expect(b.riders).not.toContain(bot);
  expect(b.jumps).toBe(2);
  // down we come (from way up high), and land
  for (let i = 0; i < 40 && (await game.player(0)).launched; i += 1) await game.seconds(0.25);
  await game.seconds(1);
  // and come to rest on something: the grass, or whatever was underneath (once, a tower of building
  // blocks, which then toppled)
  let me = await game.player(0);
  for (let i = 0; i < 16; i += 1) {
    await game.seconds(0.25);
    const now = await game.player(0);
    const still = Math.abs(now.y - me.y) < 0.02;
    me = now;
    if (still) break;
  }
  expect(me.launched).toBe(false);
  expect(me.y - (await ground(game, me.x, me.z))).toBeGreaterThan(0);
  expect(me.y - (await ground(game, me.x, me.z))).toBeLessThan(4);
  // the empty balloon flies on round its loop and comes home by itself
  expect(await until(game, 'rest', 70)).toBe(true);
  b = await balloon(game);
  expect(Math.hypot(b.x - px, b.z - pz)).toBeLessThan(0.1);
  expect(b.flights).toBe(1);
  game.expectNoErrors();
});
