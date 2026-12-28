import { expect, test } from 'vitest';
import { buttonX, choice, festivalCue, listenToFestival, stage } from '../../src/game/festival/cues';
import { byId } from '../../src/game/campaign/catalog';
import { interval, railPoint, route, stations, terminus } from '../../src/game/festival/rail';
import { gateTime, orbit, turns } from '../../src/game/festival/star-route';
import { garland, podium, starburst } from '../../src/game/festival/stage-art';
import { bakery, cake, coin, hoop, lodge, pirateCove, rocketDock, ship } from '../../src/game/festival/reward-art';
import { zone } from '../../src/game/worldspace';

test('the three final steps coincide with the physical controls and replay uses the original slot', () => {
  const steps=byId.get('feast')!.steps.slice(-3);
  expect(steps.map(s=>s.action)).toEqual(['lights','music','fireworks']);
  steps.forEach((s,i)=>expect([s.x,s.z]).toEqual([stage.x+buttonX(i),stage.z+4]));
  const received:string[]=[];
  const off=listenToFestival((slot,kind)=>received.push(slot+'-'+kind));
  festivalCue(2,'music');
  festivalCue(0,'concert');
  off();
  festivalCue(1,'fireworks');
  expect(received).toEqual(['2-music','0-concert']);
  const pattern=[1,0,1,1,0,1,0,0];
  expect(pattern.map((_,i)=>choice(pattern,i))).toEqual(pattern);
  expect(new Set(pattern.map((_,i)=>choice([],i)))).toEqual(new Set([0,1]));
});

test('each unfinished railway serves all open stations in both directions and returns home', () => {
  expect(new Set(stations.map(s=>s.id)).size).toBe(9);
  for(let n=1;n<=9;n++) {
    const line=route(n);
    expect(line[0]).toBe(0);
    expect(new Set(line).size).toBe(Math.min(9,n+1));
    const possible=Array.from({length:n},(_,i)=>[i,terminus(i)]);
    line.forEach((a,i)=>{
      const b=line[(i+1)%line.length];
      expect(possible.some(pair=>pair.includes(a)&&pair.includes(b)&&a!==b)).toBe(true);
      expect(interval(a,b)).toBeGreaterThan(30);
      expect(railPoint(a,b,0).toArray()).toEqual([stations[a].x,.13,stations[a].z]);
      expect(railPoint(a,b,1).toArray()).toEqual([stations[b].x,.13,stations[b].z]);
      expect(railPoint(a,b,.25).distanceTo(railPoint(b,a,.75))).toBeLessThan(1e-6);
      expect(railPoint(a,b,.5).y).toBeGreaterThan(6);
    });
  }
  expect(route(9)).toEqual([0,1,2,3,4,5,6,7,8,1]);
});

test('the spaceship stays inside Dromenland and lands even if the stick is held', () => {
  const district=zone(-2);
  for(const stick of [-1,0,1]) {
    expect(orbit(0,stick).distanceTo(orbit(1,stick))).toBeLessThan(.0001);
    for(let i=0;i<=200;i++) {
      const p=orbit(i/200,stick);
      expect(Math.abs(21+p.x)).toBeLessThan(district.w/2);
      expect(Math.abs(22+p.z)).toBeLessThan(district.h/2);
      expect(p.length()).toBeLessThan(48);
    }
  }
  turns.forEach((turn,i)=>expect(orbit(gateTime(i),turn).y).toBeGreaterThan(9));
});

test('all stage variants and postgame models have valid coloured meshes', () => {
  const art=[...Array.from({length:6},(_,i)=>podium(i+1)),garland(),starburst(),
    bakery(),cake('#f08632'),coin(),hoop(),lodge(false),lodge(true),pirateCove(),rocketDock(),ship()];
  for(const model of art) {
    expect(model.attributes.position.count).toBeGreaterThan(0);
    expect(model.attributes.position.count).toBe(model.attributes.color.count);
    model.computeBoundingSphere();
    expect(model.boundingSphere?.radius).toBeLessThan(14);
    model.dispose();
  }
});
