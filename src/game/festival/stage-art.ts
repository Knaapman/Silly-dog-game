import { CylinderGeometry, TorusGeometry } from 'three';
import { star } from '../lands/fair-art';
import { Model } from '../village/market-models';
import { buttonX } from './cues';

export const navy = '#3a2964', coral = '#ff497a', jade = '#13c3ba', gold = '#ffca2d', cream = '#fff6db';
export const colors = [gold, jade, coral];
const sides = [-1,1];

export function podium(chapter: number) {
  const m = new Model();
  m.box(navy,[0,0,0],[11.4,.15,4.7],.07);
  for(let i=0;i<13;i++) {
    const x = (i-6)*.86;
    m.box(i%2 ? '#f69956' : '#ffc571',[x,.08,0],[.85,.049,4.49]);
  }
  for(const d of sides) {
    m.box('#aa5461',[5.3*d,1.94,-1.7],[.32,3.8,.33]);
    if(chapter>=2) {
      m.box(navy,[d*4.78,1.22,-.26],[1.28,2.4,1.2],.14);
      for (const y of [.72,1.65]) {
        m.rod('#a69fff',[4.78*d,y,.31],[4.78*d,y,.42],.42);
        m.rod(navy,[4.78*d,y,.39],[4.78*d,y,.5],.32);
        m.oval(gold,[4.78*d,y,.52],[.15,.15,.06]);
      }
    }
    if(chapter>=3) {
      for(let j=0;j<5;j++) {
        m.oval(j%2 ? '#dc2864' : coral,[d*(4.96-.37*j),2.02,-1.58],[.47,2.1,.42]);
      }
      m.rod(gold,[d*3.1,1.69,-1.15],[d*5.45,1.69,-1.15],.11);
    }
    if(chapter>=4) {
      m.box(jade,[d*1.35,1.42,-1.37],[.28,2.81,.32],.07);
      if(chapter<6) {
        m.box('#6a41ad',[d*.61,1.44,-1.4],[1.2,2.69,.2],.09);
        m.oval(gold,[d*.2,1.24,-1.24],[.14,.14,.12]);
      }
    }
    if(chapter===6) {
      for(let j=0;j<3;j++) {
        const x = d*(5.95+.32*j), y=3.67+.55*j;
        m.rod(cream,[d*5.3,.07,-.9],[x,y,-.6],.021);
        m.oval(colors[j],[x,y,-.6],[.51,.66,.48]);
        m.oval(cream,[x-.16,y+.23,-.19],[.075,.13,.057]);
      }
    }
  }
  m.box(navy,[0,3.91,-1.7],[11.3,.41,.58],.15);
  if(chapter>=3) {
    for(let i=-6;i<=6;i++) m.box(i%2? coral : cream,[i*.85,4.14,-1],[.85,.19,2.3],.07, [.16,0,0]);
  }
  if(chapter>=4) {
    m.box(jade,[0,2.86,-1.37],[2.98,.28,.32],.06);
    star(m,0,3.1,-.97,.65);
  }
  if(chapter>=5) for(let i=0;i<3;i++) {
    const x = buttonX(i);
    m.add(navy,new CylinderGeometry(1.13,1.19,.13,24),[x,.03,4],[0,0,0]);
    m.add(colors[i],new CylinderGeometry(.96,1,.09,24),[x,.11,4],[0,0,0]);
    if (i===0) {
      m.oval(cream,[x,.16,3.83],[.4,.066,.4]);
      for (let j=0;j<8;j++) {
        const a = j*Math.PI/4;
        m.rod(cream,[x+Math.sin(a)*.56,.18,3.83+Math.cos(a)*.56],
          [x+Math.sin(a)*.7,.18,3.83+Math.cos(a)*.7],.044);
      }
    } else if (i===1) {
      for(const d of sides) {
        m.oval(cream,[x+d*.27-.12,.17,4.38-d*.12],[.2,.049,.18]);
        m.rod(cream,[x+d*.27,.17,4.38-d*.12],[x+d*.27,.17,3.61-d*.12],.06);
      }
      m.rod(cream,[x-.27,.17,3.73],[x+.27,.17,3.49],.097);
    } else {
      for(const d of sides) m.rod(cream,[x,.17,4.38],[x+d*.51,.17,3.86],.043);
      m.rod(cream,[x,.17,4.48],[x,.17,3.57],.06);
      for(const d of [-1,0,1]) m.oval(cream,[x+d*.53,.17,d?3.77:3.47],[.13,.052,.13]);
    }
  }
  return m.finish();
}

export function garland() {
  const m = new Model();
  for (let i=-9;i<=9;i++) {
    const x = i*.57;
    m.oval(i%2 ? cream : colors[(i+9)%3],[x,3.68-.24*Math.cos(x),.22],[.125,.19,.13]);
  }
  for(const d of sides) {
    m.add(gold,new TorusGeometry(.47,.048,6,16),[4.78*d,1.65,.53],[0,0,0]);
    m.add(jade,new TorusGeometry(.47,.048,6,16),[4.78*d,.72,.53],[0,0,0]);
  }
  return m.finish();
}

export function starburst() {
  const m = new Model();
  for(let i=0;i<24;i++) {
    const a = i*Math.PI/12;
    const r = i%2 ? .72:1;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    m.rod(i%2 ? cream : colors[(i/2)%3],[x*.75,y*.75,0],[x,y,0],.023);
    m.oval(colors[i%3],[x*1.16,y*1.16,0],[.05,.05,.05]);
  }
  return m.finish();
}
