import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { magic } from '../../src/game/drawing/sketch';
import { atGate, daycarePose, gate, yard } from '../../src/game/play/daycare-layout';

const saved = new Map<string, string>();
beforeEach(() => {
  saved.clear();
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key)
    }
  });
});
afterEach(() => vi.unstubAllGlobals());

async function openPark() {
  vi.resetModules();
  const friends = await import('../../src/game/play/companion-state');
  const drawings = await import('../../src/game/drawing/gallery');
  const gardens = await import('../../src/game/play/Companions');
  return { ...friends, ...drawings, ...gardens };
}

it('remembers daycare per colour on reopening, while a brief wait ends', async () => {
  const park = await openPark();
  park.bringToLife(0, magic(5));
  park.adopt(1, '#11dd33');
  park.bringToLife(2, magic(2));
  park.setPetMode(0, 'daycare');
  park.setPetMode(1, 'daycare');
  park.setPetMode(2, 'wait');
  park.setPetMode(3, 'daycare'); // no companion
  const again = await openPark();
  expect(again.useCompanions.getState().modes).toEqual(['daycare', 'daycare', 'follow', 'follow']);
  again.setPetMode(0, 'follow');
  again.care(1, 0, { fed: 3, hat: 2 });
  const collected = await openPark();
  expect(collected.petMode(0)).toBe('follow');
  expect(collected.petMode(1)).toBe('daycare');
  expect(collected.home(1).residents[0]).toMatchObject({ fed: 3, hat: 2 });
  collected.clearHomes();
  expect(collected.petMode(1)).toBe('follow');
  expect(saved.has('silly-park:play:daycare:v1:1')).toBe(false);
});

it('keeps a draft separate, and never parks a new drawing or a different dinosaur by accident', async () => {
  const park = await openPark();
  park.adopt(0, '#ee4266');
  park.adopt(0, '#00cc88');
  park.bringToLife(0, magic(3));
  park.setPetMode(0, 'daycare');
  park.saveDraft(0, magic(2));
  park.saveHome(0, { active: 1 });
  expect(park.petMode(0)).toBe('daycare');
  park.bringToLife(0, magic(4), 0);
  expect(park.petMode(0)).toBe('follow');
  park.setPetMode(0, 'daycare');
  park.chooseDrawing(0, -1);
  expect(park.selectedPet(0)).toBe('dino:1');
  expect(park.petMode(0)).toBe('follow');
  park.setPetMode(0, 'wait');
  park.saveHome(0, { active: 0 });
  expect(park.petMode(0)).toBe('follow');
  saved.set('silly-park:play:daycare:v1:0', JSON.stringify('drawing:0'));
  expect((await openPark()).petMode(0)).toBe('follow');
});

it('anchors waiting to the park and takes a fresh spot on the next command', async () => {
  const p = await openPark();
  p.adopt(0, '#11dd33');
  const here = { x: 8, y: 1, z: 2 };
  p.setPetMode(0, 'wait');
  p.waitPose(0, -4, here, 1);
  expect(p.waitPose(0, -5, here, 2)).toEqual({ x: -120, y: 1, z: -108, yaw: 1 });
  p.setPetMode(0, 'follow');
  p.setPetMode(0, 'wait');
  expect(p.waitPose(0, -5, here, 2)).toEqual({ ...here, yaw: 2 });
});

it('takes all four friends past the food, water and toys without leaving the yard', () => {
  expect(atGate(gate.x, gate.z)).toBe(true);
  expect(atGate(yard.x, yard.z)).toBe(false);
  const activities = new Set<string>();
  for (let t = 0; t < 34; t += .2) {
    const poses = [0, 1, 2, 3].map(slot => daycarePose(slot, t));
    for (const pose of poses) {
      activities.add(pose.action);
      expect(Math.abs(pose.x - yard.x)).toBeLessThan(2.4);
      expect(Math.abs(pose.z - yard.z)).toBeLessThan(3.2);
      for (const other of poses) if (other !== pose) {
        expect(Math.hypot(pose.x - other.x, pose.z - other.z)).toBeGreaterThan(1.3);
      }
    }
  }
  expect(activities).toEqual(new Set(['eat', 'drink', 'walk', 'rest', 'play']));
});
