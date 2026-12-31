import { useMemo, useRef } from 'react';
import { CylinderGeometry, type Group, TorusGeometry } from 'three';
import { playBell, playCheep, playTwinkle } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import { letter } from '../quests/story-art';
import { players, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { Model } from '../village/market-models';
import { Actions, near, Piece, type Action, type Sight } from './common';
import { slots } from './keepsakes';

const fur='#ffbc74', cream='#fff8e0', red='#ef425c', blue='#277cd1', navy='#263460', gold='#ffbc25';
const stops = [-14,14];
function courier() {
  const m = new Model();
  m.oval(blue,[0,.77,0],[.55,.65,.49]);
  m.oval(cream,[0,.85,.39],[.35,.43,.13]);
  for (const s of [-1,1]) {
    m.oval(fur,[s*.29,.17,.22],[.26,.19,.38]);
    m.oval(fur,[s*.41,2.38,-.16],[.208,.68,.175],[0,0,-s*.21]);
    m.oval('#ff8c8f',[s*.41,2.43,-.033],[.109,.47,.073],[0,0,-s*.21]);
  }
  m.oval(fur,[0,1.52,0],[.714,.622,.585],undefined,15);
  for (const s of [-1,1]) {
    m.oval(navy,[s*.25,1.58,.543],[.084,.124,.068]);
    m.oval(cream,[s*.25+.016,1.622,.601],[.029,.04,.019]);
    m.oval('#ff927d',[s*.412,1.389,.465],[.119,.064,.043]);
    m.oval(cream,[s*.129,1.312,.526],[.187,.142,.126]);
  }
  m.oval(navy,[0,1.405,.646],[.102,.066,.059]);
  m.add(navy,new TorusGeometry(.075,.021,4,10,Math.PI),[0,1.274,.635],[0,0,Math.PI]);
  m.oval(blue,[0,2.06,.165],[.575,.225,.521]);
  m.oval(navy,[0,1.96,.437],[.511,.068,.39]);
  m.oval(gold,[0,2.137,.615],[.104,.094,.035]);
  m.rod('#a85136',[.42,1.17,.27],[-.44,.68,.56],.057);
  m.box('#bc583b',[-.441,.67,.462],[.629,.447,.311],.061,[0,0,.17]);
  m.box('#e58c52',[-.449,.788,.645],[.655,.245,.061],.044,[0,0,.17]);
  m.oval(gold,[-.428,.68,.698],[.061,.061,.022]);
  m.oval(fur,[-.535,1.046,.34],[.195,.336,.19],[0,0,.53]);
  m.oval(cream,[0,.58,-.455],[.29,.29,.26]);
  return m.finish();
}
function paw() {
  const m = new Model();
  m.oval(blue,[.13,.14,0],[.173,.32,.187],[0,0,-.8]);
  m.oval(fur,[.32,.37,.075],[.185,.239,.176],[0,0,-.6]);
  m.oval(cream,[.32,.36,.225],[.108,.118,.053]);
  return m.finish();
}
function mailbox() {
  const m = new Model();
  m.add(navy,new CylinderGeometry(.56,.74,.27,14),[0,.21,0],[0,0,0]);
  m.add(red,new CylinderGeometry(.42,.42,.88,14),[0,.68,0],[0,0,0]);
  m.box(red,[0,1.55,0],[1.54,1.37,1.04],.176);
  m.oval(red,[0,2.09,0],[.75,.39,.5]);
  m.box(navy,[0,1.839,.504],[1.035,.172,.12],.06);
  m.box(gold,[0,1.94,.566],[1.16,.093,.161],.036);
  m.box(cream,[0,1.337,.529],[.8,.475,.095],.043);
  for(const s of [-1,1]) m.rod(red,[s*.348,1.528,.589],[0,1.268,.593],.019);
  m.oval(gold,[0,1.282,.597],[.078,.078,.043]);
  return m.finish();
}
function pennant() {
  const m = new Model();
  m.rod(navy,[0,0,0],[0,1.27,0],.064);
  m.oval(gold,[0,1.34,0],[.099,.099,.099]);
  m.box('#06b69e',[.387,1.01,0],[.786,.47,.114],.052);
  for(const s of [-1,1]) m.oval(cream,[.394+s*.052,1.007,.064],[.078,.122,.037],[0,0,-s*.72]);
  return m.finish();
}
function bunting() {
  const m = new Model();
  for(const s of [-1,1]) {
    m.rod(navy,[9+4.22*s,.1,33.66],[9+4.22*s,4.35,33.66],.078);
    m.oval(gold,[9+4.22*s,4.46,33.66],[.167,.167,.167]);
  }
  for(let i=0;i<10;i++) {
    const x=4.78+i*.844, h=(j:number)=>4.22-.61*Math.sin(j*Math.PI/10);
    m.rod(cream,[x,h(i),33.66],[x+.844,h(i+1),33.66],.036);
    m.add([gold,red,blue,'#30d8a8'][i%4],new CylinderGeometry(.39,.042,.63,4),
      [x+.422,h(i+.5)-.28,33.66],[0,.773,.21*Math.cos(i)]);
  }
  return m.finish();
}

export function Post({sight}: {sight:Sight}) {
  const delivered = useCampaign(s=>s.done.includes('post'));
  const ready = useCampaign(s=>!s.players.some(p=>p.active==='post' && (p.progress.post??0)<2));
  const models=useMemo(()=>({bunny:courier(), arm:paw(), card:letter(), box:mailbox(), flag:pennant(), line:bunting()}),[]);
  const rabbit=useRef<Group>(null),arm=useRef<Group>(null),card=useRef<Group>(null);
  const post=useRef<Group>(null),flag=useRef<Group>(null),markers=useRef<Group>(null);
  const state=useMemo(()=>({
    sent:slots.map(()=>0), active:slots.map(()=>false), burst:delivered, bounce:-5
  }),[]);
  useGameFrame((_,dt)=>{
    if(!dt || !rabbit.current || !card.current || !arm.current || !post.current || !flag.current || !markers.current) return;
    const t=gameClock.time;
    const x=delivered ? 11.84 : 6.96, z=delivered ? 34.66 : 12.52;
    let yaw=delivered?-.47:-.8, best=18;
    for(const p of players.values()) {
      if(p.bot||p.asleep)continue;
      const dx=p.position.x-x, dz=p.position.z-z, distance=Math.hypot(dx,dz);
      if(distance<best) { best=distance; yaw=Math.atan2(dx,dz); }
    }
    const hop=Math.max(0,Math.sin(t*3.47))**3;
    const lifting=Math.sin(t*4.77);
    rabbit.current.position.set(x,.16+(best<9?.36:.129)*hop,z);
    rabbit.current.rotation.y=yaw+.102*Math.sin(t*3.44);
    rabbit.current.rotation.z=.049*Math.sin(t*3.57);
    card.current.position.y=1.05+lifting*.075;
    card.current.rotation.z=.19+lifting*.102;
    arm.current.rotation.z=.31+.55*Math.sin(t*7.42);
    post.current.rotation.z+=((delivered||ready?0:-.97)-post.current.rotation.z)*(1-Math.exp(-dt*7));
    flag.current.rotation.z=delivered?.059*Math.sin(t*4)+Math.max(0,state.bounce-t)*.82:-1.58;
    if(delivered && !state.burst) {
      burstConfetti([9,3.54,34],57);
      playBell([9,1,34]);
      state.burst = true;
    }
    for(const slot of slots) {
      const holder=players.get(slot), group=markers.current.children[slot];
      if(!holder || holder.asleep || useCampaign.getState().players[slot].active) state.active[slot]=false;
      group.visible=state.active[slot] && !!holder;
      if(!group.visible || !holder) continue;
      const end=stops[(slot+state.sent[slot])%2];
      const {x:ox,z:oz}=holder.position;
      group.children.forEach((g,index)=>{
        g.layers.set(hintLayer(slot));
        if(!index){
          g.position.set(end,2.54+.14*lifting,21);
          g.rotation.y=.27*lifting;
          return;
        }
        const u=(index+.71*(t%1))/12;
        g.position.set(ox*(1-u)+end*u,.27+.17*Math.sin(index+t*3),oz*(1-u)+21*u);
      });
    }
  });
  function find(p: PlayerRuntime): Action | undefined {
    if(p.position.y>1.91)return;
    const i=p.slot;
    if(state.active[i]){
      const x=stops[(i+state.sent[i])%2];
      if (near(p,x,21,2.63)) return {
        icon:'💌',hint:'Bezorgen',run(){
          state.active[i]=false;
          state.sent[i]++;
          playTwinkle(p.position);
          emit('heart',[x,1.74,21],{count:17,up:3.2});
          burstConfetti([x,1.76,21],18);
        }
      };
    }
    if(near(p,9,34,2.24))return{
      icon:'📮',hint:state.active[i]?'Andere kant':'Post halen',run(){
        if(state.active[i]) state.sent[i]++;
        state.active[i]=true;
        state.bounce=gameClock.time+1;
        playCheep(p.position);
        ring([9,.22,34],{radius:2.31,color:PLAYER_COLORS[i]});
      }
    };
  }
  return <group name="Feestpost">
    <group ref={rabbit} name="Postbode Pluis">
      <Piece geo={models.bunny} sight={sight}/>
      <group ref={arm} position={[.46,1.05,.17]}><Piece geo={models.arm}/></group>
      <group ref={card} position={[-.59,1.05,.65]} scale={.53}><Piece geo={models.card}/></group>
    </group>
    <group ref={post} name="Feestbrievenbus" position={[9,.12,33.59]} rotation-z={ready||delivered?0:-.97}>
      <Piece geo={models.box} sight={sight}/>
      <group ref={flag} position={[.813,1.76,0]}><Piece geo={models.flag}/></group>
    </group>
    {delivered&&<Piece geo={models.line} sight={sight} name="Feestlijn"/>}
    <group ref={markers} name="Postroute">
      {slots.map(slot=><group key={slot} visible={false}>
        <mesh geometry={models.card} scale={.74}><meshLambertMaterial vertexColors/></mesh>
        {Array.from({length:11},(_,i)=><mesh key={i} scale={.109}>
          <sphereGeometry args={[1,6,4]}/><meshBasicMaterial color={PLAYER_COLORS[slot]}/>
        </mesh>)}
      </group>)}
    </group>
    <Actions find={find}/>
  </group>;
}
