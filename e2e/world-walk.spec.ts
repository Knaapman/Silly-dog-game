import { expect, test } from "@playwright/test";
import { Game } from "./game";
import { crossings, zone } from "../src/game/worldspace";
import { bridgeDeck } from "../src/game/festival/bridge";

test("a child walks to the farm, feeds a calf and reunites without moving their friend", async ({
  page,
}) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.7);
  await g.join("kb2");
  await g.teleport(0, 0, 1, 19);
  await g.teleport(1, -12, 1, 6);
  await g.seconds(0.8);
  const before = await g.player(1);
  await page.keyboard.down("KeyS");
  for (let i = 0; i < 16; i++) {
    await g.seconds(0.5);
    const p = await g.player(0);
    expect(p.y).toBeGreaterThan(0);
    if (p.z > 70) break;
  }
  await page.keyboard.up("KeyS");
  await g.seconds(0.65, true);
  expect((await g.player(0)).z).toBeGreaterThan(67);
  expect((await g.player(1)).x).toBeCloseTo(before.x, 0);
  await expect(page.getByTestId("split-frames")).toBeVisible();
  await g.teleport(0, 36, 1, 89.9);
  await g.seconds(0.65);
  await g.teleport(0, 35, 1, 99);
  await g.seconds(0.65);
  expect(
    await page.evaluate(
      () =>
        (window as any).__silly.scene.getObjectByName("Fed animal 0")?.visible,
    ),
  ).toBe(true);
  await g.tap("KeyN");
  await g.seconds(1);
  expect((await g.player(1)).z).toBeGreaterThan(91);
  expect(
    await page.evaluate(
      () => (window as any).__silly.useJourney.getState().island,
    ),
  ).toBe(-1);
  g.expectNoErrors();
});

test("each bridge has a walkable floor, on both banks and the middle, including the dream gates", async ({
  page,
}) => {
  test.setTimeout(300000);
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await page.evaluate(() =>
    (window as any).__silly.useBook.setState({
      found: ["wake", "egg", "cart", "ducks", "water", "mud"],
    }),
  );
  await g.seconds(0.75);
  for (const c of crossings) {
    for (const f of [-0.04, 0.5, 1.04]) {
      const x = c.ax + (c.bx - c.ax) * f,
        z = c.az + (c.bz - c.az) * f;
      const deck = bridgeDeck(x,z);
      await g.teleport(0, x, deck + 1, z);
      await g.seconds(0.65);
      const p = await g.player(0);
      const label = zone(c.a.id).name + " " + c.b.name + " " + f;
      expect(Math.hypot(x - p.x, z - p.z), label).toBeLessThan(2);
      expect(p.y - deck, label).toBeGreaterThan(0.28);
      expect(p.y - deck, label).toBeLessThan(1.3);
    }
  }
  g.expectNoErrors();
});

test("HORIPAD sticks can follow every bridge in both directions and the map shows both friends", async ({
  page,
}) => {
  test.setTimeout(300000);
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    (window as any).__addPad(0, "", "HORIPAD S (Vendor: 0f0d Product: 00c1)");
    (window as any).__silly.useBook.setState({
      found: ["wake", "egg", "cart", "ducks", "water", "mud"],
    });
  });
  await g.state("g=>g.start('pad0',false,-1)");
  await g.seconds(0.7);
  await g.join("kb2");
  const stick = (x: number, z: number) =>
    page.evaluate(
      ([x, z]) => {
        const axes = (window as any).__pads[0].axes;
        axes[0] = x;
        axes[1] = z;
      },
      [x, z],
    );
  for (const c of crossings) {
    for (const d of [1, -1]) {
      const dx = (d * (c.bx - c.ax)) / c.len,
        dz = (d * (c.bz - c.az)) / c.len;
      const x = d > 0 ? c.ax : c.bx,
        z = d > 0 ? c.az : c.bz;
      await g.teleport(0, x - 2 * dx, 1, z - 2 * dz);
      await g.seconds(0.6);
      await stick(dx, dz);
      let dist = 0;
      for (let i = 0; i < 24 && dist < c.len + 1; i++) {
        await g.seconds(0.4);
        const p = await g.player(0);
        expect(p.y).toBeGreaterThan(0.25);
        dist = (p.x - x) * dx + (p.z - z) * dz;
      }
      await stick(0, 0);
      await g.seconds(0.3);
      expect
        .soft(dist, c.a.name + " to " + c.b.name + " direction " + d)
        .toBeGreaterThan(c.len + 0.5);
    }
  }
  await page.getByTestId("map-button").click();
  await page.locator("[data-place=walk]").click();
  const map = page.getByRole("dialog", { name: "Wandelkaart" });
  await expect(map.locator("[data-walker]")).toHaveCount(2);
  await map.getByText("Terug", { exact: false }).click();
  await page.locator("[data-place=home]").click();
  await g.seconds(0.8);
  expect(Math.abs((await g.player(0)).z)).toBeLessThan(12);
  g.expectNoErrors();
});

test("bridge stars require manual jumps, keep partial progress and can be shared", async ({
  page,
}) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(0.7);
  await g.join("kb2");
  const row = () =>
    page.evaluate(() =>
      (window as any).__silly.scene
        .getObjectByName("Brugsterren")
        .children[8].children.map((s: any) => s.visible),
    );
  await g.teleport(0, 2.45, 1, 28.1);
  await g.teleport(1, -2.45, 1, 36.3);
  await g.seconds(1);
  expect(await row()).toEqual([true, true, true, true, true]);
  await g.tap("Space");
  await g.seconds(1);
  expect(await row()).toEqual([false, true, true, true, true]);
  await g.tap("Numpad0");
  await g.seconds(1);
  expect(await row()).toEqual([false, false, true, true, true]);
  g.expectNoErrors();
});

test("cut across the meadow and ford the river, away from marked paths", async ({
  page,
}) => {
  const g = new Game(page);
  await g.open();
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
  await g.join("kb2");
  await g.teleport(0, 42, 1, 29);
  await g.teleport(1, -12, 1, 6);
  await g.seconds(0.8);
  const friend = await g.player(1);
  const visit = () =>
    page.evaluate(() => (window as any).__silly.useJourney.getState().visitId);
  const before = await visit();
  await page.keyboard.down("KeyS");
  await page.keyboard.down("KeyD");
  for (let i = 0; i < 14; i++) {
    await g.seconds(0.5);
    const p = await g.player(0);
    expect(p.y).toBeGreaterThan(0.25);
    if (p.z > 60) break;
  }
  await page.keyboard.up("KeyD");
  await page.keyboard.up("KeyS");
  const end = await g.player(0);
  expect(end.x).toBeGreaterThan(70);
  expect(end.z).toBeGreaterThan(60);
  expect(await visit()).toBe(before);
  expect((await g.player(1)).x).toBeCloseTo(friend.x, 0);
  g.expectNoErrors();
});
