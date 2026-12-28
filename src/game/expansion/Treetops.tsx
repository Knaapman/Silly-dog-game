import { useMemo, useRef, useEffect } from 'react';
import { Group, Vector3 } from 'three';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { playBell, playBoing, playCheep, playSlideWhistle, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { useForestSight } from '../lands/forest-sight';
import { fox } from '../lands/wildwood-art';
import { controls, playing } from '../play/Interactions';
import { boarded, canBoard, players, readyToHopOff, rider, vehicleOf, type PlayerRuntime } from '../runtime';
import { Actions, near, Piece, type Action } from './common';
import { collect, cycle, gems, slots, useStreet } from './keepsakes';
import * as art from './woodland-art';

function Pennant({slot}: {slot:number}) {
  const colour=useStreet(s=>s.rooms[slot].tree);
  const flag=useMemo(()=>art.pennant(slot,colour),[slot,colour]);
  return <Piece geo={flag} pos={[-28.13+slot*1.14,7.89,22.07]}/>;
}

function Bridges() {
  return <RigidBody type="fixed" colliders={false}>
    {[art.east,art.west].map(x=>
      <CuboidCollider key={x} position={[x,3.8,art.bridgeZ]} args={[3,.2,3]}/>)}
    <group position={[-26,2,30.75]} rotation-x={art.slope}>
      <CuboidCollider position={[0,-.15,0]} args={[1.89,.15,art.length/2+.011]}/>
      {[-1,1].map(s=>
        <CuboidCollider key={s} position={[s*1.81,.41,0]} args={[.067,.43,art.length/2]}/>)}
    </group>
    {art.planks.map(({x,y,width,angle},i)=>
      <group key={i} position={[x,y,art.bridgeZ]} rotation-z={angle}>
        <CuboidCollider position={[0,-.11,0]} args={[width*.5+.016,.11,1.42]}/>
        {[-1,1].map(s=>
          <CuboidCollider key={s} position={[0,.41,s*1.32]} args={[width*.5+.019,.42,.058]}/>)}
      </group>)}
    <CuboidCollider position={[-27.05,4.27,16]} args={[9.52,.72,3.52]}/>
    {[0,3,6,9].map(j=>
      <group key={j}>
        {[-1,1].map(s=>
          <CuboidCollider key={s} position={[-35.6+j*1.9,1.85,s<0?13.38:19.16]} args={[.66,1.85,.48]}/>)}
      </group>)}
  </RigidBody>;
}
type Ride = { progress:number; at:Vector3; rush:number };
function release(p:PlayerRuntime,s:Ride) {
  if(vehicleOf.get(p)===s) p.hold(null);
}

export function Treetops() {
  const done=useCampaign(s=>s.done.includes('treehouse'));
  const allLit=useCampaign(s=>s.done.includes('cave'));
  const mask=useStreet(s=>s.gems);
  const sight=useForestSight();
  const village=useMemo(()=>art.village(done),[done]);
  const hall=useMemo(()=>art.cave(allLit?7:mask),[mask,allLit]);
  const vixen=useMemo(fox,[]);
  const pulley=useMemo(art.pulley,[]);
  const cables=useRef<Group>(null), foxes=useRef<Group>(null);
  const state=useMemo(()=>({
    rides:new Map<PlayerRuntime,Ride>(), departed:new WeakSet<PlayerRuntime>(), bounce:0
  }),[]);
  useEffect(()=>()=>{state.rides.forEach((s,p)=>release(p,s));state.rides.clear();},[state]);
  function start(p:PlayerRuntime) {
    if (state.rides.has(p)) return;
    const run={progress:0,at:new Vector3(),rush:0};
    state.rides.set(p,run);
    state.departed.add(p);
    boarded(p);
    playSlideWhistle('down',p.position);
  }
  useGameFrame((_,dt)=>{
    if (!dt || !cables.current || !foxes.current) return;
    const t=gameClock.time;
    const cars=cables.current.children;
    for(const g of cars) g.visible=false;
    for(const p of players.values()) {
      if (!near(p,-13,-18,3.5)) state.departed.delete(p);
      if (!playing(p) || p.position.y < 5.85 || !near(p,-13,-18,2.77) || !canBoard(p)) continue;
      const profile = useCampaign.getState().players[p.slot];
      // The child's deliberate last build action fixes the pulley and sends
      // their own animal down. Walking past the platform does not start it.
      if(profile.active==='zip' && profile.progress.zip===2 && !state.departed.has(p)) start(p);
    }
    for (const [p,s] of state.rides) {
      const current=rider(p.slot)===p && playing(p);
      const lost=s.progress>0 && (vehicleOf.get(p)!==s || p.position.distanceTo(s.at)>6);
      if (!current || lost || (readyToHopOff(p) && controls(p).pressed.jump)) {
        release(p,s);
        if (current && !lost) p.hop(5.1);
        state.rides.delete(p);
        continue;
      }
      if(controls(p).pressed.noise && readyToHopOff(p)) s.rush=t+.71;
      s.progress=Math.min(1,s.progress+dt*(s.rush>t?.38:.213));
      const g=cars[p.slot];
      g.visible=true;
      const u=s.progress*s.progress*(3-2*s.progress);
      art.linePoint(g.position,u);
      s.at.copy(g.position);
      s.at.y -= 1.65;
      p.hold(s.at,false,Math.atan2(-25,27),s);
      if(s.progress>=1) {
        release(p,s);
        state.rides.delete(p);
        playBell(s.at);
        ring(s.at,{color:'#ffd94e',radius:2.33});
      }
    }
    if(!state.rides.size) {
      cars[0].visible=true;
      art.linePoint(cars[0].position,0);
    }
    foxes.current.children.forEach((f,i)=>{
      f.position.y=4.08+(t<state.bounce?.81:.031)*Math.abs(Math.sin(t*7+i));
      f.rotation.z=Math.sin(t*4+i)*.14;
    });
  });
  function find(p: PlayerRuntime): Action | undefined {
    if (p.position.y>5.85 && p.position.y<8.5 && near(p,-13,-18,1.89))
      return {icon:'🪢',hint:'Zoef!',run:()=>start(p)};
    if(p.position.y>4.06 && p.position.y<6.45) {
      if(near(p,-26,23,2.43)) return done
        ? {icon:'🚩',hint:'Kies vlag',run() {
          cycle(p.slot,'tree',0);
          playBoing(p.position);
          emit('star',p.position,{count:9,up:3});
        }}
        : {icon:'🛖',hint:'Boomhut',key:'free'};
      if(near(p,-39.5,23,2.66)) return {icon:'🦊',hint:'Dans mee',run() {
        state.bounce=gameClock.time+3;
        p.hop(8);
        playCheep(p.position);
        emit('heart',p.position,{count:9,up:3});
      }};
    }
    if(p.position.y>2.65) return;
    const i=gems.findIndex(([x,z])=>near(p,x,z,2.12));
    if(i>=0) return {icon:'💎',hint:'Echo',run() {
      const isNew=collect('gems',i);
      playXylo(1+2*i,p.position);
      emit('star',p.position,{count:12,up:2.6});
      if(isNew && useStreet.getState().gems===7) {
        playTwinkle(p.position);
        burstConfetti(p.position,32);
      }
    }};
  }
  return <group name="Vossendorp">
    <Piece geo={village} sight={sight} name="Boomburen"/>
    {done && slots.map(slot=><Pennant slot={slot} key={slot}/>)}
    <Piece geo={hall} sight={sight} name="Echogrot"/>
    <group ref={foxes}>{[-1,0,1].map(i=>
      <group key={i} position={[-39.5+i*1.46,4.09,21.92]} scale={i===0?.91:.58}>
        {i===0?<Piece geo={vixen}/>:<mesh geometry={vixen}><meshLambertMaterial vertexColors/></mesh>}
      </group>)}</group>
    <group ref={cables}>{slots.map(i=>
      <group key={i} visible={false}>
        {i===0?<Piece geo={pulley}/>:<mesh geometry={pulley}><meshLambertMaterial vertexColors/></mesh>}
      </group>)}</group>
    <Bridges/>
    <Actions find={find}/>
  </group>;
}
