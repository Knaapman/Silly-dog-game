import { PerspectiveCamera, Vector3 } from 'three';
import { expect, it } from 'vitest';
import { clearOfAttractions } from '../../src/game/festival/clearings';
import { animalFrame, placeLabel } from '../../src/game/label-layout';
import { plants } from '../../src/game/lands/landscape';
import { branches, lanes, riverZ } from '../../src/game/lands/park-plan';
import { clearOfSigns, signposts } from '../../src/game/lands/signposts';
import { crossings } from '../../src/game/worldspace';

it('keeps a sign in each direction on dry verges outside buildings, fields and paths', () => {
  expect(signposts).toHaveLength(2 * crossings.length);
  const paths = [...lanes, ...branches].flat();
  for (const [i, p] of signposts.entries()) {
    const crossing = crossings[Math.floor(i/2)];
    expect(p.to).toBe(i%2 === 0 ? crossing.b : crossing.a);
    const id = p.x + ',' + p.z;
    expect(clearOfAttractions(p.x,p.z,2),id).toBe(true);
    expect(Math.abs(p.z-riverZ(p.x)),id).toBeGreaterThan(6);
    expect(Math.min(...paths.map(([x,z]) => Math.hypot(x-p.x,z-p.z))),id).toBeGreaterThan(3);
    expect(Math.min(...lanes[Math.floor(i/2)].map(([x,z]) => Math.hypot(x-p.x,z-p.z))),id).toBeLessThan(7);
  }
});

it('reserves the width of the entire sign when planting trees and shrubs', () => {
  expect(plants.length).toBeGreaterThan(0);
  for (const p of plants) expect(clearOfSigns(p.x,p.z,(p.tree ? 2.8 : 1.4)*p.size)).toBe(true);
});

it('can hide a sign across a child without hiding it in a different camera', () => {
  const camera = new PerspectiveCamera(55,.89,.1,80);
  camera.position.set(0,0,10);
  camera.updateMatrixWorld();
  const animal = new Vector3(0,-.5,0);
  const sign = {x:.44,y:.44,w:.12,h:.12};
  expect(placeLabel(sign,[animalFrame(camera,animal,1)!],false)).toBeUndefined();
  camera.position.x = 3;
  camera.updateMatrixWorld();
  expect(placeLabel(sign,[animalFrame(camera,animal,1)!],false)).toEqual(sign);
  expect(animalFrame(camera,new Vector3(0,0,11),1)).toBeUndefined();
});
