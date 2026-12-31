import { lanes, branches, riverZ } from '../lands/park-plan';
import { clearOfSigns } from '../lands/signposts';
import { clearOfAttractions } from './clearings';
import { interval, railPoint, terminus } from './rail';

const paths = [...lanes,...branches].flat();

export function pierFits(x:number,z:number) {
  return Math.abs(z-riverZ(x)) > 5.6 &&
    clearOfSigns(x,z,2) && clearOfAttractions(x,z,1.4) &&
    !paths.some(([a,b])=>(a-x)**2+(b-z)**2 < 4.1**2);
}

// Move a support along the rail if the ideal spacing would put its foot in
// a path, river or attraction. Leave a longer span where no safe spot fits.
export function supports(edge:number) {
  const to = terminus(edge), length = interval(edge,to);
  const bays = Math.ceil(length/20), result: number[] = [];
  for(let i=1;i<bays;i++) {
    for(let n=0;n<=16;n++) {
      const along = length*i/bays + Math.ceil(n/2)*(n%2 ? 1 : -1);
      const f=along/length;
      if (along<10 || length-along<10 || along-(result.at(-1)??0)*length<10) continue;
      const p=railPoint(edge,to,f);
      if (!pierFits(p.x,p.z)) continue;
      result.push(f);
      break;
    }
  }
  return result;
}
