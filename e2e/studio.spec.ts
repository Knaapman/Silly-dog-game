import { expect, test } from '@playwright/test';
import { Game } from './game';

test('a USB HORI can make a pet with the stick and A, take it for a ride and dismount', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    (window as any).__silly.useSettings.getState().set({ buddy: false, quality: 'low' });
    (window as any).__addPad(0, '', 'HORIPAD S (Vendor: 0f0d Product: 00c1)');
  });
  await g.state("g=>g.start('pad0',false,-1)");
  await g.seconds(1);
  await g.teleport(0, -44, 1, -7.95);
  await g.seconds(.8);
  const stick = (x: number, z = 0) => page.evaluate(([x, z]) => {
    const pad = (window as any).__pads[0];
    pad.axes[0] = x;
    pad.axes[1] = z;
  }, [x, z]);
  await g.pad(0, 2);
  await expect(page.locator('[data-studio=draw]')).toBeVisible();
  for (const [tool, x] of [['magic', 1], ['life', -1]] as const) {
    await stick(x);
    await g.seconds(1.95);
    await stick(0);
    await g.seconds(.12);
    await expect(page.locator('[data-tool=' + tool + ']')).toHaveAttribute('data-cursor', 'true');
    await g.pad(0, 2);
  }
  await g.seconds(1);
  await expect(page.locator('[data-studio=draw]')).toHaveCount(0);
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-5));
  await g.seconds(2);
  const riding = () => page.evaluate(() => (window as any).__silly.scene.getObjectByName('Tekenvriend 0')?.userData.riding);
  await g.pad(0, 3, .72);
  expect(await riding()).toBe(true);
  const before = await g.player();
  await stick(0, 1);
  await g.seconds(.8);
  await stick(0);
  expect((await g.player()).z).toBeGreaterThan(before.z + 3);
  await g.pad(0, 2);
  await g.seconds(1);
  expect(await riding()).toBe(false);
  g.expectNoErrors();
});

test('one artist, two viewers and a free player share the night park and replay a real drawing', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open(11, { on: ['night', 'weather'] });
  await page.evaluate(() => {
    (window as any).__silly.useSettings.getState().set({ night: 'night', buddy: false, quality: 'low' });
    (window as any).__addPad(0, 'standard', 'Xbox Pad');
    (window as any).__addPad(1, 'standard', 'Stadia Controller');
  });
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.join('kb2');
  await g.join('pad0');
  await g.join('pad1');
  await page.evaluate(() => (window as any).__silly.useJourney.getState().visit(-1, 'club'));
  await g.seconds(1);
  await g.teleport(0, -44.1, 1, -7.9);
  await g.seconds(1);
  await g.tap('Space');
  const paper = page.locator('[data-studio=draw]');
  await expect(paper).toHaveCount(1);
  // The magic wand starts a drawing. The next tool default is the golden star.
  for (const key of ['KeyR', 'Space', 'KeyR', 'Space']) await g.tap(key);
  await g.seconds(3.2);
  await expect(paper).toHaveCount(0);
  const status = () => page.evaluate(() => {
    const s = (window as any).__silly, film = s.useCinema.getState();
    const drawing = s.useGallery.getState().albums[0].drawings[0];
    return {
      ...s.useStudio.getState(), groups: s.views.useViews.getState().groups,
      saved: !!drawing, paused: film.paused, playing: film.current?.kind,
      matched: !!drawing && film.program.some((clip: any) => clip.kind === 'drawing' && clip.night &&
        JSON.stringify(clip.sketch) === JSON.stringify(drawing))
    };
  });
  expect((await status()).saved).toBe(true);
  await g.teleport(3, -18, 1, 3);
  await g.teleport(1, -31.9, 1, -8.45);
  await g.teleport(2, -31.9, 1, -7.2);
  await g.seconds(.8);
  await g.tap('Enter');
  await g.pad(0, 0);
  await g.tap('Space');
  await g.seconds(.8);
  await expect(paper).toHaveCount(1);
  await expect(page.locator('[data-studio=film]')).toHaveCount(1);
  expect(await status()).toMatchObject({ editing: [0], watching: [1, 2], groups: [[0], [1, 2], [3]], matched: true });
  await g.tap('KeyR');
  await g.tap('Space');
  const x = (await g.player(3)).x;
  await g.pad(1, 15, .55);
  expect((await g.player(3)).x).toBeGreaterThan(x + .25);
  for (let i = 0; i < 15 && (await status()).playing !== 'drawing'; i++) await g.seconds(1);
  expect((await status()).playing).toBe('drawing');
  await g.seconds(2);
  await g.screenshot('test-results/magic-mixed.png');
  await g.tap('ShiftRight');
  await g.pad(0, 0);
  expect(await status()).toMatchObject({ editing: [0], watching: [2], paused: true });
  await g.pad(0, 1);
  await g.seconds(.2);
  expect(await status()).toMatchObject({ editing: [0], watching: [] });
  await page.evaluate(() => (window as any).__silly.useBook.getState().reset());
  await g.seconds(.2);
  expect(await status()).toMatchObject({ editing: [], watching: [], saved: false });
  expect(await page.evaluate(() => (window as any).__silly.useGallery.getState().albums[0].draft)).toBeNull();
  g.expectNoErrors();
});
