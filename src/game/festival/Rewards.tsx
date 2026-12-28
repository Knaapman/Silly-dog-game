import { useEffect, useMemo, useRef } from 'react';
import { Group, MathUtils, Mesh } from 'three';
import { playBell, playCheep, playGiggle, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { spottedDino, stripedChick } from '../lands/lost-animal-art';
import { playing, take } from '../play/Interactions';
import { canBoard, players } from '../runtime';
import { bunnyModel } from '../village/market-models';
import { zone } from '../worldspace';
import { Banner, showButton } from './Prompts';
import { Rocket } from './Rocket';
import { bakery, cake, coin, lodge, pirateCove } from './reward-art';
import { colors, coral, gold, jade } from './stage-art';

type Award = 'homesick'|'rescued'|'hotel'|'rocket'|'treasure'|'cake';
function landmark(id:Award,area:number,x:number,z:number,title:string) {
  const origin=zone(area);
  return {id,x:origin.x+x,z:origin.z+z,title};
}
export const rewards=[
  landmark('rescued',-4,21,23,'Babydino’s'),
  landmark('homesick',-1,-48,18,'Dinotuin'),
  landmark('hotel',-1,-48,10,'Dierenhotel'),
  landmark('cake',-1,-6,42,'Bakkerij'),
  landmark('treasure',-7,34,26,'Piratenbaai'),
  landmark('rocket',-2,21,22,'Sterrenvlucht')
];

export function Reward({reward,anchor}:{reward:ReturnType<typeof landmark>; anchor:number}) {
  const origin=zone(anchor);
  const x = reward.x-origin.x, z = reward.z-origin.z;
  return <group name={reward.title} position={[reward.x,0,reward.z]}>
    {reward.id==='rocket'?<Rocket x={x} z={z}/>:<Kiosk x={x} z={z} id={reward.id} title={reward.title}/>}
  </group>;
}

function Kiosk({x,z,id,title}:{x:number;z:number;id:Award;title:string}) {
  const isHotel=id==='hotel', cakes=id==='cake', treasure=id==='treasure';
  const art=useMemo(()=>{
    if(cakes) return {base:bakery(),parts:colors.map(cake)};
    if(treasure) return {base:pirateCove(),parts:[coin()]};
    const dino=spottedDino();
    return {base:lodge(isHotel),parts:isHotel?[dino,bunnyModel(),stripedChick()]:[dino]};
  },[cakes,isHotel,treasure]);
  const residents=useRef<Group>(null);
  const s=useMemo(()=>({at:-100,kind:0,count:0,coins:0}),[]);
  useEffect(()=>()=>{ art.base.dispose(); for(const g of art.parts) g.dispose(); },[art]);
  useGameFrame((_,dt)=>{
    if(!dt || !residents.current) return;
    const t=gameClock.time;
    for (const p of players.values()) {
      if(!playing(p) || !canBoard(p) || p.position.y>2.65) continue;
      const dx=p.position.x-x, dz=p.position.z-z;
      if(treasure && s.coins) {
        residents.current.children.forEach((g,i)=>{
          const bit=1<<i;
          if(!(s.coins&bit) || Math.hypot(dx-g.position.x,dz-g.position.z)>1.34) return;
          s.coins &= ~bit;
          playXylo(i,p.position);
          emit('star',p.position,{color:gold,count:6,up:2});
          if(!s.coins) {
            burstConfetti(p.position);
            playTwinkle(p.position);
          }
        });
      }
      if(Math.hypot(dx,dz-.66)>2.43 || s.coins || t-s.at<.46) continue;
      const active=useCampaign.getState().players[p.slot]?.active;
      if(active===id || (id==='rescued' && (active==='hotel'||active==='homesick'))) continue;
      showButton(p,x,2.1,z+.8);
      if(!take(p,'noise')) continue;
      s.at=t;
      s.kind=++s.count%3;
      if(cakes) {
        p.feed();
        playGiggle(p.position,1+s.kind*.15);
        emit('heart',p.position,{color:colors[s.kind],count:6});
      } else if(treasure) {
        playBell(p.position);
        s.coins=0xff;
        ring(p.position,{radius:4.7,color:gold});
      } else {
        playCheep(p.position);
        emit('heart',[x,1,z],{color:coral,count:9,up:3});
      }
    }
    const elapsed=t-s.at;
    residents.current.children.forEach((g,i)=>{
      if(cakes) {
        (g as Mesh).geometry=art.parts[s.kind];
        g.position.set(0,1.22+.42*Math.max(0,1-elapsed)**2,-1.62);
        g.rotation.y=Math.sin(t*.8)*.5;
      } else if(treasure) {
        const a=i*Math.PI/4;
        g.visible=!!(s.coins&(1<<i));
        g.position.set(Math.sin(a)*4.65,.85+.14*Math.sin(t*5+i),Math.cos(a)*4.65);
        g.rotation.y=t*1.7;
      } else {
        const age=elapsed-i*.11;
        const action=MathUtils.smoothstep(age,0,.61)*(1-MathUtils.smoothstep(age,2.71,3.54));
        const shift=(i-1)*1.93;
        const play=s.kind===1, nap=s.kind===2;
        // A service bell alternates between playing, settling down in the
        // bedrooms and gathering at the water bowls.
        const targetX=play ? shift*.77 : nap ? shift : (i===1?0:Math.sign(shift)*2.59);
        const targetZ=play ? 2 : nap ? -1.02 : -.16;
        g.position.x=MathUtils.lerp(shift+.32*Math.sin(t+i),targetX,action);
        g.position.z=MathUtils.lerp(.76+.57*Math.sin(t*.8+i),targetZ,action);
        g.position.y=.12+Math.abs(Math.sin(t*5+i))*(.08+(play?.68:0)*action);
        g.rotation.y=.43*Math.sin(t+i)+(play?Math.PI*2*MathUtils.smoothstep(age,.65,2.13):0);
        g.rotation.z=nap?1.13*action:.09*Math.sin(t*5+i);
        g.scale.setScalar(i===1?.83:.68);
      }
    });
  });
  return <>
    <mesh geometry={art.base}><meshLambertMaterial vertexColors/></mesh>
    <group ref={residents}>
      {Array.from({length:cakes?1:treasure?8:3},(_,i)=>
        <mesh key={i} geometry={art.parts[i%art.parts.length]}><meshLambertMaterial vertexColors/></mesh>)}
    </group>
    <Banner title={title} color={cakes?coral:treasure?gold:jade} y={treasure||cakes?4.82:isHotel?3.48:2.81} />
  </>;
}
