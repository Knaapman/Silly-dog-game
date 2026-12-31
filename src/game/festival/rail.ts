import { CatmullRomCurve3, Vector3 } from 'three';
import type { Vec2 } from '../layout';
import { zone } from '../worldspace';

// Park coordinates. The train calls at the edge of each district, away from
// the toy stalls, the ice pond, the pirate ship and the jumping mushrooms.
export const stations = [
  [-1,33,35], [-5,11,69], [-3,-91,73], [-4,-78,29], [-2,-78,-79],
  [-6,-17,-74], [-8,85,-90], [-7,73,-16], [-9,82,56]
].map(([id,x,z]) => {
  const {hue,name} = zone(id);
  return {id,x,z,hue,name};
});

export function route(rail: number) {
  const n = Math.min(9, Math.max(0, Math.trunc(rail)));
  const open = stations.slice(0, n + 1).map((_, i) => i);
  // With an unfinished line the driver returns the way they came.
  return n === 9 ? [...open, 1] : [...open, ...open.slice(1, -1).reverse()];
}

export const terminus = (edge: number) => edge === 8 ? 1 : edge + 1;
// Shaped approaches keep the station throats clear. The south viaduct
// follows the river bank between the orchard and the three play fields.
// All intermediate points are *world* points, never relative to a player.
const bends: Vec2[][] = [
  [[33,42],[28,49],[15,55],[11,61]],
  [[1,69],[-13,64],[-40,63],[-63,64],[-81,72]],
  [[-91,64],[-84,55],[-74,46],[-74,37]],
  [[-77,19],[-65,-1],[-64,-45],[-69,-61],[-78,-71]],
  [[-67,-79],[-52,-71],[-31,-70],[-23,-73]],
  [[-9,-74],[13,-70],[43,-69],[63,-77],[76,-88]],
  [[85,-82],[77,-67],[69,-49],[72,-28]],
  [[73,-4],[72,21],[80,37],[82,47]],
  [[73,56],[60,56],[45,62],[26,64],[18,68]]
];
function point(s: typeof stations[number]) { return new Vector3(s.x,0,s.z); }
const tracks = bends.map((knots,i) => {
  const to = terminus(i);
  const curve = new CatmullRomCurve3([
    point(stations[i]), ...knots.map(([x,z]) => new Vector3(x,0,z)), point(stations[to])
  ]);
  const length = curve.getLength();
  return {curve,length,to};
});
const track = (from:number,to:number) => tracks[terminus(from) === to ? from : to];
export const interval = (from:number,to:number) => track(from,to).length;

// One arc length parameter for riders, rails and map, in either direction.
// Leave a level three metres at each end for a turning locomotive.
export function railPoint(from:number, to:number, fraction:number, out=new Vector3()) {
  if (fraction<=0 || fraction>=1) {
    const s = stations[fraction<=0 ? from : to];
    return out.set(s.x,.13,s.z);
  }
  const span = track(from,to);
  span.curve.getPointAt(span.to===to ? fraction : 1-fraction,out);
  const distance = Math.min(fraction,1-fraction)*span.length;
  const ramp = Math.max(0,Math.min(1,(distance-3)/Math.min(19,span.length/2-3)));
  out.y = .13 + 7.3*ramp*ramp*(3-2*ramp);
  return out;
}

// Close samples give the landscaping pass a continuous buffer even on bends.
const corridor = tracks.flatMap(({curve,length})=>curve.getSpacedPoints(Math.ceil(length)));
export function clearOfRail(x:number,z:number,radius:number) {
  return !stations.some(s=>(s.x-x)**2+(s.z-z)**2 < (radius+4.2)**2) &&
    !corridor.some(p=>(p.x-x)**2+(p.z-z)**2 < (radius+1.9)**2);
}
