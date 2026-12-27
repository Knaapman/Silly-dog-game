import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import type { PlayerRuntime } from '../../src/game/runtime';
import { studioGroups, faceScreen } from '../../src/game/play/studio-views';
import { club } from '../../src/game/play/club-rewards';

const children = [0, 1, 2, 3].map(slot => ({ slot, position: new Vector3(slot, 0, 0) } as PlayerRuntime));

describe('shared clubhouse', () => {
  it('keeps the first viewer in control and other activities in their own panes', () => {
    const groups = studioGroups(children, { editing: [1], watching: [3, 0] }, [], 8, false);
    expect(groups.map(g => g.map(k => k.slot))).toEqual([[1], [2], [3, 0]]);
    const artists = studioGroups(children, { editing: [3, 0, 2, 1], watching: [] }, [], 8, false);
    expect(artists.map(g => g.map(k => k.slot))).toEqual([[0], [1], [2], [3]]);
  });

  it('lets the other players stay together or split by distance, excluding missing viewers', () => {
    const seats = { editing: [1], watching: [3] };
    const present = children.slice(0, 3);
    expect(studioGroups(present, seats, [], 8, false).map(g => g.length)).toEqual([2, 1]);
    expect(studioGroups(present, seats, [], 8, true).map(g => g.length)).toEqual([1, 1, 1]);
  });

  it.each([.42, 8 / 9, 16 / 9, 32 / 9])('fits the entire movie above the controls at aspect %f', aspect => {
    const camera = new PerspectiveCamera(45, aspect, .1, 200);
    faceScreen(camera, -1, aspect);
    camera.updateMatrixWorld();
    for (const x of [-4.16, 4.16]) for (const y of [-2.34, 2.34]) {
      const corner = new Vector3(club.x + x, 2.77 + y, club.z - 3.04).project(camera);
      expect(Math.abs(corner.x)).toBeLessThan(1);
      expect(corner.y).toBeLessThan(1);
      expect(corner.y).toBeGreaterThan(-.6);
      expect(Math.abs(corner.z)).toBeLessThan(1);
    }
  });
});
