import { useMemo, useRef } from 'react';
import { CircleGeometry, DoubleSide, Group, type InstancedMesh, Object3D, Vector3 } from 'three';
import { playSplash, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { useForestSight } from '../lands/forest-sight';
import type { PlayerRuntime } from '../runtime';
import { Model } from '../village/market-models';
import { Actions, near, Piece, type Action } from './common';
import { collect, reef, fishColours, useStreet, underwater } from './keepsakes';

const gold='#ffc044', milk='#fffcde', dark='#234260', mint='#5ae3ce';
function fish(c:string,i:number) {
  const m = new Model();
  m.oval(c,[0,0,0],[.54,.35,.21]);
  for (const dir of [-1,1]) {
    m.oval(c,[-.54,dir*.15,0],[.146,.274,.071],[0,0,dir*.61]);
    m.oval(milk,[.27,.063,dir*.163],[.095,.109,.037]);
    m.oval(dark,[.29,.063,dir*.191],[.051,.075,.026]);
    m.oval(c,[-.13,-.05,dir*.19],[.214,.111,.094],[0,0,.4]);
  }
  m.oval(i === 1 ? '#f54484': milk,[-.13,.284,0],[.193,.17,.055],[0,0,-.39]);
  m.oval(milk,[.057,0,0],[.068,.357,.216]);
  m.oval(i === 0 ? milk : '#fa6172',[-.27,0,0],[.046,.301,.187]);
  return m.finish();
}
function coral(m: Model,x:number,y:number,z:number,r:number,c:string) {
  m.oval('#5e6da1',[x,y+.16,z],[r*.89,r*.31,r*.65]);
  for (let j=-1;j<=1;j++) {
    const end = new Vector3(x+j*r*.53, y+r*(j===0 ? 1.36 : .91), z+j*.16);
    m.rod(c,[x,y,z],end.toArray(),r*.135);
    m.oval(c,end.toArray(),[r*.14,r*.15,r*.14]);
    m.rod(c,[x+j*r*.28,end.y*.7,z],[end.x+r*.29,end.y+r*.023,end.z],r*.074);
  }
}
function reefArt(restored:boolean) {
  const m = new Model();
  m.add('#2aa3cb',new CircleGeometry(1,38).scale(13.45,5.94,1),[28,.204,-35],[-Math.PI/2,0,0]);
  m.add('#37c7d0',new CircleGeometry(1,38).scale(12.74,5.5,1),[28,.212,-35],[-Math.PI/2,0,0]);
  for (let i=0;i<25;i++){
    const a=2.4*i;
    const x=28+Math.cos(a)*12.52,z=-35+Math.sin(a)*5.31;
    const r=.39+.13*(i%5);
    if(i%3===0) coral(m,x,.16,z,r,['#fc7193','#ffbd5b','#946ade'][Math.floor(i/3)%3]);
    else {
      m.oval('#455e9a',[x,.146,z],[r*1.16,r*.56,r*.85]);
      for (let j=-1;j<=1;j++) m.oval(j ? mint : '#20b78f',[x+j*.24,r*.85,z],[.14,r*.88,.09],[0,0,-j*.35]);
    }
    m.oval('#86f3e3',[28+Math.cos(a)*9.1,.22,-35+Math.sin(a)*4.13],[r*.71,.018,.13],[0,a,0]);
  }
  reef.forEach(([x,z],i)=>{
    const colour = fishColours[i];
    m.oval('#217dab',[x,.255,z],[1.16,.045,1.16]);
    for (let j=-2;j<=2;j++) {
      const a=j*.49;
      m.oval(colour,[x+Math.sin(a)*.58,.42,z-Math.cos(a)*.58],[.28,.17,.67],[0,-a,0]);
    }
    m.oval(milk,[x,.61,z],[.31,.31,.31]);
    if (restored) coral(m,x-1.6,.18,z-1.96,1.18,colour);
  });
  // An open arch, no doors or timed oxygen. Everyone can swim back out.
  for (const side of [-1,1]) {
    const z=-35+side*2.7;
    m.rod('#236ca3',[24.4,.15,z],[24.4,2.1,z],.41);
    m.rod(mint,[24.4,2.12,z],[24.4,3.56,-35+side*1.17],.39);
    m.oval(gold,[24.4,2.12,z],[.47,.34,.45]);
  }
  m.rod('#236ca3',[24.4,3.56,-36.17],[24.4,3.56,-33.83],.42);
  // A walk-up, open-roof aquarium on the adjacent little sand island.
  m.box(dark,[10,.44,-31.44],[6.9,.65,2.67],.13);
  m.box('#258ba7',[10,1.81,-32.62],[6.54,2.36,.18]);
  m.box(gold,[10,3.16,-31.44],[6.94,.18,2.7]);
  for (const d of [-1,1]) {
    m.box(mint,[10+3.26*d,1.86,-31.44],[.21,2.42,2.44]);
    coral(m,10+d*2.41,.72,-31.46,.63,d===1 ? '#f65c85' : gold);
  }
  for (let i=0;i<8;i++) m.oval(i%2 ? '#f5bc77' : '#f7d99d',[7.43+i*.73,.7,-31.04],[.52,.23,.46]);
  return m.finish();
}

export function Lagoon() {
  const restored = useCampaign(s=>s.done.includes('dive'));
  const caught = useStreet(s=>s.fish);
  const sight = useForestSight();
  const floor = useMemo(()=>reefArt(restored),[restored]);
  const school = useMemo(()=>fishColours.map(fish),[]);
  const tank = useRef<Group>(null), wild = useRef<Group>(null);
  const bubbles = useRef<InstancedMesh>(null);
  const game = useMemo(()=>({ feed:-20, bubble:new Object3D() }),[]);
  useGameFrame((_,dt)=>{
    if (!dt || !tank.current || !wild.current || !bubbles.current) return;
    const t=gameClock.time;
    const time=t-game.feed;
    for (let i=0;i<3;i++) {
      const c=tank.current.children[i], f=wild.current.children[i];
      const u=t*1.43+i*2.09;
      // The first feeding attracts visitors even before any reef friends have been met.
      c.visible = time < 5 || restored || !!(caught & (1<<i));
      c.position.set(10+Math.sin(u)*(time<2 ? .82 : 1.89),1.37+i*.37+Math.cos(u*2)*.17+(time<2?.42:0),-31.17+.28*Math.sin(u));
      c.rotation.y = Math.PI*.5*(Math.tanh(Math.cos(u)*4)-1);
      const [x,z]=reef[i];
      f.position.set(x+Math.sin(u)*1.71,1.68+.54*Math.sin(u*1.4),z+.62*Math.cos(u));
      f.rotation.y=Math.atan2(.62*Math.sin(u),1.71*Math.cos(u));
      f.rotation.z=Math.sin(u*3)*.17;
    }
    for (let i=0;i<bubbles.current.count;i++) {
      const b=game.bubble, u= (i*.412+t*.41)%1;
      const [x,z] = reef[i%3];
      b.position.set(x+Math.sin(i*2.74+t)*1.1,.41+u*3.1,z+Math.cos(i*1.58+t)*.74);
      b.scale.setScalar(.038+.099*Math.sin(Math.PI*u));
      b.updateMatrix();
      bubbles.current.setMatrixAt(i,b.matrix);
    }
    bubbles.current.instanceMatrix.needsUpdate = true;
  });
  function find(p: PlayerRuntime): Action | undefined {
    if (p.position.y>3.5) return;
    if (near(p,10,-29,2.32)) return {
      icon:'🐠',hint: 'Voeren',run() {
        game.feed = gameClock.time;
        playSplash(p.position,false);
        emit('drop',[10,3.5,-30.75],{color: gold,count:16,up:2});
        if (!caught && !restored) reef.forEach(([x,z])=>ring([x,1,z],{color:gold,radius:2,duration:1.75}));
      }
    };
    const i=reef.findIndex(([x,z])=>near(p,x,z,2.2));
    if (i>=0) return {
      icon:'🐟',hint: (caught & (1<<i)) || restored ? 'Bellen' : 'Vriendjes',run() {
        if (collect('fish',i)) {
          playTwinkle(p.position);
          emit('heart',p.position,{count: 9, up: 2});
        } else playXylo(i*2,p.position);
        emit('drop',p.position,{count: 17, color: '#bffff3', up: 4.12});
        p.hop(8);
      }
    };
    if(underwater(p.position.x,p.position.z)) return {icon:'🤿',hint:'Zwem',key:'jump'};
  }
  return <group name="Koraalrif">
    <Piece geo={floor} sight={sight}/>
    <mesh position={[28,1.79,-35]} scale={[13,1,5.68]}>
      <cylinderGeometry args={[1,1,3.33,36]}/>
      <meshBasicMaterial color="#399fec" transparent opacity={.145} depthWrite={false} side={DoubleSide}/>
    </mesh>
    <mesh position={[10,1.88,-30.13]}>
      <planeGeometry args={[6.61,2.5]}/>
      <meshBasicMaterial color="#9dffff" transparent opacity={.24} depthWrite={false}/>
    </mesh>
    <group ref={tank} name="Vissenvriendjes">{school.map((geo,i)=>
      <group key={i}><mesh geometry={geo}><meshLambertMaterial vertexColors/></mesh></group>)}</group>
    <group ref={wild}>{school.map((geo,i)=><group key={i}><Piece geo={geo} size={1.28}/></group>)}</group>
    <instancedMesh ref={bubbles} args={[undefined,undefined,30]} frustumCulled={false}>
      <sphereGeometry args={[1,6,5]}/><meshBasicMaterial color="#e0ffff" transparent opacity={.54} depthWrite={false}/>
    </instancedMesh>
    <Actions find={find}/>
  </group>;
}
