import { CylinderGeometry, TorusGeometry } from 'three';
import { star } from '../lands/fair-art';
import { Model } from '../village/market-models';
import { colors, coral, cream, gold, jade, navy } from './stage-art';

const sides=[-1,1];
const oak='#b56448', biscuit='#efae68';

export function bakery() {
  const m = new Model();
  m.box(oak,[0,.55,-1.7],[5.3,1.08,1.55],.15);
  m.box(cream,[0,1.12,-1.7],[5.6,.19,1.68],.08);
  for (const x of sides) {
    m.rod(jade,[x*2.39,0,-1.88],[x*2.39,3.8,-1.88],.13);
    for(let i=0;i<3;i++) {
      m.oval(biscuit,[x*(1.9-.76*(i%2)),1.43+(i===2?.37:0),-1.6],[.51,.27,.39]);
    }
  }
  for(let i=-4;i<=4;i++) {
    const c=i%2?coral:cream;
    m.box(c,[i*.63,3.62,-1.8],[.63,.18,2.1],.07,[.26,0,0]);
    m.oval(c,[i*.63,3.29,-.83],[.33,.29,.12]);
  }
  return m.finish();
}

export function cake(icing:string) {
  const m = new Model();
  for(let i=0;i<3;i++) {
    const r=1-.23*i, h=.21+i*.46;
    m.add(biscuit,new CylinderGeometry(r,r,.4,20),[0,h,0],[0,0,0]);
    m.add(icing,new CylinderGeometry(r+.04,r+.04,.14,20),[0,h+.16,0],[0,0,0]);
    for(let j=0;j<10;j++) {
      const a=j*Math.PI/5;
      m.oval(cream,[Math.cos(a)*r,h+.15,Math.sin(a)*r],[.14,.11,.14]);
    }
  }
  for(const d of sides) {
    m.rod(coral,[d*.21,1.38,0],[d*.21,1.8,0],.07);
    m.oval(gold,[d*.21,1.91,0],[.072,.128,.072]);
  }
  return m.finish();
}

export function lodge(hotel:boolean) {
  const m = new Model();
  m.oval('#79cf70',[0,-.05,0],[4.4,.15,3.35]);
  for(const side of sides) {
    for(let i=0;i<4;i++) {
      m.rod(cream,[side*3.38,0,i-1.5],[side*3.38,.94,i-1.5],.115);
    }
    m.box(oak,[side*3.38,.54,0],[.12,.19,3.4]);
    m.oval(jade,[side*2.56,.16,.28],[.48,.21,.45]);
    m.oval('#85f5ff',[side*2.56,.32,.28],[.39,.06,.36]);
  }
  for (const j of [-1,0,1]) {
    const x=2.06*j, c=colors[j+1];
    if(hotel) {
      m.box(biscuit,[x,1.16,-1.86],[2.1,2.42,1.78],.15);
      m.box(navy,[x,.73,-.9],[1.44,1.68,.37],.18);
      m.box(c,[x,2.13,-1.64],[2.12,.35,2.21],.14);
      m.oval(cream,[x,2.45,-1.6],[.45,.46,.45]);
      m.oval(c,[x,2.48,-1.35],[.25,.25,.25]);
    } else {
      m.oval(oak,[x,.15,-1.4],[.88,.21,.68]);
      m.oval('#ffe9a7',[x,.25,-1.4],[.72,.17,.58]);
      for (let i=0;i<5;i++) {
        m.oval(c,[x+(i-2)*.34,.32,-2],[.4,.64,.27],[.22,0,-.25*(i-2)]);
      }
    }
  }
  return m.finish();
}

export function pirateCove() {
  const m = new Model();
  // The cove has its own sandbar south of the musical stepping stones.
  m.add('#ffe7a0',new CylinderGeometry(5.1,5.35,.16,32),[0,.045,0],[0,0,0]);
  for(const d of sides) {
    for(let i=0;i<3;i++) {
      m.oval(i%2 ? '#7d6a94':'#9586b3',[d*(3.25-.39*i),.6+i*.88,-1.08],[1.2,1.1,1.29]);
    }
    m.rod(oak,[d*2.93,0,.24],[d*2.93,3.17,.24],.13);
    m.oval(gold,[d*2.93,3.2,.24],[.24,.42,.24]);
  }
  m.box(oak,[0,3.12,-.91],[5.6,.59,1.84],.23);
  m.box(navy,[0,3.73,-.65],[1.86,1.23,.19],.06);
  star(m,0,3.79,-.49,.44);
  m.box(oak,[0,.54,-.84],[2.33,.92,1.22],.19);
  m.box(biscuit,[0,1.4,-1.39],[2.33,1.04,.39],.16,[-.34,0,0]);
  for(const d of sides) m.box(gold,[d*.84,.55,-.84],[.19,.95,1.26]);
  for(let i=-3;i<=3;i++) m.oval(gold,[i*.29,1.02,-.84],[.18,.16,.23]);
  return m.finish();
}

export function rocketDock(){
  const m=new Model();
  for(let i=0;i<3;i++) m.add(colors[i],new CylinderGeometry(2.4-.33*i,2.45-.33*i,.08,32),[0,.045+i*.08,0],[0,0,0]);
  for(let i=0;i<12;i++) m.oval(cream,[Math.sin(i*Math.PI/6)*2.21,.12,Math.cos(i*Math.PI/6)*2.21],[.14,.14,.14]);
  return m.finish();
}

export function ship() {
  const m=new Model();
  m.oval(cream,[0,.59,0],[1,.65,1.84]);
  m.oval(coral,[0,.57,1.39],[.57,.48,.75]);
  m.oval(navy,[0,.99,-.21],[.81,.32,.87]);
  for(const d of sides) {
    m.oval(jade,[d*1.04,.37,-.45],[.64,.18,1.06],[0,-d*.37,0]);
    m.rod(navy,[d*.44,.58,-.8],[d*.44,.58,-1.74],.37);
    m.oval(gold,[d*.44,.58,-1.76],[.29,.29,.15]);
    m.oval('#77dbef',[d*.59,1.08,.72],[.24,.28,.36]);
  }
  return m.finish();
}

export function hoop() {
  const m=new Model();
  m.add(gold,new TorusGeometry(1.48,.085,6,26),[0,0,0],[0,0,0]);
  star(m,0,0,0,.48);
  return m.finish();
}

export function coin() {
  const m = new Model();
  star(m,0,0,0,.42);
  m.add(cream,new TorusGeometry(.51,.058,6,18),[0,0,0],[0,0,0]);
  return m.finish();
}
