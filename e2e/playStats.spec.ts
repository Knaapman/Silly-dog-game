import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { Game } from './game';

test('parents can view and export aggregate activity, opt out and clear separately from Play log', async ({ page }) => {
  const game = new Game(page);
  await game.open();
  await game.start();
  await game.seconds(0.5, true);
  await page.evaluate(() => {
    const stats = (window as any).__silly.playStats;
    stats.clearPlayStats();
    stats.recordPlay('Boomtoppen 1', 'start');
    stats.recordPlay('Boomtoppen 1', 'retry', 2);
    stats.recordPlay('Boomtoppen 1', 'retry', 2);
    stats.recordPlay('Boomtoppen 1', 'finish');
    stats.recordPlay('Boomtoppen 1', 'star2');
  });
  await page.keyboard.press('Escape');
  const panel = page.getByTestId('playstats');
  await expect(panel).toContainText('deel 2 (2×)');
  await expect(panel).toContainText('1× gehaald');
  const download = page.waitForEvent('download');
  await page.getByTestId('playstats-save').click();
  const file = JSON.parse(readFileSync(await (await download).path(), 'utf8'));
  expect(file.sessions).toBeUndefined();
  expect(file.activities.find((r: { key: string }) => r.key === 'Boomtoppen 1').retries).toEqual([0, 2, 0]);
  await page.getByTestId('playstats-toggle').click();
  await expect(panel).toContainText('Tellen staat uit');
  const clear = page.getByTestId('playstats-clear');
  await clear.click();
  await expect(clear).toHaveText('Echt wissen?');
  await clear.click();
  await expect(panel).toContainText('Nog geen activiteiten geteld');
  await expect(page.getByTestId('playlog-save')).toBeAttached();
  game.expectNoErrors();
});
