import { test, expect } from '@playwright/test';
import { Game } from './game';
import { lanes, sidePaths, branches } from '../src/game/lands/park-plan';
import { zones } from '../src/game/worldspace';
import { bridgeDeck } from '../src/game/festival/bridge';

// Start on the farm side. The original north exit was behind a solid bedroom
// wall, and walking the middle of the painted lane ran straight into the bus.
test('walk from the south approach past the station to the mountain and back without jumping', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(
    () => typeof (window as any).__silly?.step === 'function' && !!(window as any).__silly?.scene?.getObjectByName('World De buurt')
  );
  const district = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('World De buurt').uuid);
  const initial = await district();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  expect(await district()).toBe(initial);
  await g.teleport(0, 0, 1, 39);
  await g.seconds(0.5);
  for (const [key, d] of [
    ['KeyW', -1],
    ['KeyS', 1]
  ] as const) {
    const target = d < 0 ? -65 : 38;
    await page.keyboard.down(key);
    let p = await g.player(0);
    for (let i = 0; i < 32 && (target - p.z) * d > 0; i++) {
      await g.seconds(0.48);
      p = await g.player(0);
      expect(Math.abs(p.x)).toBeLessThan(1.05);
      expect(p.y).toBeLessThan(1.4);
    }
    await page.keyboard.up(key);
    expect((p.z - target) * d, JSON.stringify(p)).toBeGreaterThanOrEqual(0);
    await g.seconds(0.5, true);
  }
  g.expectNoErrors();
});

test('all nine districts have room for a dog on the painted approaches', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(() => !!(window as any).__silly?.world && typeof (window as any).__silly?.step === 'function');
  await g.state("g=>g.start('kb1',false,-1)");
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] });
    s.useSettings.getState().set({ quality: 'low', buddy: false });
  });
  await g.seconds(1);
  const paths = [...lanes, ...sidePaths, ...branches.slice(-2)].flat();
  for (const area of zones) {
    await g.teleport(0, area.x, 1, area.z);
    await g.seconds(0.25);
    await g.seconds(0.65);
    // Test the same headroom at every painted point, relative to the
    // walking surface. Otherwise a raised road is mistaken for a wall.
    const points = paths.filter(([x, z]) => Math.abs(x - area.x) <= area.w / 2 + 6 && Math.abs(z - area.z) <= area.h / 2 + 6)
      .map(([x,z]) => [x, z, bridgeDeck(x,z)]);
    const result = await page.evaluate(
      ({ points, name }) => {
        const s = (window as any).__silly;
        const shape = new s.rapier.Ball(0.65);
        const blocked: number[][] = [];
        for (const [x, z, deck] of points) {
          s.world.intersectionsWithShape({ x, y: deck + 0.98, z }, { x: 0, y: 0, z: 0, w: 1 }, shape, (c: any) => {
            if (!c.isSensor() && c.parent()?.isFixed()) blocked.push([x, z]);
            return true;
          });
        }
        return { loaded: !!s.scene.getObjectByName('World ' + name), blocked };
      },
      { points, name: area.name }
    );
    expect(result, area.name).toEqual({ loaded: true, blocked: [] });
  }
  g.expectNoErrors();
});
