import { dinoGarden, nursery, pirateBay, stage } from '../campaign/catalog';
import { club } from '../play/club-rewards';
import { yard } from '../play/daycare-layout';
import { roomX, roomZ } from '../village/bedroom-plan';
import { balloonField } from '../world/balloon-flight';
import { zone } from '../worldspace';
import { bridge } from './bridge';

type Award = 'homesick'|'rescued'|'hotel'|'rocket'|'treasure'|'cake';
function landmark(id:Award,area:number,x:number,z:number,title:string,w:number,d:number) {
  const origin=zone(area);
  return {id,x:origin.x+x,z:origin.z+z,title,w,d};
}

// Half extents include the residents' play space, the coin circle or the
// counter. The hotel is past the garden, well off the west footpath.
export const rewards=[
  landmark('rescued',-4,nursery.x,nursery.z,'Babydino’s',4.4,3.35),
  landmark('homesick',-1,dinoGarden.x,dinoGarden.z,'Dinotuin',4.4,3.35),
  landmark('hotel',-1,-47,39,'Dierenhotel',4.4,3.35),
  landmark('cake',-1,-6,42,'Bakkerij',2.85,3.1),
  landmark('treasure',-7,pirateBay.x,pirateBay.z,'Piratenbaai',5.1,5.1),
  landmark('rocket',-2,21,22,'Sterrenvlucht',2.5,2.5)
];
export type RewardSite = typeof rewards[number];
export const beachStage = {x: zone(-7).x-16, z: zone(-7).z-26};
export const fields = [
  {area:-1,x:38,z:14}, {area:-3,x:49,z:-13}, {area:-9,x:-46,z:-33}
];

const plot=(x:number,z:number,w:number,d:number) => ({x,z,w,d});
const plots=[
  ...rewards,
  plot(balloonField.x,balloonField.z,5,5),
  // Stage, audience and the two rows of world-adventure tickets.
  plot(stage.x,stage.z+1,7.2,10.5),
  plot(stage.x,stage.z-7,9.4,3.65),
  plot(beachStage.x,beachStage.z+4,7.2,7.4),
  // Keep the walking lanes between buildings free.
  ...roomX.map(x => plot(x,(roomZ-40)/2,6,9)),
  ...[-22,-9,9,22].map(x => plot(x,32,4.55,3.7)),
  ...[-23,22].map(x => plot(x,40.5,4.55,3.35)),
  plot(-16,27,1.55,2), plot(-16.4,34.49,1.2,.8), plot(-4.53,33.36,1.45,.8),
  plot(club.x,club.z,7.5,5.6), plot(yard.x,yard.z+1,3.9,5.2),
  plot(bridge.x,bridge.z,18,bridge.halfWidth)
];
const pitches = fields.map(({area,x,z})=>({x:zone(area).x+x,z:zone(area).z+z}));

// Used before planting or adding scenery. Work in absolute park space,
// regardless of which district was mounted first.
export function clearOfAttractions(x:number,z:number,radius:number) {
  return !plots.some(p => Math.abs(x-p.x)<p.w+radius && Math.abs(z-p.z)<p.d+radius) &&
    !pitches.some(p => (x-p.x)**2+(z-p.z)**2 < (8.5+radius)**2);
}
