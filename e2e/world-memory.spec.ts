import { test, expect } from '@playwright/test';
import { Game } from './game';
import { zone } from '../src/game/worldspace';

test('leaving and revisiting districts in split screen releases their GPU buffers', async ({ page }) => {
  test.setTimeout(280000);
  const g = new Game(page);
  await g.open();
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useSettings.getState().set({ quality: 'low', buddy: false });
    s.useBook.setState({ found: ['wake', 'egg', 'cart', 'ducks', 'water', 'mud'] });
  });
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.8);
  await g.join('kb2');
  await g.join('touch');
  const samples: number[] = [];
  for (let round = 0; round < 4; round++) {
    for (const id of [-4, -2, -6, -8, -7, -1, -5, -3, -1]) {
      for (let slot = 0; slot < 3; slot++) {
        const area = zone(id === -1 ? -1 : -1 - ((-id - 1 + 2 * slot) % 8));
        await g.teleport(slot, area.x + 2 * slot, 1, area.z + 3);
      }
      await g.seconds(0.3, id === -1 || round === 0);
    }
    await g.seconds(0.95, true);
    samples.push(await page.evaluate(() => (window as any).__silly.gl.info.memory.geometries));
  }
  expect(samples[3] - samples[1], JSON.stringify(samples)).toBeLessThan(12);
  expect(await page.evaluate(() => (window as any).__silly.faults.count)).toBe(0);
  g.expectNoErrors();
});
