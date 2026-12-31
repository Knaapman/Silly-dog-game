import { afterEach, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { PlayerRuntime } from '../../src/game/runtime';
import { collect, cycle, readStreet, reef, resetStreet, underwater, useStreet } from '../../src/game/expansion/keepsakes';
import { pedalSpeed, pedalling } from '../../src/game/expansion/pedals';
import { cave, linePoint, planks, village, zipFrom, zipTo } from '../../src/game/expansion/woodland-art';
import { streetArt, terrace } from '../../src/game/expansion/village-art';
import { location } from '../../src/game/worldspace';

afterEach(resetStreet);

it('keeps rooms, clothing and car paint personal across reloads, handles invalid indexes', () => {
  expect(Array.from({length:5},()=>cycle(1,'outfit'))).toEqual([1,2,3,4,0]);
  expect(Array.from({length:3},()=>cycle(1,'car'))).toEqual([0,1,2]);
  expect(Array.from({length:3},()=>cycle(1,'toy'))).toEqual([1,2,0]);
  expect(Array.from({length:4},()=>cycle(1,'tree'))).toEqual([2,3,0,1]);
  cycle(1,'chair');
  cycle(1,'paint');
  cycle(1,'car');
  cycle(3,'toy');
  const raw = JSON.parse(JSON.stringify(useStreet.getState()));
  expect(readStreet(raw)).toEqual(useStreet.getState());
  expect(raw.rooms[1]).toMatchObject({chair:1,paint:2,car:0});
  expect(raw.rooms[0]).toMatchObject({chair:0,paint:0,toy:0,car:2});
  expect(raw.rooms[3].toy).toBe(1);
  raw.rooms[1].outfit = 'abc';
  raw.rooms[2].paint = 10;
  expect(readStreet(raw).rooms[1].outfit).toBe(0);
  expect(readStreet(raw).rooms[2].paint).toBe(2);
  delete raw.rooms[1].car;
  expect(readStreet(raw).rooms[1].car).toBe(2);
});

it('does not duplicate a fish when two children call at once', () => {
  expect(collect('fish',2)).toBe(true);
  expect(collect('fish',2)).toBe(false);
  expect(collect('gems',2)).toBe(true);
  expect(collect('gems',3)).toBe(false);
  expect(useStreet.getState()).toMatchObject({fish:4,gems:4});
  expect(readStreet({fish:8,gems:2.5})).toMatchObject({fish:0,gems:0});
  for (const [x,z] of reef) expect(underwater(x,z)).toBe(true);
  expect(underwater(40,-23)).toBe(false);
  expect(underwater(10,-29)).toBe(false);
});

it('returns a car to the garage on dismount, leaving a sibling untouched', () => {
  const p = {} as PlayerRuntime, q = {} as PlayerRuntime;
  pedalling.set(p,1);
  pedalling.set(q,2);
  expect(pedalSpeed(p,false)).toBeGreaterThan(1);
  expect(pedalSpeed(p,true)).toBe(1);
  expect(pedalSpeed(p,false)).toBe(1);
  expect(pedalSpeed(q,false)).toBeGreaterThan(1);
});

it('keeps the zipline in Springbos and both bridge landings at deck height', () => {
  const p = new Vector3();
  expect(linePoint(p,0).toArray()).toEqual(zipFrom);
  expect(linePoint(p,1).toArray()).toEqual(zipTo);
  for(let n=0;n<=100;n++) {
    linePoint(p,n/100);
    expect(location(-9,p).id).toBe(-9);
    expect(p.y-1.65).toBeGreaterThan(1);
  }
  const first=planks[0],last=planks[planks.length-1];
  expect(first.y-first.width/2*Math.sin(first.angle)).toBeCloseTo(4);
  expect(last.y+last.width/2*Math.sin(last.angle)).toBeCloseTo(4);
});

it('batches the village and forest scenery into bounded meshes', () => {
  for(const geo of [streetArt(),terrace('#ff4356'),village(true),cave(7)]) {
    geo.computeBoundingSphere();
    expect(geo.boundingSphere!.radius).toBeLessThan(42);
    expect(geo.attributes.position.count).toBeLessThan(40000);
    expect(geo.attributes.color.count).toBe(geo.attributes.position.count);
    geo.dispose();
  }
});
