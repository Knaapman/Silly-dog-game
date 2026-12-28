import { test, expect } from '@playwright/test';
import { Game } from './game';

test('fair booth: each press throws once, and the five ducks require timing and sideways movement', async ({ page }) => {
  const g = new Game(page);
  await page.goto('/?test=1&fixture=complete');
  await page.waitForFunction(() => !!(window as any).__silly?.scene?.getObjectByName('World De buurt') && !!(window as any).__silly.step);
  await g.state("g=>g.start('kb1',false,-8)");
  await page.waitForFunction(() => !!(window as any).__silly.scene.getObjectByName('Vijvereendjes'));
  const state = () =>
    page.evaluate(() => {
      const s = (window as any).__silly;
      const guide = s.scene.getObjectByName('Mikpunten').children[0];
      return {
        ready: guide.visible && guide.children[1].visible,
        ball: s.scene.getObjectByName('Gooiballen').children[0].visible,
        ducks: s.scene.getObjectByName('Vijvereendjes').children.filter((d: any) => d.visible).length,
        won: s.useBook.getState().found.includes('prize')
      };
    });
  const aim = async (x: number) => {
    await g.teleport(0, x, 1, -5.7);
    await g.seconds(0.5);
    for (let i = 0; i < 80; i++) {
      if ((await state()).ready) {
        await g.seconds(0.05);
        if ((await state()).ready) return;
      }
      await g.seconds(0.08);
    }
    throw Error('No open shot from ' + x);
  };
  const resume = async (id: string) => page.evaluate((id) => {
    const api = (window as any).__silly;
    const step = api.activities.find((q: any) => q.id === id).steps.findIndex((s: any) => s.action === 'toss');
    const players = api.useCampaign.getState().players.slice();
    players[0] = { ...players[0], active: id, progress: { ...players[0].progress, [id]: step } };
    api.useCampaign.setState({ players });
  }, id);
  const progress = () => page.evaluate(() => (window as any).__silly.useCampaign.getState().players[0].progress);
  await g.seconds(0.85);
  await resume('ducks');
  await aim(0);
  await page.keyboard.down('KeyR');
  await g.seconds(0.14);
  expect((await state()).ball).toBe(true);
  expect((await progress()).ducks).toBe(1);
  await g.seconds(0.8);
  expect(await state()).toMatchObject({ ducks: 4, ball: false });
  expect((await progress()).ducks).toBe(2);
  await g.seconds(2);
  await page.keyboard.up('KeyR');
  await resume('hotel');
  for (let i = 0; i < 7; i++) {
    await g.tap('KeyR');
    await g.seconds(0.78);
  }
  expect(await state()).toMatchObject({ ducks: 4, won: false });
  expect((await progress()).hotel).toBe(6);
  for (const x of [-3.6, -1.8, 1.8, 3.6]) {
    await aim(x);
    await g.tap('KeyR');
    await g.seconds(0.79);
  }
  expect(await state()).toMatchObject({ ducks: 0, won: true });
  expect(await progress()).toMatchObject({ ducks: 2, hotel: 7 });
  await g.seconds(5.2);
  for (const x of [-3.6, 3.6, 0]) {
    await g.teleport(0, x, 1, -5.7);
    await g.seconds(0.55);
    await g.tap('KeyR');
    await g.seconds(0.8);
  }
  expect(await page.evaluate(() => (window as any).__silly.scene.getObjectByName('Duck rainbow').visible)).toBe(true);
  const counts = await page.evaluate(() => (window as any).__silly.playStats.activityRows().find((r: { key: string }) => r.key === 'Eendjes').counts);
  expect(counts.goal).toBe(1);
  expect(counts.success).toBeGreaterThanOrEqual(5);
  expect(counts.attempt).toBeGreaterThan(counts.success);
  g.expectNoErrors();
});
