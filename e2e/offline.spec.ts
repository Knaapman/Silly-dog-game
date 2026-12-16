import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { expect, test } from '@playwright/test';
import { BUILT_PORT } from '../playwright.config';

// The built game (what `npm run play` serves) keeps all its files, so once it has been opened
// it starts again without the server or the internet: that's what the desktop icon relies on.
test('the built game installs its files and starts again offline', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const url = `http://127.0.0.1:${BUILT_PORT}/`;
  await page.goto(url);
  await page.waitForFunction(() => navigator.serviceWorker?.ready.then((r) => !!r.active), null, { timeout: 60_000 });
  // installable: a manifest with icons
  const manifest = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
  expect(manifest.icons.length).toBeGreaterThanOrEqual(3);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('canvas')).toHaveCount(1, { timeout: 60_000 });
  await expect(page).toHaveTitle('Silly Park');
  // the game itself runs: the title screen is up and the 3D view draws
  await page.waitForTimeout(3000);
  await page.screenshot({ path: 'test-results/offline.png' });
  expect(errors).toEqual([]);
});

test('the single-file download starts offline in a fresh browser, even from a path with spaces', async ({ page, context }, info) => {
  const file = info.outputPath('Mijn spellen', 'Silly-Park.html');
  execFileSync(process.execPath, ['scripts/portable.mjs', '.e2e-dist', file]);
  const url = pathToFileURL(file).href;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (req) => {
    if (req.url() !== url && /^(file|https?):/.test(req.url())) errors.push(req.url());
  });
  await context.setOffline(true);
  await page.goto(url);
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('Space');
  await page.getByTestId('animal-picker-go-0').click({ timeout: 60_000 });
  await expect(page.getByTestId('player-badge-0')).toBeVisible({ timeout: 60_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('grown-up-menu')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 60_000 });
  expect(errors).toEqual([]);
});
