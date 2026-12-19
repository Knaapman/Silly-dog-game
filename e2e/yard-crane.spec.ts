import { expect, test } from '@playwright/test';
import { Game } from './game';

test('Bouwplaats: a timed tap places one brick. Waiting, missing or holding the button cannot build a tower', async ({ page }) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-3)");
  await g.seconds(1);
  const crane = () =>
    page.evaluate(() => {
      const s = (window as any).__silly,
        yard = s.runtime.debugInfo.yard;
      return {
        count: yard.bricks.length,
        aligned: yard.aligned,
        launches: yard.launches,
        cues: s.scene.getObjectByName('Crane cue 0').visible,
        photos: s.useBook.getState().personal[0]
      };
    });
  const waitForTarget = async () => {
    for (let i = 0; i < 42; i++) {
      await g.seconds(0.09);
      if ((await crane()).aligned) return;
    }
    throw new Error('The crane never showed a green landing target');
  };
  await g.teleport(0, -6, 1, -2);
  await g.seconds(0.63);
  expect(await crane()).toMatchObject({ aligned: false, count: 0, cues: true });
  await g.tap('KeyR');
  await g.seconds(9.5);
  expect(await crane()).toMatchObject({ count: 0, launches: 0 });
  expect((await crane()).photos).not.toContain('crane');
  await waitForTarget();
  await g.hold('KeyR', 4.4);
  expect(await crane()).toMatchObject({ count: 1, launches: 0 });
  expect((await crane()).photos).toContain('crane');
  for (let n = 2; n <= 5; n++) {
    await waitForTarget();
    await g.tap('KeyR');
    await g.seconds(0.56);
    expect((await crane()).count).toBe(n);
    if (n === 3) expect((await crane()).photos).toContain('tower');
  }
  expect((await crane()).launches).toBe(1);
  await g.seconds(2);
  expect((await crane()).count).toBe(0);
  const counts = await page.evaluate(() => (window as any).__silly.playStats.activityRows().find((r: { key: string }) => r.key === 'Kraan').counts);
  expect(counts.goal).toBe(1);
  expect(counts.success).toBeGreaterThanOrEqual(5);
  expect(counts.attempt).toBeGreaterThan(counts.success);
  g.expectNoErrors();
});
