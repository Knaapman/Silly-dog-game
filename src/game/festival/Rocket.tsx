import { useEffect, useMemo, useRef } from 'react';
import { Group, MathUtils, Vector3 } from 'three';
import { playTwinkle, playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit } from '../fx';
import { controls, playing, take } from '../play/Interactions';
import { boarded, canBoard, debugInfo, players, readyToHopOff, rider, vehicleOf, type PlayerRuntime } from '../runtime';
import { Banner, showButton } from './Prompts';
import { hoop, rocketDock, ship } from './reward-art';
import { jade } from './stage-art';
import { courseTime, gateTime, orbit, turns } from './star-route';

export function Rocket({x,z}:{x:number;z:number}) {
  const art = useMemo(() => ({base:rocketDock(), ship:ship(), hoop:hoop()}), []);
  const craft = useRef<Group>(null), gates = useRef<Group>(null);
  const s = useMemo(()=>({
    passenger:null as PlayerRuntime|null, at:new Vector3(), next:new Vector3(),
    seat:new Vector3(), age:0, steer:0, nextRing:0, scored:0, smoke:0
  }),[]);
  useEffect(()=>{
    debugInfo.starship=s;
    return ()=>{
      if(s.passenger && vehicleOf.get(s.passenger)===s) s.passenger.hold(null);
      delete debugInfo.starship;
      for (const geo of Object.values(art)) geo.dispose();
    };
  },[s,art]);
  useGameFrame((_,dt)=>{
    if(!dt || !craft.current || !gates.current) return;
    if(!s.passenger) {
      craft.current.position.set(0,.27+.1*Math.cos(gameClock.time*3),0);
      craft.current.rotation.set(0,0,0);
      gates.current.visible=false;
      for(const p of players.values()) {
        if(!playing(p) || !canBoard(p) || rider(p.slot)!==p || p.position.y>2.65 ||
            Math.hypot(p.position.x-x,p.position.z-z)>2.57) continue;
        showButton(p,x,2.4,z+.54);
        if(!take(p,'noise')) continue;
        s.passenger=p;
        s.age=s.steer=s.nextRing=s.scored=s.smoke=0;
        boarded(p);
        playWhoosh(p.position);
        gates.current.visible=true;
        gates.current.children.forEach(g=>g.visible=true);
        break;
      }
    }
    const p=s.passenger;
    if(!p) return;
    const input=controls(p);
    const aboard=playing(p) && rider(p.slot)===p && (!s.age || vehicleOf.get(p)===s);
    s.age+=dt;
    if(!aboard || s.age>=courseTime || (readyToHopOff(p)&&input.pressed.jump)) {
      if(vehicleOf.get(p)===s) p.hold(null);
      s.passenger=null;
      if(aboard) {
        if(s.age>=courseTime) {
          burstConfetti(p.position,16+6*s.scored);
          playTwinkle(p.position,1+s.scored*.06);
        }
        s.seat.copy(p.position);
        s.seat.y=0;
        s.seat.z+=1.75;
        p.launchTo(s.seat,p.position.y+1.2);
      }
      return;
    }
    const f=s.age/courseTime;
    s.steer=MathUtils.damp(s.steer,MathUtils.clamp(input.x,-1,1),6,dt);
    orbit(f,s.steer,s.at);
    orbit(f+.001,s.steer,s.next);
    const yaw=Math.atan2(s.next.x-s.at.x,s.next.z-s.at.z);
    craft.current.position.copy(s.at);
    craft.current.rotation.set(0,yaw,-s.steer*.2,'YXZ');
    s.seat.set(x+s.at.x,s.at.y+1.13+p.size*.5,z+s.at.z);
    p.hold(s.seat,false,yaw,s);
    if(s.age>1) showButton(p,s.seat.x,s.seat.y+1.6,s.seat.z,true);
    if(s.age>=s.smoke) {
      s.smoke=s.age+.14;
      emit('star',[s.seat.x-1.6*Math.sin(yaw),s.at.y+.55,s.seat.z-1.6*Math.cos(yaw)],
        {count:3,up:.72,size:.2,color:['#ffce3d','#ffeaff']});
    }
    if(s.nextRing<turns.length && f>=gateTime(s.nextRing)) {
      const gate=gates.current.children[s.nextRing];
      gate.visible=false;
      if(s.at.distanceTo(gate.position)<1.62) {
        playXylo(s.scored++,s.seat);
        emit('star',s.seat,{count:22,up:3.1});
      }
      s.nextRing++;
    }
  });
  return <>
    <mesh geometry={art.base}><meshLambertMaterial vertexColors/></mesh>
    <Banner title="Sterrenvlucht" color={jade} y={3.86}/>
    <group ref={craft}><mesh geometry={art.ship}><meshLambertMaterial vertexColors/></mesh></group>
    <group ref={gates} visible={false}>
      {turns.map((turn,i)=><mesh key={i} position={orbit(gateTime(i),turn)}
        rotation={[0,-gateTime(i)*Math.PI*2,0]} geometry={art.hoop}><meshBasicMaterial vertexColors/></mesh>)}
    </group>
  </>;
}
