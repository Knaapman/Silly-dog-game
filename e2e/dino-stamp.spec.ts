import { test, expect } from '@playwright/test';
import { Game } from './game';
import { caveEgg, stompPath } from '../src/game/lands/dino-stamp';

test('Dinovallei: follow Stampie, flee or jump a wave and share the hidden egg', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.6);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=dino]').click();
  await g.seconds(1);
  const visible = (id: string) => page.evaluate((name) => (window as any).__silly.scene.getObjectByName(name).visible, id);
  await g.teleport(0, -14, 1, 1);
  await g.seconds(0.2);
  expect(await visible('Grotei')).toBe(false);
  for (let i = 1; i <= 3; i++) {
    const [x, z] = stompPath[i],
      [prevX, prevZ] = stompPath[i - 1];
    // Catch up at the bend, then get close enough for a stomp.
    await g.teleport(0, (x + prevX) / 2, 1, (z + prevZ) / 2);
    await g.seconds(1.48);
    await g.teleport(0, x, 1, z + 3.8);
    for (let frame = 0; frame < 24 && !(await visible('Stampring')); frame++) await g.seconds(0.15);
    expect(await visible('Stampring')).toBe(true);
    if (i === 1) {
      await g.hold('KeyS', 0.93);
      await g.seconds(1.7);
    } else {
      await g.seconds(i === 2 ? 1.19 : 0.9);
      await g.tap('Space');
      await g.seconds(1.18);
    }
    expect(await visible('Stampring')).toBe(false);
    // Return inside the guide's sight before the next bend.
    await g.teleport(0, x, 1, z + 1);
    await g.seconds(0.65);
  }
  await g.seconds(1.5);
  expect(await visible('Grotei')).toBe(true);
  for (const slot of [0, 1]) await g.teleport(slot, caveEgg[0] + (slot ? 1 : -1), 1, caveEgg[1]);
  await g.seconds(1.55, true);
  expect(await visible('Grotei')).toBe(false);
  const babies = await page.evaluate(
    () => Array.from((window as any).__silly.runtime.props.values()).filter((item: any) => item.kind === 'dino').length
  );
  expect(babies).toBeGreaterThanOrEqual(2);
  g.expectNoErrors();
});
