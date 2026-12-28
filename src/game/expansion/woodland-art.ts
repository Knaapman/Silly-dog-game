import { CylinderGeometry, OctahedronGeometry, type Vector3 } from 'three';
import { Model } from '../village/market-models';
import type { Vec3 } from '../layout';
import { gems, swatches } from './keepsakes';

const wood='#a95d39', plank='#ea9d5a', cream='#ffefb9', gold='#ffc033', petrol='#137c79';
export const bridgeZ = 23;
export const west = -39.5, east=-26;
export const slope = Math.atan2(4,9.5), length = Math.hypot(4,9.5);
export const planks = Array.from({length:8},(_,i) => {
  const end = (k:number) => 4-.57*Math.sin(k*Math.PI/8);
  const a=end(i), b=end(i+1);
  return {x:-36.5+(i+.5)*7.5/8, y:(a+b)*.5, width:Math.hypot(7.5/8,b-a), angle:Math.atan2(b-a,7.5/8)};
});
export const zipFrom:Vec3=[-13,8.52,-18], zipTo:Vec3=[-38,2.95,9];
export function railY(u:number) {
  return zipFrom[1]*(1-u)+zipTo[1]*u - .44*Math.sin(Math.PI*u);
}
export function linePoint(v: Vector3,u:number) {
  return v.set(zipFrom[0]*(1-u)+zipTo[0]*u,railY(u),zipFrom[2]*(1-u)+zipTo[2]*u);
}
function bridge(m:Model) {
  for (const {x,y,width,angle} of planks) {
    m.box(plank,[x,y-.108,23],[width-.03,.21,2.84],0,[0,0,angle]);
    for (const s of [-1,1]) {
      const z=23+1.32*s;
      m.rod(wood,[x,y-.08,z],[x,y+.78,z],.05);
      m.box(cream,[x,y+.71,z],[width+.04,.067,.088],0,[0,0,angle]);
    }
  }
  for (let j=0;j<12;j++) {
    const u = (j+.5)/12;
    m.box(j%2 ? '#f5b668' : plank,[-26,4*(1-u)-.15,26+9.5*u-.05],[3.75,.31,length/12-.024],0,[slope,0,0]);
  }
  for (const s of [-1,1]) {
    const x=-26+s*1.79;
    m.rod(cream,[x,4.72,26],[x,.72,35.5],.068);
    for(let i=0;i<5;i++) m.rod(wood,[x,4-i-.07,26+i*2.375],[x,4.9-i,26+i*2.375],.072);
  }
}
function cabin(m:Model,x:number,c:string,complete:boolean) {
  for (let j=0;j<8;j++) m.box(j%2 ? '#f6bd6c':plank,[x-2.625+j*.75,3.8,23],[.73,.4,6]);
  for (const s of [-1,1]) {
    for (const d of [-1,1]) {
      m.rod(wood,[x+s*2.38,0,23+2.42*d],[x+s*2.38,6.65,23+2.42*d],.163);
      m.rod(wood,[x+s*2.38,2.25,23+2.42*d],[x,3.7,23],.19);
    }
    if (complete) {
      m.box(c,[x+s*1.55,7.22,23],[3.65,.29,6.67],0,[0,0,-s*.43]);
      m.oval('#79cb56',[x+s*2.62,6.88,21.5],[1.27,1.15,1.68]);
    }
  }
  if (complete) {
    m.rod(gold,[x,8,19.5],[x,8,26.5],.13);
    m.box(c,[x,5.21,20.38],[5.16,2.46,.21]);
    m.box(cream,[x,5.47,20.51],[2.66,1.55,.14]);
    for (const a of [-1,1]) for (const b of [-1,1])
      m.box('#8cdfee',[x+.61*a,5.47+.34*b,20.61],[1.09,.57,.09]);
  }
  m.oval(c,[x,4.009,23],[1.71,.031,1.38]);
  m.oval(cream,[x,4.044,23],[1.37,.024,1.08]);
}
function cable(m:Model) {
  for (let j=0;j<18;j++) {
    const pt=(i:number):Vec3=>[-13-25*i/18,railY(i/18),-18+27*i/18];
    m.rod('#513f4c',pt(j),pt(j+1),.065);
  }
  for (const [x,y,z] of [zipFrom,zipTo]) {
    const y0=y>6?6:0;
    for (const s of [-1,1]) {
      m.rod(wood,[x+s*1.4,y0,z],[x+s*1.4,y+.32,z],.13);
      m.oval(cream,[x+s*1.4,y+.32,z],[.19,.18,.19]);
    }
    m.rod(gold,[x-1.6,y,z],[x+1.6,y,z],.169);
    m.oval(gold,[x,y0+.074,z],[1.25,.04,1.12]);
  }
  m.rod(cream,[-38,2.95,9],[-38,2.55,9],.055);
  m.add(gold,new CylinderGeometry(.19,.42,.55,10),[-38,2.31,9],[0,0,0]);
  m.oval(wood,[-38,1.92,9],[.137,.14,.13]);
}
export function village(completed:boolean) {
  const m = new Model();
  cabin(m,west,'#e56a49',true);
  cabin(m,east,petrol,completed);
  bridge(m);
  cable(m);
  return m.finish();
}
export function pennant(slot:number,c:number) {
  const m = new Model();
  m.rod(wood,[0,0,0],[0,2.44,0],.053);
  m.oval(gold,[0,2.49,0],[.122,.13,.127]);
  m.box(swatches[c],[.47,1.94,0],[.91,.73,.106],.048);
  for (let j=0;j<=slot;j++) m.oval(cream,[.48+(j-slot*.5)*.168,1.9,.068],[.059,.08,.056]);
  return m.finish();
}
export function cave(mask:number) {
  const m = new Model();
  for(let j=0;j<10;j++) {
    const x=-35.6+j*1.9, c=j%2 ? '#706892' : '#627591';
    const y=4.32+Math.sin(j)*.25;
    m.oval(c,[x,y,16],[1.39,.93,3.66]);
    m.oval('#55a273',[x,y+.57,16],[1.35,.61,3.26]);
    if (j%3 === 0) for(const side of [-1,1]) {
      const z=side<0 ? 13.38 : 19.16;
      m.oval(c,[x,1.93,z],[.87,2.48,.61]);
      m.oval('#866697',[x,.47,z],[1.24,.75,.91]);
    }
    if(mask===7) m.oval('#ffe586',[x,3.27,16],[.14,.28,.14]);
  }
  for(const [i,[x,z]] of gems.entries()) {
    const c=mask&(1<<i) ? ['#ffb8ed','#7beee1','#ffdc56'][i] : '#9686d7';
    m.oval('#9079c9',[x,.095,z],[.89,.081,.92]);
    for(const s of [-1,0,1]) m.add(c,new OctahedronGeometry(.295).scale(1,s ? 1.67 : 2.83,1),
      [x+s*.42,s?.45:.74,z],[0,0,-s*.47]);
  }
  return m.finish();
}
export function pulley() {
  const m = new Model();
  m.oval('#f65667',[0,.012,0],[.23,.23,.14]);
  m.rod(cream,[0,0,0],[0,-.83,0],.067);
  m.rod(gold,[-.57,-.81,-.5],[.57,-.81,.5],.089);
  return m.finish();
}
