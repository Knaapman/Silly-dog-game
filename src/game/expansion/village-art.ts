import { CylinderGeometry, TorusGeometry } from 'three';
import { Model } from '../village/market-models';
import { swatches, suitColours } from './keepsakes';

const milk = '#fff6db', ink = '#37364c', gold = '#ffcb3d', wood = '#c87b44', red = '#f05663', green = '#46aa74';
function fruit(m: Model, x: number, y: number, z: number, c: string) {
  m.oval(c,[x,y,z],[.26,.24,.245]);
  m.rod(wood,[x,y+.15,z],[x+.026,y+.34,z],.025);
  m.oval(green,[x-.09,y+.29,z],[.13,.052,.084],[0,0,-.43]);
}
function couch(m: Model,x: number,y: number,z: number,c: string, style: number) {
  for (const d of [-1,1]) {
    m.box(wood,[x+d*.75,y+.17,z],[.18,.34,.65]);
    m.box(c,[x+d*.89,y+.58,z],[.31,.72,1.21],.12);
  }
  m.box(milk,[x,y+.47,z],[1.68,.37,1.14],.13);
  m.box(c,[x,y+.85,z-.49],[1.92,1.08,.27],.11);
  for (const d of [-1,1])
    m.oval(style === 2 ? gold : milk,[x+d*.46,y+1,z-.34],[.32,.29,.12],[0,0,d*.28]);
  if (style === 0 || style === 3) {
    for (const d of [-1,1])
      m.oval(c,[x+d*.57,y+1.47,z-.54],[.21,style === 3 ? .49 : .24,.13],[0,0,-d*.19]);
    m.oval(ink,[x,y+1,z-.27],[.12,.08,.066]);
  }
}
function booth(m: Model,x: number,c: string) {
  m.box(c,[x,.04,40.5],[9,.075,6.6]);
  m.box('#ffedbd',[x,.08,40.5],[8.65,.03,6.2]);
  m.box(c,[x,1.22,37.9],[8.6,2.4,.31]);
  for (const d of [-1,1]) {
    m.box(milk,[x+d*4,1.64,38.52],[.22,3.2,.22]);
    m.rod(gold,[x+4*d,1.75,38.6],[x+4*d,3.3,40.33],.09);
  }
  for (let j=-4;j<=4;j++) {
    const stripe = j%2 === 0 ? c : milk;
    m.box(stripe,[x+j,3.3,39.12],[1,.26,3.23],0,[.147,0,0]);
    m.oval(stripe,[x+j,3.02,40.7],[.515,.35,.12]);
  }
  m.add(milk,new CylinderGeometry(1.3,1.3,.25,18),[x,3.51,40.79],[Math.PI/2,0,0]);
}
export function streetArt() {
  const m = new Model();
  for (const x of [-23,22]) {
    m.box('#ffdc97',[x,.025,36.16],[7.6,.03,1.96]);
    for (let i=0;i<5;i++) m.box(milk,[x+(i-2)*1.45,.05,36.32],[.98,.024,.37]);
  }
  // The actual groceries are loose world items. Their crates can be emptied
  // and refilled without detaching them from the rest of the park.
  booth(m,-23,green);
  for (const s of [-1,0,1]) {
    const x = -23+s*2.4;
    m.box(wood,[x,.37,39.47],[2.12,.74,1.34]);
    for (const d of [-1,1]) {
      m.box('#ffbf72',[x,.86,39.47+d*.61],[2.12,.25,.13]);
      for (let i=-1;i<=1;i++) fruit(m,x+i*.59,.998,39.45+d*.28,[red,gold,'#9bca41'][s+1]);
    }
    m.oval('#ffd86c',[x,.11,41],[.76,.04,.76]);
  }
  m.oval(red,[-23,3.49,40.98],[.68,.6,.21]);
  m.oval(green,[-22.61,4.14,40.98],[.42,.19,.076],[0,0,.53]);
  m.oval(milk,[-23.34,3.72,41.16],[.09,.16,.03],[0,0,-.4]);
  booth(m,22,'#ac63d9');
  m.box('#934dd0',[22,3.49,40.98],[1.21,.88,.22],.07);
  m.box('#f5b0ea',[22,3.28,41.1],[1.42,.26,.23]);
  for (const d of [-1,1]) {
    m.box('#934dd0',[22+d*.69,3.42,41.09],[.21,.52,.21]);
    couch(m,22+d*2.68,.1,39.68,d===1 ? green : red,d===1 ? 2 : 3);
  }
  m.oval('#ffd775',[22,.11,41.35],[1.55,.059,1.45]);
  return m.finish();
}
export function seat(style: number) {
  const m = new Model();
  couch(m,0,0,0,swatches[style],style);
  return m.finish();
}
export function terrace(c: string) {
  const m = new Model();
  m.box('#c98552',[0,.044,0],[11.3,.084,7.36]);
  for (let i=0;i<8;i++) m.box(i%2 ? '#f5bc78' : '#f9c884',[0,.086,-3.18+i*.9],[11.22,.025,.86]);
  m.box(c,[0,1.24,-3.45],[11.19,2.48,.31]);
  m.box(milk,[0,2.45,-3.45],[11.38,.21,.53]);
  for (const s of [-1,1]) {
    m.box('#86e7fa',[s*3.3,1.46,-3.26],[1.83,1.32,.094]);
    m.box(milk,[s*3.3,1.46,-3.2],[1.98,.11,.08]);
    m.box(milk,[s*3.3,1.46,-3.2],[.11,1.44,.08]);
    m.box(milk,[s*3.3,.78,-3.2],[1.98,.11,.09]);
  }
  m.oval(c,[0,.108,0],[1.81,.035,1.51]);
  m.oval('#fff3bc',[0,.14,0],[1.56,.024,1.29]);
  // Garage, with a wheel to swap cars beside the parking bay.
  {
    m.add(ink,new CylinderGeometry(.48,.48,.09,14),[-1.91,.18,.06],[0,0,0]);
    m.add(gold,new CylinderGeometry(.3,.3,.09,12),[-1.91,.205,.06],[0,0,0]);
    m.add(ink,new CylinderGeometry(.09,.09,.09,8),[-1.91,.23,.06],[0,0,0]);
    m.box(ink,[-3.63,.105,.59],[3,.044,4.69]);
    for (const s of [-1,1]) m.box(gold,[-3.63+s*1.23,.14,.53],[.15,.026,4.31]);
    m.rod(ink,[-4.7,.1,-1.62],[-4.7,1.35,-1.62],.08);
    for (let i=0;i<swatches.length;i++) m.oval(swatches[i],[-4.65+i*.43,1.34,-1.6],[.26,.26,.24]);
    for (let i=0;i<6;i++) m.box(i%2 ? milk : ink,[-4.64+i*.4,.15,2.32],[.4,.03,.38]);
  }
  {
    const outfits = suitColours.length;
    m.rod(wood,[1.27,.1,-2.39],[1.27,1.89,-2.39],.08);
    m.rod(wood,[-1.27,.1,-2.39],[-1.27,1.89,-2.39],.08);
    m.rod(gold,[-1.38,1.89,-2.39],[1.38,1.89,-2.39],.081);
    for (let i=0;i<outfits;i++) {
      const x = (i-(outfits-1)/2)*.58;
      m.rod(ink,[x,1.91,-2.39],[x,1.61,-2.39],.033);
      m.box(suitColours[i],[x,1.28,-2.39],[.45,.74,.18],.06);
      m.box(milk,[x,1.43,-2.39],[.55,.13,.21]);
    }
  }
  {
    const at = [3.63,.21,.57] as const;
    m.add('#2bc1ec',new CylinderGeometry(1.64,1.64,.18,22),[...at],[0,0,0]);
    m.oval('#68e4ed',[3.58,.29,.57],[1.52,.04,1.52]);
    for (let j=0;j<12;j++) m.add(j%2 ? c : milk,new TorusGeometry(1.68,.183,5,4,Math.PI/6),
        [...at],[Math.PI/2,0,j*Math.PI/6]);
    m.oval(gold,[4.44,.49,-.13],[.28,.19,.21]);
    m.oval(gold,[4.44,.67,.02],[.16,.16,.16]);
    m.oval('#fd7f24',[4.44,.63,.18],[.13,.068,.11]);
  }
  return m.finish();
}
export function playToy(id: number) {
  const m = new Model();
  if (id === 0) {
    m.oval(red,[0,0,0],[.34,.34,.34]);
    m.oval(milk,[0,0,0],[.357,.123,.357]);
    m.oval(gold,[0,0,0],[.094,.351,.351]);
  } else if (id === 1) {
    m.add('#ffbc22',new TorusGeometry(.31,.091,6,14),[0,0,0],[Math.PI/2,0,0]);
    m.oval('#fff9b3',[0,0,0],[.251,.076,.251]);
  } else {
    m.oval(milk,[0,0,0],[.31,.1,.11]);
    for (const s of [-1,1]) for (const d of [-1,1]) m.oval(milk,[s*.3,d*.086,0],[.108,.108,.103]);
  }
  return m.finish();
}
export function counters() {
  const m = new Model();
  m.box('#5db4ad',[-16.4,.35,34.49],[2.2,.69,1.3],.09);
  m.box('#fff5cc',[-16.4,.78,34.49],[2.31,.2,1.42],.06);
  m.rod(ink,[-16.4,.81,33.96],[-16.4,1.76,33.96],.054);
  for (const d of [-1,1]) m.oval('#a5dfec',[-16.4+d*.25,1.67,33.96],[.32,.32,.115]);
  m.box('#f3ebd7',[-4.53,.39,33.36],[2.04,.78,1.55],.09);
  m.add(ink,new CylinderGeometry(.66,.62,.22,14),[-4.53,.91,33.36],[0,0,0]);
  m.box(wood,[-3.81,.92,33.36],[1.39,.14,.18],.06);
  return m.finish();
}
export function puppy() {
  const m = new Model();
  m.oval('#d48a45',[0,.36,0],[.51,.49,.43]);
  m.oval('#cf763d',[0,.98,0],[.56,.48,.46]);
  for (const d of [-1,1]) {
    m.oval('#71373f',[d*.51,.98,0],[.22,.41,.19],[0,0,d*.39]);
    m.oval(ink,[d*.18,1.05,.44],[.055,.083,.05]);
    m.oval(milk,[d*.17,.08,.26],[.16,.09,.13]);
  }
  m.oval(milk,[0,.84,.42],[.25,.16,.12]);
  m.oval(ink,[0,.91,.53],[.112,.086,.055]);
  m.oval(red,[0,.61,0],[.49,.11,.44]);
  return m.finish();
}
