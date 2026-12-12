import {useMemo} from 'react';
import {CuboidCollider,RigidBody} from '@react-three/rapier';
import {Sculpt} from '../player/sculpt';
import {gameNow,useGameFrame} from '../clock';
import {players} from '../runtime';
import {travel} from '../village/places';
import type {lands,Land} from './themes';

type Theme=typeof lands[Land];
function landscape(t:Theme){
 const s=new Sculpt();
 for(let side=0;side<4;side++){
   const angle=side*Math.PI/2, a=Math.round(Math.cos(angle)),b=Math.round(Math.sin(angle));
   for(let i=0;i<15;i++){
     const x=-21+i*3;
     const h=.55+.23*Math.cos(i*13.8);
     s.oval(i%3?t.rim:t.back,[x*a+22*b,0,x*b-22*a],[2,h,2],[0,0,0],9);
     if(i%2===0&&side!==2){
       const y=(t.id===-7?1.7:5)+Math.cos(i+side)*2;
       s.oval(i%4?t.back:t.rim,[x*1.35*a+30*b,-1,x*1.35*b-30*a],[6,y+2,6],[0,0,0],12);
       if(t.id===-6)s.oval('#ffffff',[x*1.35*a+30*b,y-.5,x*1.35*b-30*a],[4.6,2.1,4.6]);
     }
   }
 }
 // Small flecks in the surface and a line of marching footprints at the gate.
 for(let i=0;i<270;i++){
   const x=20.7*Math.sin(i*18.753),z=20.7*Math.sin(i*6.971);
   s.oval(i%4?t.rim:'#fffbea',[x,-.029,z],[.1+.08*(i%3),.038,.082],[0,i,0],7);
 }
 for(let i=0;i<9;i++){
   const x=(i%2?1:-1)*.34,z=7+i*.96;
   s.oval('#fff9dc',[x,.007,z],[.17,.02,.15]);
   for(let k=-1;k<=1;k++)s.oval('#fff9dc',[x+k*.15,.007,z+.19-.06*Math.abs(k)],[.064,.018,.069]);
 }
 // A miniature model of the red-roofed home on the glowing return pad.
 s.oval('#49c5be',[0,.015,16],[2.12,.10,2.12]);
 s.oval('#fff6de',[0,.055,16],[1.84,.09,1.84]);
 s.sweep('#fff7d0',[[0,.17,16.75],[0,1.62,16.75]],[1.25,1.25],.58);
 s.sweep('#ff644d',[[-1.42,1.45,16.75],[0,2.53,16.75],[1.42,1.45,16.75]],[.25,.25,.25],3.7);
 s.oval('#23afa8',[0,.65,17.42],[.43,.66,.17]);
 s.oval('#ffe343',[.19,.67,17.57],[.085,.085,.085]);
 for(const k of [-1,1])s.oval('#ff6681',[.13*k,1.73,17.38],[.17,.28,.18],[0,0,-.6*k]);
 return s.finish();
}
export function LandFrame({theme}:{theme:Theme}){
 const ground=useMemo(()=>landscape(theme),[theme]);
 useGameFrame((_,dt)=>{
  if(!dt)return;
  for(const p of players.values()){
    if(!p.bot&&!p.asleep&&Math.hypot(p.position.x,p.position.z-16)<2.6&&p.noiseAt>0&&gameNow()-p.noiseAt<90){
      travel('home');break;
    }
  }
 });
 return <>
  <mesh receiveShadow rotation-x={-Math.PI/2}><planeGeometry args={[56,56]}/><meshLambertMaterial color={theme.floor}/></mesh>
  <mesh receiveShadow castShadow geometry={ground}><meshLambertMaterial vertexColors/></mesh>
  <RigidBody type="fixed" colliders={false}>
   <CuboidCollider args={[23,1,23]} position={[0,-1,0]}/>
   {[-22,22].map(d=><CuboidCollider key={'x'+d} args={[1,24,23]} position={[d,16,0]}/>)}
   {[-22,22].map(d=><CuboidCollider key={'z'+d} args={[23,24,1]} position={[0,16,d]}/>)}
  </RigidBody>
 </>
}
