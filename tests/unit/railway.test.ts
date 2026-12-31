import { expect, it } from 'vitest';
import { byId } from '../../src/game/campaign/catalog';
import { clearOfAttractions } from '../../src/game/festival/clearings';
import { clearOfRail, interval, railPoint, stations, terminus } from '../../src/game/festival/rail';
import { chooseExit, direction, railService } from '../../src/game/festival/rail-controls';
import { pierFits, supports } from '../../src/game/festival/rail-piers';
import { trees as orchard } from '../../src/game/lands/farm-fields';
import { trees as forest } from '../../src/game/lands/wildwood-art';
import { clearOfSigns } from '../../src/game/lands/signposts';
import { plants } from '../../src/game/lands/landscape';
import { location, zone } from '../../src/game/worldspace';

it('maps every switch to a real, distinct track with a sensible automatic continuation', () => {
  for (let rail=1;rail<=9;rail++) {
    const {exits,automatic}=railService(rail);
    for(const [i,options] of exits.entries()){
      if(!options.length) continue;
      expect(new Set(options.map(e=>e.direction)).size).toBe(options.length);
      expect(options.map(e=>e.to)).toContain(automatic(i));
      for(const {to} of options) {
        expect(exits[to].some(e=>e.to===i)).toBe(true);
        const next=automatic(to,i);
        expect(exits[to].some(e=>e.to===next)).toBe(true);
        if(exits[to].length>1) expect(next).not.toBe(i);
      }
    }
  }
  const {exits,automatic}=railService(9);
  expect(exits[1]).toEqual([{direction:'left',to:2},{direction:'up',to:0},{direction:'right',to:8}]);
  expect(automatic(1,0)).toBe(2);
  expect(automatic(8,1)).toBe(7);
  expect(direction(.2,-.12)).toBeNull();
  expect(direction(.7,-.7)).toBeNull();
  expect(chooseExit(exits[1],null,direction(.97,.03),false)).toBe(8);
  expect(chooseExit(exits[1],'left','left',true)).toBe(2);
  expect(chooseExit(exits[8],'left','left',true)).toBeUndefined();
});

it('keeps the approach to each of the nine stations and the train activities in the right district',()=>{
  const steps=byId.get('train')!.steps.slice(2);
  stations.forEach(({x,z,id,name},i)=>{
    expect(location(-1,{x,z:z+1.6}).id,name).toBe(id);
    expect(clearOfAttractions(x,z,3.3),name).toBe(true);
    expect(clearOfSigns(x,z,3.4),name).toBe(true);
    const step=steps[i];
    if(!step) return;
    expect(step.area,name).toBe(id);
    const origin=zone(id);
    expect(Math.hypot(step.x+origin.x-x,step.z+origin.z-z),name).toBeCloseTo(5);
  });
});

it('routes rails and supports clear of fields, buildings, water edges, signs and tall scenery',()=>{
  const obstacles = [
    [-98,-31,8], // volcano
    [-30,-97,17], // skating pond
    [-91,-92,8], // cloud race
    [91,-17,11], // pirate ship
    [99,-8,6], [38,82,6], // portals
    [-82,39,6], // palms beside the valley
    ...orchard.map(([x,z])=>[x,z+110,4.6]),
    ...forest.map(([x,z])=>[x+116,z+102,5.5])
  ];
  for (const [i,s] of stations.entries()) {
    const end=terminus(i);
    const n=Math.ceil(interval(i,end)*2);
    for(let k=0;k<=n;k++){
      const {x,z}=railPoint(i,end,k/n);
      const note=s.name+' '+x.toFixed(1)+','+z.toFixed(1);
      expect(clearOfAttractions(x,z,1.7),note).toBe(true);
      expect(clearOfSigns(x,z,1.7),note).toBe(true);
      expect(obstacles.find(([a,b,r])=>Math.hypot(x-a,z-b)<r),note).toBeUndefined();
    }
    for(const f of supports(i)){
      const p=railPoint(i,end,f);
      expect(pierFits(p.x,p.z)).toBe(true);
    }
  }
  for(const p of plants) expect(clearOfRail(p.x,p.z,p.size*(p.tree?2.8:1.4))).toBe(true);
});
