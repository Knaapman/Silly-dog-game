import { expect, it } from 'vitest';
import { byId, stage } from '../../src/game/campaign/catalog';
import { invitation, sideTrips } from '../../src/game/campaign/guide';
import { clearOfAttractions, rewards } from '../../src/game/festival/clearings';
import { docks, keys } from '../../src/game/lands/beach-coast';
import { song, thickets } from '../../src/game/lands/dino-trails';
import { plants } from '../../src/game/lands/landscape';
import { lanes, riverZ } from '../../src/game/lands/park-plan';
import { zone } from '../../src/game/worldspace';

it('keeps the west road walkable and each world ticket individually selectable', () => {
  const tickets = sideTrips.map(invitation);
  expect(tickets).toHaveLength(7);
  const garden = rewards.find(r => r.id === 'homesick')!;
  const west = lanes[2];
  for (const [x,z] of west.filter(([x]) => x >= -52)) {
    expect(clearOfAttractions(x,z,2.5)).toBe(true);
  }
  for (const [i,t] of tickets.entries()) {
    for (const other of tickets.slice(i+1)) {
      expect(Math.hypot(t.x-other.x,t.z-other.z)).toBeGreaterThan(2*2.6);
    }
    // Keep the 2.6 m activation circle off the road and the physical
    // marker away from the back of the stage and the garden fence.
    expect(Math.min(...west.map(([x,z]) => Math.hypot(t.x-x,t.z-z)))).toBeGreaterThan(2.5+2.6);
    expect(t.z+1.36).toBeLessThan(stage.z-2.35);
    expect(Math.hypot(Math.max(0,Math.abs(t.x-garden.x)-garden.w),
      Math.max(0,Math.abs(t.z-garden.z)-garden.d))).toBeGreaterThan(1.36);
  }
});

it('reserves the new attractions even before their rewards are mounted', () => {
  for (const p of plants) {
    expect(clearOfAttractions(p.x,p.z,(p.tree ? 2.8 : 1.4)*p.size)).toBe(true);
  }
  for (const p of rewards) expect(clearOfAttractions(p.x,p.z,0)).toBe(false);
});

it('keeps the baby dinosaurs off the musical flowers and points every visitor to the new enclosure', () => {
  const pen = rewards.find(r => r.id === 'rescued')!;
  const x = pen.x-zone(-4).x, z = pen.z-zone(-4).z;
  for (const [a,b] of song) expect(Math.hypot(x-a,z-b)).toBeGreaterThan(Math.hypot(pen.w,pen.d)+2.18);
  for (const [a,b] of thickets) expect(Math.hypot(x-a,z-b)).toBeGreaterThan(11.5);
  for (const id of ['eggs','safari','hotel','homesick']) {
    expect(byId.get(id)!.steps).toContainEqual(expect.objectContaining({area:-4,x,z}));
  }
});

it('leaves room for the entire coin circle between the ferry, piano keys and river', () => {
  const bay = rewards.find(r => r.id === 'treasure')!;
  const x = bay.x-zone(-7).x, z = bay.z-zone(-7).z;
  for (const [a,,b] of keys) expect(Math.hypot(x-a,z-b)).toBeGreaterThan(bay.w+1.48);
  for (const {end} of docks) expect(Math.hypot(x-end[0],z-end[1])).toBeGreaterThan(bay.w+3);
  expect(riverZ(bay.x)-bay.z).toBeGreaterThan(bay.d+4);
  expect(byId.get('treasure')!.steps.at(-1)).toMatchObject({area:-7,x,z});
});
