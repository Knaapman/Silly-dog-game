import { Vector3 } from 'three';

// A closed tour within Dromenland. It takes off and lands at the same pad,
// even if the player never centres the stick again.
export const courseTime = 18;
export const turns = [-1, 0, 1, 1, 0, -1, 1, 0];
export const gateTime = (i: number) => .15+i*.1;
export const lateral = 2.3;
export function orbit(f:number, steer:number, out=new Vector3()) {
  const a=f*Math.PI*2;
  const lift=Math.min(1,Math.min(f,1-f)/.14);
  const r=18+lift*lateral*steer;
  return out.set(r*Math.cos(a)-18,.25+(11+1.4*Math.sin(2*a))*lift,r*Math.sin(a)-17*Math.sin(a*.5));
}
