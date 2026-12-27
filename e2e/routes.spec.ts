import { test, expect } from '@playwright/test';
import { Game } from './game';
import { courses, sprintLabel } from '../src/game/lands/courses';

for (const [key, c] of Object.entries(courses)) {
  test(c.name + ' from spawn with one call, a stick and jump', async ({ page }) => {
    const g = new Game(page);
    await g.withPads();
    await g.open();
    await page.evaluate((hori) => {
      const w = window as any;
      w.__addPad(0, 'standard', hori ? 'HORIPAD Mini' : 'Stadia Controller');
      w.__silly.useBook.setState({ found: ['wake', 'wash', 'roof', 'mud', 'ducks', 'splash'] });
      w.__silly.useSettings.getState().set({ quality: 'low', buddy: false });
    }, c.game === 'choir' || c.game === 'flock');
    await g.state("g=>g.start('pad0',false," + key + ')');
    await g.seconds(1);
    await page.locator('[title="Sound off"]').click();
    const result = await page.evaluate(async (c) => {
      const w = window as any,
        api = w.__silly;
      const obj = api.scene.getObjectByName(c.name).getObjectByName('Sprint 0');
      const report = [];
      const p = api.runtime.players.get(0);
      const jumpButton = c.game === 'choir' || c.game === 'flock' ? 1 : 0;
      const walk = async (x: number, y: number, z: number, jump: boolean) => {
        let jumped = false;
        for (let i = 0; i < 38; i++) {
          const dx = x - p.position.x,
            dz = z - p.position.z,
            d = Math.hypot(dx, dz);
          if (d < 0.58 && p.grounded && p.position.y > y - 0.8) break;
          const hop = jump && p.grounded && !jumped && d < (c.game === 'comets' ? 10 : c.game === 'flock' && y > 5 ? 7.5 : 5.5);
          if (hop) jumped = true;
          w.__press(0, jumpButton, hop);
          const f = d < 0.33 ? 0 : Math.min(1 / d, 0.43);
          w.__pads[0].axes[0] = dx * f;
          w.__pads[0].axes[1] = dz * f;
          await api.step(6, false);
        }
        w.__pads[0].axes[0] = w.__pads[0].axes[1] = 0;
        w.__press(0, jumpButton, false);
        await api.step(9, false);
      };
      for (let i = 0; i < c.points.length; i++) {
        const [x, y, z] = c.points[i];
        if (c.game === 'choir' && i === 8) await walk(-33, 3.7, 18, false);
        if (c.game === 'bowling' && i >= 6) {
          const [a, b, d] = c.points[i - 1];
          await walk((a + x) / 2, (b + y) / 2, (d + z) / 2, true);
        }
        await walk(x, y, z, i > 0 && y > p.position.y + 0.45);
        if (i === 0) {
          if (!obj.userData.invited || obj.userData.next) throw Error('Expected an invitation at the star');
          w.__press(0, 3, true);
          await api.step(1, false);
          w.__press(0, 3, false);
          await api.step(1, false);
        }
        report.push([i, obj.userData.next, ...p.position.toArray().map((n: number) => n.toFixed(1)), p.isLaunched(), obj.userData.bonus]);
        if (obj.userData.next !== (i + 1) % c.points.length) break;
      }
      await api.step(75, true);
      const finale = api.scene.getObjectByName(c.name).getObjectByName('Sprint finale 0');
      return { report, ...obj.userData, celebrated: finale.visible && finale.children.length > 0 };
    }, c);
    expect(result.message, JSON.stringify(result.report)).toContain(' s');
    expect(result).toMatchObject({ won: true, celebrated: true });
    const rows = await page.evaluate(() => (window as any).__silly.playStats.activityRows());
    const row = rows.find((r: { key: string }) => r.key === sprintLabel(c));
    expect(row.counts).toMatchObject({ start: 1, finish: 1 });
    expect(row.counts.finishSeconds).toBeGreaterThan(0);
    expect(row.counts.leave).toBeUndefined();
    if (c.game === 'flock') expect(result.picks).toEqual([1, 2, 3]);
    if (c.game === 'robot' || c.game === 'choir') expect(result.picks).toHaveLength(8);
    if (c.game === 'hatch') expect(result.bonus).toBe(c.points.length - 1);
    if (c.game === 'comets') expect(result.bonus).toBeGreaterThan(0);
    g.expectNoErrors();
  });
}
