import { test, expect } from '@playwright/test';
import { gates } from '../src/game/lands/gates';
import { hubX, lift } from '../src/game/sky/state';
import { Game } from './game';

test('Wolkenhaven: choose the winged lift, walk forward together, see prizes before the fork', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(
    () => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && typeof (window as any).__silly?.step === 'function'
  );
  await g.state("g=>g.start('kb1',false,-5)");
  await g.seconds(1.5);
  await g.join('kb2');
  await page.keyboard.press('v');
  await page.getByTestId('family-trip').click();
  await page.locator('[data-place=quests]').click();
  await expect(page.locator('[data-quest=lift]')).toHaveAttribute('data-focus', 'true');
  await expect(page.locator('[data-quest=lift]')).toContainText('4 poorten · 12 levels');
  await page.keyboard.press('Space');
  await g.seconds(1.4);
  for (const slot of [0, 1]) {
    const p = await g.player(slot);
    expect(Math.abs(p.x - lift.x)).toBeLessThan(1.5);
    expect(p.z).toBeGreaterThan(lift.z + 2);
  }
  async function advance(seconds: number) {
    await page.keyboard.down('ArrowUp');
    await g.hold('KeyW', seconds);
    await page.keyboard.up('ArrowUp');
    await g.seconds(0.7, true);
  }
  await advance(0.65);
  for (const slot of [0, 1]) expect(Math.abs((await g.player(slot)).x - hubX)).toBeLessThan(4);
  const gate = gates.find((d) => d.to === -9)!;
  await g.teleport(0, gate.x - 0.9, 1, gate.z + 2);
  await g.teleport(1, gate.x + 0.9, 1, gate.z + 2);
  await g.seconds(0.4);
  await advance(0.43);
  await expect(page.getByTestId('sky-rewards').first()).toBeVisible();
  for (const slot of [0, 1]) await expect(page.getByTestId('sky-run-' + slot).getByLabel('Diamant rechts')).toBeVisible();
  g.expectNoErrors();
});
