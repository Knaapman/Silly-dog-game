import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import { ConeGeometry, CylinderGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import { playBell, playGhost, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { star } from '../lands/fair-art';
import { melody } from '../lands/sprint-play';
import { chair, elevation } from '../lands/winter-range';
import type { Vec3 } from '../layout';
import { nightLight } from '../night/daylight';
import { controls, playing, take } from '../play/Interactions';
import { boarded, canBoard, debugInfo, players, readyToHopOff, rider, vehicleOf, type PlayerRuntime } from '../runtime';
import { Model } from '../village/market-models';
import { zone } from '../worldspace';
import { choice } from './cues';
import { bridge, bridgeHeight, spans } from './bridge';
import { Banner, showButton } from './Prompts';
import { colors, coral, cream, gold, jade, navy } from './stage-art';

const sides=[-1,1];
// Both ramps start flush with the existing walking path. Avoid barriers
// on either side so players can still cross it in their own vehicles.
export function bridgeArt() {
  const m=new Model();
  for(const span of spans) {
    const n=Math.round(span.length);
    for(let i=0;i<n;i++) {
      const offset=span.length*((i+.5)/n-.5);
      m.box(i%2?'#eea653':'#ffce78',[span.x+Math.cos(span.angle)*offset,span.y+Math.sin(span.angle)*offset,0],
        [span.length/n-.023,.22,6.6],0,[0,0,span.angle]);
    }
  }
  for(const d of sides) {
    for(let i=-5;i<=5;i++) {
      const x=i*3, y=bridgeHeight(x);
      m.rod('#a0563d',[x,-.15,d*3.12],[x,y+1.09,d*3.12],.15);
      m.oval(colors[(i+5)%3],[x,y+1.22,d*3.12],[.2,.26,.2]);
      if(i<5) m.rod(cream,[x,y+.84,d*3.12],[x+3,bridgeHeight(x+3)+.84,d*3.12],.082);
    }
    // Singing pennants above the two bridgeheads.
    for(const k of sides) m.rod(navy,[d*12,1,k*3.12],[d*12,5.43,k*3.12],.11);
    m.rod(cream,[d*12,5.31,-3.12],[d*12,5.31,3.12],.055);
    for(let i=-3;i<=3;i++)
      m.add(colors[(i+3)%3],new ConeGeometry(.38,.72,4),[d*12,4.96,i*.82],[Math.PI,0,0]);
  }
  return m.finish();
}

function Bridge() {
  const geo=useMemo(bridgeArt,[]);
  useEffect(()=>()=>geo.dispose(),[geo]);
  return <group name="De wiebelbrug" position={[bridge.x,0,bridge.z]}>
    <mesh geometry={geo} receiveShadow><meshLambertMaterial vertexColors/></mesh>
    <RigidBody type="fixed" colliders={false}>
      {spans.map(s=><CuboidCollider key={s.x} position={[s.x,s.y,0]} rotation={[0,0,s.angle]} args={[s.length/2,.11,bridge.halfWidth]}/>)}
    </RigidBody>
  </group>;
}

export const liftStart={x:-9,z:-16};
export const liftEnd={x:28.5,z:-42};
// A second, diagonal line. Both the cables and the car sample these same
// coordinates. Riders emerge between the existing two upper sled lanes.
export function liftPoint(u:number, out=new Vector3()) {
  return out.set((liftEnd.x-liftStart.x)*u,10*u,(liftEnd.z-liftStart.z)*u);
}
export function liftArt() {
  const m=new Model();
  const end=liftPoint(1);
  for(const d of sides) {
    m.rod(navy,[d*1.14,4.74,0],[end.x+d*1.14,end.y+4.74,end.z],.066);
    for(const p of [liftPoint(0),end]) {
      m.rod('#7072b2',[p.x+2.36*d,p.y-1,p.z],[p.x+2.36*d,p.y+5,p.z],.15);
      m.oval(cream,[p.x+d*2.36,p.y+5.23,p.z],[.36,.32,.36]);
      m.box(jade,[p.x,p.y+5,p.z],[4.9,.26,.57],.06);
    }
  }
  return m.finish();
}
export function carouselArt() {
  const m=new Model();
  m.add(navy,new CylinderGeometry(3.44,3.67,.27,32),[0,.13,0],[0,0,0]);
  m.add(jade,new CylinderGeometry(3.28,3.31,.1,32),[0,.3,0],[0,0,0]);
  m.rod(gold,[0,.28,0],[0,3.95,0],.22);
  m.add(coral,new ConeGeometry(3.55,1.55,20),[0,4.28,0],[0,0,0]);
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10, x=Math.sin(a), z=Math.cos(a);
    m.oval(i%2 ? cream : gold,[3.36*x,3.53,3.36*z],[.22,.25,.22]);
    if(i%2) m.rod(cream,[3.48*x,3.55,3.48*z],[0,5.06,0],.079);
  }
  star(m,0,5.45,0,.61);
  // Four miniature flying ghosts under the canopy.
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2, x=Math.sin(a)*2.34,z=Math.cos(a)*2.34;
    m.rod(cream,[x*.69,.36,z*.69],[x*.69,3.73,z*.69],.065);
    m.oval(cream,[x,.79,z],[.79,.59,.79]);
    for(const d of sides) {
      m.oval(navy,[x+d*.23,.87,z+.74],[.074,.12,.064]);
      m.oval(coral,[x+d*.37,.7,z+.66],[.12,.069,.083]);
    }
  }
  return m.finish();
}

function projectRide(lift:boolean) {
  return {
    riders:new Map<PlayerRuntime,number>(), elapsed:0, returning:0, note:0,
    car:lift?chair():carouselArt(), cable:lift?liftArt():null,
    seat:new Vector3(), position:new Vector3()
  };
}
const fairSpot={x:-9,z:22};
function Ride({anchor,lift}:{anchor:number;lift:boolean}) {
  const s=useMemo(()=>projectRide(lift),[lift]);
  const at=lift?liftStart:fairSpot, district=zone(lift?-6:-8), origin=zone(anchor);
  const x=district.x+at.x, z=district.z+at.z;
  const bx=x-origin.x, bz=z-origin.z;
  const car=useRef<Mesh>(null);
  const label=lift?'Bergexpress':'Spookmolen';
  useEffect(()=>{
    debugInfo[label]=s;
    return ()=>{
      delete debugInfo[label];
      for (const p of s.riders.keys()) if(vehicleOf.get(p)===s) p.hold(null);
      s.cable?.dispose();
      s.car.dispose();
    };
  },[s,label]);
  useGameFrame((_,dt)=>{
    if(!dt || !car.current) return;
    if(s.returning>0) {
      s.returning=Math.max(0,s.returning-dt);
      liftPoint(MathUtils.smoothstep(s.returning,0,4),car.current.position);
      return;
    }
    if(!s.riders.size) {
      s.elapsed=0;
      s.note=0;
      car.current.rotation.y=0;
      car.current.position.set(0,0,0);
    }
    if(!lift || s.elapsed<1.6) for(const p of players.values()) {
      const dz=p.position.z-bz-(lift?.3:2.33);
      if(!playing(p) || p.position.y>2.42 || Math.hypot(p.position.x-bx,dz)>2.17 ||
          !canBoard(p) || rider(p.slot)!==p) continue;
      const quest=useCampaign.getState().players[p.slot]?.active;
      if(quest===(lift?'lift':'song')) continue;
      showButton(p,bx,2.52,bz+(lift?.4:2.36));
      if(!take(p,'noise')) continue;
      const occupied=new Set(s.riders.values());
      const free=[0,1,2,3].find(i=>!occupied.has(i));
      if(free===undefined) continue;
      s.riders.set(p,free);
      boarded(p);
      playBell(p.position);
    }
    if(!s.riders.size) return;
    s.elapsed+=dt;
    const progress=MathUtils.smoothstep(s.elapsed,1.6,lift?10:15);
    if(lift) {
      liftPoint(progress,s.position);
      car.current.position.copy(s.position);
    } else {
      car.current.rotation.y=progress*4*Math.PI;
      const first=s.riders.keys().next().value as PlayerRuntime;
      if(s.elapsed>.42+.72*s.note) {
        const i=s.note++%8;
        const notes=useCampaign.getState().players[first.slot].song;
        playGhost(melody[choice(notes,i)][i],first.position);
        emit('star',first.position,{count:5,up:2.4,color:colors[i%3]});
      }
    }
    for(const [p,i] of s.riders) {
      const valid=playing(p) && rider(p.slot)===p;
      const input=controls(p);
      if(!valid || progress>=1 || (readyToHopOff(p)&&input.pressed.jump)) {
        if(vehicleOf.get(p)===s) p.hold(null);
        s.riders.delete(p);
        if(valid) {
          if (lift) {
            const dx=liftStart.x+s.position.x+(i%2?.54:-.54);
            const dz=liftStart.z+s.position.z+(progress>=1?-1:1);
            s.seat.set(district.x-origin.x+dx,elevation(dx,dz),district.z-origin.z+dz);
          } else s.seat.set(bx+(i-1.5)*1.24,0,bz+4.71);
          p.launchTo(s.seat,Math.max(p.position.y,s.seat.y)+1.4);
        }
        continue;
      }
      const a=i*Math.PI/2+car.current.rotation.y;
      if(lift) {
        s.seat.copy(s.position);
        s.seat.x+=bx+(i%2?.69:-.69);
        s.seat.z+=bz+(i<2?.55:-.62);
        s.seat.y+=.82+p.size*.5;
      } else {
        s.seat.set(bx+2.34*Math.sin(a),1.31+p.size*.5,bz+2.34*Math.cos(a));
      }
      p.hold(s.seat,false,lift?Math.PI:a+Math.PI/2,s);
      if(s.elapsed>1.3) showButton(p,s.seat.x,s.seat.y+1.55,s.seat.z,true);
      if(take(p,'noise')) {
        playXylo(3+i,p.position);
        ring(p.position,{color:gold,radius:2});
      }
    }
    if(lift && !s.riders.size) s.returning=4*MathUtils.clamp((s.elapsed-1.6)/8.4,0,1);
  });
  return <group name={label} position={[x,0,z]}>
    <mesh ref={car} geometry={s.car}><meshLambertMaterial vertexColors /></mesh>
    {s.cable && <mesh geometry={s.cable}><meshLambertMaterial vertexColors /></mesh>}
    <Banner title={label} color={lift?jade:coral} y={lift?5.83:6.62} />
  </group>;
}

// Draw a dog across the sky, connected nose to tail.
const stars: Vec3[] = [
  [-5,1,0],[-4,2,0],[-2.8,2.2,0],[-2.3,.3,0],[.5,.4,0],[2.5,.6,0],[4,2,0],
  [2.4,-1.2,0],[2.8,-2.4,0],[1.7,-2.4,0],[1,-1.1,0],[-1.3,-1,0],[-2,-2.4,0],
  [-3,-2.4,0],[-2.8,-.4,0],[-4,-.24,0],[-5,1,0]
];
export function constellation() {
  const m=new Model();
  stars.forEach((v,i)=>{
    if(i) m.rod('#a4eeff',stars[i-1],v,.044);
    if(i<stars.length-1) star(m,...v,i%3?.22:.36);
  });
  m.rod(cream,[-3.4,1.97,0],[-3.75,.56,0],.063);
  m.oval(cream,[-4.08,1.22,0],[.14,.14,.14]);
  return m.finish();
}
function Constellation({anchor}:{anchor:number}) {
  const origin=zone(anchor), dream=zone(-2);
  const x=dream.x-32, z=dream.z-13;
  const group=useRef<Group>(null),glow=useRef<MeshBasicMaterial>(null);
  const geo=useMemo(constellation,[]);
  const until=useRef(-100);
  useEffect(()=>()=>geo.dispose(),[geo]);
  useGameFrame((_,dt)=>{
    if(!dt || !group.current || !glow.current) return;
    const t=gameClock.time;
    const shine=t<until.current?1:nightLight.level;
    glow.current.opacity=.64+.34*shine;
    group.current.position.y=5.8+.28*Math.sin(t*1.4);
    group.current.scale.setScalar(.92+.12*shine+.025*Math.sin(t*2.5));
    for(const p of players.values()) {
      if(!playing(p) || !canBoard(p) || Math.hypot(p.position.x+origin.x-x,p.position.z+origin.z-z)>2.4) continue;
      if(useCampaign.getState().players[p.slot]?.active==='stars') continue;
      showButton(p,x-origin.x,2.34,z-origin.z);
      if(take(p,'noise')) {
        until.current=t+5;
        playTwinkle(p.position);
        for(const [dx,dy] of stars)
          emit('star',[x-origin.x+dx,5.8+dy,z-origin.z-3.1],{count:3,up:1.75,life:2.45,color:gold});
      }
    }
  });
  return <group position={[x,0,z-3.1]} name="Sterrenhond">
    <group ref={group}><mesh geometry={geo}><meshBasicMaterial ref={glow} vertexColors transparent depthWrite={false}/></mesh></group>
  </group>;
}

export function Projects({anchor,done,chapter}:{anchor:number;done:string[];chapter:number}) {
  return <>
    {(chapter>=3 || done.includes('bridge')) && <Bridge/>}
    {(chapter>=4 || done.includes('lift')) && <Ride anchor={anchor} lift/>}
    {(chapter>=5 || done.includes('song')) && <Ride anchor={anchor} lift={false}/>}
    {(chapter>=6 || done.includes('stars')) && <Constellation anchor={anchor}/>}
  </>;
}
