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

test('the first party update starts the story once and leaves personal artwork and home untouched',async ({page,context},info)=>{
  const file=info.outputPath('Silly-Park.html');
  execFileSync(process.execPath,['scripts/portable.mjs','.e2e-dist',file]);
  await context.setOffline(true);
  await page.addInitScript(()=>{
    if(location.protocol!=='file:'||localStorage.getItem('seeded-party'))return;
    localStorage.setItem('seeded-party','1');
    localStorage.setItem('silly-park:home:v1',JSON.stringify({pets:[1,0,0,0],pieces:[1,0]}));
    localStorage.setItem('silly-park:drawing:v1:0','kept');
    localStorage.setItem('silly-park:stories:v1',JSON.stringify({story1:{stage:3,mask:0},story2:{stage:1,mask:1},active:'story2'}));
  });
  await page.goto(pathToFileURL(file).href);
  await expect(page.getByRole('button',{name:'Play'})).toBeVisible({timeout:60000});
  const first=await page.evaluate(()=>({
    story:localStorage.getItem('silly-park:stories:v1'),
    campaign:JSON.parse(localStorage.getItem('silly-park:parkfeest:v1')!),
    drawing:localStorage.getItem('silly-park:drawing:v1:0'),
    pets:JSON.parse(localStorage.getItem('silly-park:home:v1')!).pets
  }));
  expect(first).toMatchObject({story:null,campaign:{done:[],chapter:1,visited:[-1]},drawing:'kept',pets:[1,0,0,0]});
  await page.evaluate(()=>{
    const data=JSON.parse(localStorage.getItem('silly-park:parkfeest:v1')!);
    data.players[0].progress.post=1;
    data.players[0].active='post';
    localStorage.setItem('silly-park:parkfeest:v1',JSON.stringify(data));
  });
  await page.reload();
  await page.getByRole('button',{name:'Play'}).click({timeout:60000});
  await page.getByTestId('animal-picker-go-0').click();
  await expect(page.getByTestId('parkquest-0')).toContainText('1/3',{timeout:60000});
});

test('a requested fresh start clears completed adventures exactly once, with the same game and browser', async ({ page, context }, info) => {
  const file = info.outputPath('Silly-Park.html');
  execFileSync(process.execPath, ['scripts/portable.mjs', '.e2e-dist', file], {
    env: { ...process.env, SILLY_PARK_RESTART: '20261227' }
  });
  await context.setOffline(true);
  await page.addInitScript(() => {
    if (location.protocol !== 'file:' || localStorage.getItem('seeded')) return;
    localStorage.setItem('seeded', 'true');
    localStorage.setItem('silly-park:progress:v1', JSON.stringify({ starsEver: 100 }));
    localStorage.setItem('silly-park:play:club:v1', JSON.stringify({ cabinet: ['story1', 'story2'] }));
    localStorage.setItem('silly-park:stories:v1', JSON.stringify({
      story1: { stage: 3, mask: 0 }, story2: { stage: 4, mask: 0 }
    }));
  });
  const adventures = async () => {
    await expect(page.getByRole('button', { name: 'Play' })).toBeVisible({ timeout: 60_000 });
    await page.keyboard.press('Space');
    await page.getByTestId('animal-picker-go-0').click({ timeout: 60_000 });
    await expect(page.getByTestId('player-badge-0')).toBeVisible({ timeout: 60_000 });
    await page.keyboard.press('v');
    await page.locator('[data-place=quests]').click();
    await page.getByLabel('Alle avonturen').click();
    await expect(page.locator('[data-quest=club]')).toContainText('0/5 bekers');
  };
  await page.goto(pathToFileURL(file).href);
  await adventures();
  const bear = page.locator('[data-quest=story1]');
  await expect(bear).not.toContainText('Nog eens spelen');
  await expect(page.locator('[data-quest=story2]')).not.toContainText('Nog eens spelen');
  await page.getByLabel('Volgende avonturen').click();
  await page.locator('[data-activity=post]').click();
  await expect(page.locator('[data-place=quests]')).toHaveCount(0);
  await page.reload();
  await adventures();
  await page.getByLabel('Volgende avonturen').click();
  await expect(page.locator('[data-activity=post]')).toHaveAttribute('aria-pressed','true');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('silly-park:parkfeest:v1')!));
  expect(saved.chapter).toBe(1);
  expect(saved.players[0].active).toBe('post');
});
