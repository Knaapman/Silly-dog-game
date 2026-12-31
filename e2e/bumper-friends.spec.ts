import { expect, test } from '@playwright/test';
import { magic } from '../src/game/drawing/sketch';
import { court, parked } from '../src/game/lands/fair-arcade';
import { Game } from './game';

const drawing = 'Tekenvriend 0', dino = 'Babydino', basket = 'Huisvriend 0';
const cars = [0, 2];

async function setup(g: Game, twins = true) {
  await g.open();
  await g.page.evaluate(sketch => {
    const api = (window as any).__silly;
    api.useSettings.getState().set({ quality: 'low', buddy: false, split: true });
    if (!sketch) return;
    const albums = api.useGallery.getState().albums.slice();
    albums[0] = { active: 0, drawings: [sketch], draft: null };
    api.useGallery.setState({ albums });
    const homes = api.useGardens.getState().homes.slice();
    homes[1] = { ...homes[1], active: 0, residents: [{ color: '#41ae78', fed: 3, hat: 2 }] };
    api.useGardens.setState({ homes });
  }, twins ? magic(3) : null);
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  if (twins) await g.join('kb2');
}

async function board(g: Game, count = 2) {
  await g.page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-8));
  await g.seconds(1.5);
  for (let slot = 0; slot < count; slot++) {
    const car = parked(cars[slot]);
    await g.teleport(slot, court.x + car.x, 1, court.z + car.z);
  }
  await g.seconds(.65, true);
  for (let slot = 0; slot < count; slot++) expect((await g.player(slot)).launched).toBe(true);
}

// Measure the actual model in its own car's frame, not just its physics
// body. The chassis can move and turn while the two children drive apart.
async function friend(g: Game, name: string) {
  const slot = name === dino ? 1 : 0;
  return g.page.evaluate(({ name, slot, carIndex }) => {
    const api = (window as any).__silly;
    const actor = api.scene.getObjectByName(name);
    if (!actor) throw new Error('Missing companion ' + name);
    const car = api.scene.getObjectByName('Botsauto’s').children[carIndex];
    const owner = api.runtime.players.get(slot).position;
    const pos = actor.getWorldPosition(actor.position.clone());
    const local = car.worldToLocal(pos.clone());
    let visible = actor.scale.x > .05;
    for (let node = actor; node; node = node.parent) visible = visible && node.visible;
    return {
      mode: actor.userData.mode, action: actor.userData.action, fed: actor.userData.fed,
      visible, x: pos.x, z: pos.z, side: local.x, height: local.y, depth: local.z,
      distance: Math.hypot(pos.x - owner.x, pos.z - owner.z)
    };
  }, { name, slot, carIndex: cars[slot] });
}

async function seated(g: Game, name: string) {
  const pet = await friend(g, name);
  expect(pet).toMatchObject({ visible: true, mode: 'follow', action: 'bumper' });
  expect(Math.abs(pet.side)).toBeGreaterThan(.25);
  expect(Math.abs(pet.side)).toBeLessThan(1.4);
  expect(Math.abs(pet.depth)).toBeLessThan(1.1);
  expect(pet.height).toBeGreaterThan(.35);
  expect(pet.height).toBeLessThan(1.8);
  expect(pet.distance).toBeLessThan(1.75);
  return pet;
}

async function leave(g: Game, name: string) {
  const slot = name === dino ? 1 : 0;
  await g.tap(slot ? 'Enter' : 'Space');
  await g.seconds(1.2);
  expect((await g.player(slot)).launched).toBe(false);
  expect((await friend(g, name)).action).not.toBe('bumper');
  // Move well beyond the court so a pet left parked by the door fails.
  await g.teleport(slot, slot ? 9 : -25, 1, -14);
  await g.seconds(2.6, true);
  const pet = await friend(g, name);
  expect(pet).toMatchObject({ mode: 'follow', visible: true });
  expect(pet.distance).toBeLessThan(5);
}

test('drawing and dinosaur ride in their own cars, turn with them and leave independently', async ({ page }, info) => {
  const g = new Game(page);
  await setup(g);
  await board(g);
  const before = await seated(g, drawing);
  expect((await seated(g, dino)).fed).toBe(3);
  await g.hold('KeyW', 1);
  await g.hold('KeyD', .4);
  await g.seconds(.22, true);
  const after = await seated(g, drawing);
  expect(after.z).toBeLessThan(before.z - 5);
  expect(Math.abs(after.side - before.side)).toBeLessThan(.35);
  await seated(g, dino);
  await g.screenshot(info.outputPath('two-passengers.png'));
  await leave(g, drawing);
  expect((await g.player(1)).launched).toBe(true);
  await g.hold('ArrowUp', .55);
  await g.seconds(.2, true);
  await seated(g, dino);
  await leave(g, dino);
  expect((await friend(g, dino)).fed).toBe(3);
  g.expectNoErrors();
});

test('waiting and daycare friends stay behind when their owners board', async ({ page }) => {
  const g = new Game(page);
  await setup(g);
  await g.tap('KeyZ');
  await g.teleport(1, -48.15, 1, -.38);
  await g.seconds(1);
  await g.tap('Enter');
  await g.seconds(.4);
  await board(g);
  const waiting = await friend(g, drawing);
  expect(waiting).toMatchObject({ mode: 'wait', action: 'wait' });
  await g.hold('KeyW', 1);
  const still = await friend(g, drawing);
  expect(still.x).toBeCloseTo(waiting.x);
  expect(still.z).toBeCloseTo(waiting.z);
  expect(still.distance).toBeGreaterThan(50);
  const away = await friend(g, dino);
  expect(away).toMatchObject({ mode: 'daycare', fed: 3 });
  expect(away.action).not.toBe('bumper');
  expect(away.distance).toBeGreaterThan(50);
  g.expectNoErrors();
});

test('a heart-basket friend stays visible on a solo trip away from home', async ({ page }) => {
  const g = new Game(page);
  await setup(g, false);
  await g.teleport(0, -10, 1, -12);
  await g.seconds(.7);
  await g.tap('KeyR');
  await g.seconds(.5);
  await board(g, 1);
  await g.hold('KeyW', .7);
  await g.seconds(.2, true);
  await seated(g, basket);
  await leave(g, basket);
  g.expectNoErrors();
});
