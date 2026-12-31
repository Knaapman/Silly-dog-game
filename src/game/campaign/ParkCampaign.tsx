import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Group, Sprite, SRGBColorSpace } from 'three';
import { useGameFrame, gameClock, gameNow } from '../clock';
import { PLAYER_COLORS } from '../config';
import { padIdOf, type SourceId } from '../input';
import { actionSlots } from '../padProfile';
import { players, vehicleOf } from '../runtime';
import { playing, take } from '../play/Interactions';
import { racing, inPlaySession, sprintInvitation } from '../play/busy';
import { useSky } from '../sky/state';
import { useGame } from '../store';
import { hintLayer, viewFor } from '../views';
import { narrate } from '../village/places';
import { makeCompass } from '../lands/park-guide';
import { atDuckBooth } from '../lands/star-shot';
import { callKey, jumpKey } from '../noiseCue';
import { zone, type Point } from '../worldspace';
import { playBell, playBoing, playCheer, playClack, playTwinkle, playXylo } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { festivalCue } from '../festival/cues';
import { rideSpot } from '../expansion/rides';
import { recordPlay } from '../playStats';
import { beaconHints, useBeacon } from '../quests/BeaconProgress';
import { chickHints, useChick } from '../quests/ChickProgress';
import { stories, useStories } from '../quests/StoryProgress';
import { activities, byId, label, type ActivityDefinition, type Step } from './catalog';
import { advance, isClassic, startQuest, useCampaign } from './state';
import { invitation, localPoint, publish, type Hint } from './guide';

const gold='#ffc538', mint='#53ecbc', blue='#50cafa';
const actionLine:Partial<Record<Step['action'],string>>={
  build:'Druk in het groen', catch:'Vang het plaatje', play:'Loop op het lichtje',
  jump:'Spring op de ster', run:'Volg de poortjes'
};
const verbs:Partial<Record<Step['action'],string>>={
  carry:'Pak', jump:'Spring', call:'Roep', lights:'Licht aan', music:'Speel', fireworks:'Knallen!'
};
function faceButton(source:SourceId,jump=false){
  return source.startsWith('pad')?actionSlots(padIdOf(source))[jump?0:3]:undefined;
}
function ticketCard(){
  const c=document.createElement('canvas');
  c.width=c.height=160;
  const map=new CanvasTexture(c);
  map.colorSpace=SRGBColorSpace;
  const ctx=c.getContext('2d')!;
  let old='';
  return {map,paint(icon:string,color:string){
    if(old===icon+color) return;
    old=icon+color;
    ctx.clearRect(0,0,160,160);
    for(const [radius,fill] of [[77,'#33355c'],[72,color],[60,'#fffae7']] as const){
      ctx.beginPath();ctx.arc(80,80,radius,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();
    }
    ctx.font='78px "Segoe UI Emoji", sans-serif';
    ctx.fillStyle='#25294d';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(icon,80,84,108);
    map.needsUpdate=true;
  }};
}
function Invitation({offer}:{offer:Offer}){
  const {q,point:pos,bonus}=offer;
  const card=useMemo(ticketCard,[]);
  const ref=useRef<Group>(null!);
  const color=bonus?blue:gold;
  useEffect(()=>()=>card.map.dispose(),[card]);
  useGameFrame(()=>{
    const group=ref.current;
    const mask=offer.mask&~offer.covered;
    group.visible=!!mask;
    if(!group.visible)return;
    if(group.layers.mask!==mask)group.traverse(node=>node.layers.mask=mask);
    card.paint(q.icon,color);
    const wave=Math.sin(gameClock.time*3+pos.x);
    group.children[1].position.y=2.1+.16*wave;
    group.children[2].rotation.y=gameClock.time*1.6;
  });
  return <group name={'Uitnodiging '+q.title} position={[pos.x,pos.y,pos.z]} ref={ref} visible={false}>
    <mesh rotation-x={-Math.PI/2} position-y={.08}>
      <ringGeometry args={[1.18,1.36,28]}/><meshBasicMaterial color={color} side={2}/>
    </mesh>
    <LabelSprite kind="ticket" scale={[1.8,1.8,1]}><spriteMaterial map={card.map} depthWrite={false}/></LabelSprite>
    <group position-y={.76}>
      {Array.from({length:5},(_,i)=><mesh key={i} rotation-z={i*Math.PI*.4} position={[Math.sin(-i*Math.PI*.4)*.24,Math.cos(i*Math.PI*.4)*.24,0]}>
        <coneGeometry args={[.25,.57,5]}/><meshStandardMaterial color={color} emissive={color} emissiveIntensity={.38}/>
      </mesh>)}
    </group>
  </group>;
}
function storyHint(id:string):[string,number,number]{
  if(id==='chick'){const {stage}=useChick.getState();return [chickHints[stage],stage,6];}
  if(id==='lights'){const {stage}=useBeacon.getState();return [beaconHints[stage],stage,3];}
  const sid=id==='bear'?'story1':'story2', stage=useStories.getState()[sid].stage;
  return [stories[sid][stage]?.hint??'Goed gedaan!',stage+1,stories[sid].length];
}

type Offer = {q:ActivityDefinition; step:Step; bonus:boolean; point:Point; mask:number; covered:number};
const pages=[0,1,2];
const waveColors=['#ed6b77','#ffd042','#52b2fa'];
function Guide({anchor,slot,offers}:{anchor:number;slot:number;offers:Offer[]}){
  const ref=useRef<Group>(null!);
  const icon=useRef<Sprite>(null!);
  const carried=useRef<Sprite>(null!);
  const card=useMemo(ticketCard,[]),parcel=useMemo(ticketCard,[]);
  const memory=useMemo(()=>({
    key:'',hits:0,misses:0,nearTime:0,seconds:0,assist:false,spoken:false,
    phase:0,wait:0,feedback:null as Hint|null,until:0,ride:'',routeX:0,routeZ:0,target:{x:0,y:0,z:0},
    heading:undefined as ReturnType<typeof makeCompass>|undefined
  }),[]);
  useEffect(()=>()=>{card.map.dispose();parcel.map.dispose();publish(slot,null);},[card,parcel,slot]);
  const mask=1<<hintLayer(slot), color=PLAYER_COLORS[slot];
  useGameFrame((_,dt)=>{
    const g=ref.current, p=players.get(slot), t=gameClock.time;
    const s=memory;
    if(!g||!dt)return;
    g.visible=false;
    if(!p||!playing(p)||useSky.getState().slots[slot]||inPlaySession.has(p)) return publish(slot,null);
    const kid=useCampaign.getState().players[slot];
    const pos=p.position, source=p.source as SourceId;
    if(!kid)return;
    const active=kid.active;
    if(active) {
      s.seconds+=dt;
      if(s.seconds>=1){s.seconds-=1;recordPlay(label(active),'seconds');}
    } else s.seconds=0;
    if(racing.has(p)) return publish(slot,null);
    if(vehicleOf.has(p)){
      s.target.x=pos.x;s.target.y=pos.y+1.6;s.target.z=pos.z;
      const task=active&&byId.get(active),part=active?kid.progress[active]??0:0;
      const goal=task&&task.steps[part];
      if(goal&&goal.action==='ride'){
        s.ride=task.id;
        const driving=['cart','truck','tractor','bumper'].includes(task.id);
        const line=driving?'Rijd een stukje':task.id==='fire'?'Spuit water!':goal.hint;
        return publish(slot,{icon:goal.icon,title:task.title,line,current:part,total:task.steps.length,button:task.id==='fire'?callKey(source):'',
          verb:'Spuit',face:faceButton(source),point:s.target,inviting:false,assist:false,bonus:false});
      }
      if(s.ride && ['cart','truck','tractor','bumper','fire'].includes(s.ride)) {
        return publish(slot,{icon:'✅',title:'Rit gelukt!',line:'Spring om af te stappen',current:0,total:0,button:jumpKey(source),
          verb:'Stap af',face:faceButton(source,true),point:s.target,inviting:false,assist:false,bonus:false});
      }
      return publish(slot,null);
    }
    s.ride='';
    if(!active&&s.feedback&&t<s.until) return publish(slot,s.feedback);
    if(active&&isClassic(active)){
      const [line,current,total]=storyHint(active);
      const q=byId.get(active)!;
      return publish(slot,{icon:q.icon,title:q.title,line,current,total,button:'',inviting:false,assist:false,bonus:false});
    }
    let q=active?byId.get(active):undefined, step:Step|undefined, bonus=false;
    const index=active?kid.progress[active]??0:0;
    if(q) step=q.steps[index];
    else {
      // One nearby ticket per child. Its icon gives way to a local button within reach.
      if(sprintInvitation.has(p)||p.isLaunched())return publish(slot,null);
      let best=12, nearest:Offer|undefined;
      for(const offer of offers){
        const point=offer.point;
        if(Math.abs(pos.y-point.y)>=2.65)continue;
        const distance=Math.hypot(point.x-pos.x,point.z-pos.z);
        if(distance<best){best=distance;nearest=offer;}
      }
      if(!nearest||best>=2.6){
        if(nearest)nearest.mask|=mask;
        s.nearTime=0;
        return publish(slot,null);
      }
      // Another child a few steps behind sees the same bubble in a shared view.
      nearest.covered|=viewFor(slot)?.members.reduce((bits,i)=>bits|1<<hintLayer(i),mask)??-1;
      q=nearest.q;step=nearest.step;bonus=nearest.bonus;
    }
    if(!step||!q)return publish(slot,null);
    if(active && step.action==='ride')step=rideSpot(q.id,step);
    const {action}=step;
    const point=localPoint(anchor,step);
    const key=q.id+'/'+index+'/'+!!active;
    if(key!==s.key){
      Object.assign(s,{key,hits:0,misses:0,nearTime:0,assist:false,spoken:false,phase:0,wait:0,routeX:point.x,routeZ:point.z,
        heading:makeCompass(zone(anchor),point)});
      if(active)narrate(step.hint);
    }
    if(action==='ride'&&Math.hypot(s.routeX-point.x,s.routeZ-point.z)>5){
      s.routeX=point.x;s.routeZ=point.z;s.heading=makeCompass(zone(anchor),point);
    }
    const [trail,scene,blocks,pads]=g.children;
    g.visible=true;
    const multi=action==='play'||action==='build'||action==='run'||action==='catch';
    const external=action==='race'||action==='surf'||action==='ride'||action==='toss';
    const dist=Math.hypot(point.x-pos.x,point.z-pos.z);
    const local=dist<6 && Math.abs(pos.y-point.y)<3;
    if(local&&active) s.nearTime+=dt;
    if(!s.assist && active&&!external&&(s.misses>=2||s.nearTime>15)){
      s.assist=true;
      recordPlay(label(q.id),'help');
      narrate(actionLine[action]??step.hint);
    }
    s.phase+=dt*(s.assist?.53:1);
    // Launch from the item at the first step, then steer the challenge itself.
    const lane=(s.hits+[0,2,1][(q.title.length+index)%3])%3;
    const slider=Math.sin(s.phase*1.83)*2.12;
    const tx=point.x+(active?(action==='catch'?Math.sin(s.phase*1.4)*2.6:action==='play'?(lane-1)*2.6:
      action==='run'?[0,3,-2.8][s.hits]:0):0);
    const tz=point.z+(active?(action==='run'?[0,3.8,6][s.hits]:action==='catch'?Math.cos(s.phase)*1.6:0):0);
    const gap=Math.hypot(tx-pos.x,tz-pos.z);
    const near=active&&action==='toss'
      ? atDuckBooth(pos.x-point.x+step.x,pos.y,pos.z-point.z+step.z)
      : gap<(active?(action==='play'||action==='catch'||action==='run'?(s.assist?2.45:1.5):s.assist?4:2.7):2.6)
      &&Math.abs(pos.y-point.y)<(s.assist?6:2.65);
    const ready=t>=s.wait&&(s.assist||Math.abs(slider)<.94);
    const enter=active&&(action==='play'||action==='catch'||action==='run');
    // Rides, races and booths already paint a cue that knows their own controls.
    const showing=near && !enter && !(active&&external) && !p.isLaunched();
    const jump=!!active&&action==='jump';
    const act=active?step.hint:q.title;
    const title=active?(q.kind==='extra'?'Deel '+(1+Math.floor(index/3))+' · ':'')+q.title:
      (q.kind==='finale'?'Finale':q.kind==='extra'?'Achter het podium':zone(step.area).name);
    const line=active&&local&&multi?actionLine[action]+'  '+s.hits+'/3':act;
    const timing=active&&showing&&action==='build'?(ready?'go':'wait'):undefined;
    s.target.x=tx;s.target.y=Math.max(point.y+1.55,pos.y+1.1*p.size);s.target.z=tz;
    const message:Hint={icon:active?step.icon:q.icon,title,line,
      current:index,total:active?q.steps.length:0,
      point:showing?s.target:undefined,face:showing?faceButton(source,jump):undefined,
      verb:!active?'Speel mee!':timing?ready?'Nu!':'Wacht':verbs[action],
      button:showing?(jump?jumpKey(source):callKey(source)):'',inviting:!active,bonus:bonus||q.kind==='extra',assist:s.assist,timing};
    publish(slot,message);
    if(!active&&near&&!s.spoken){
      s.nearTime+=dt;
      if(s.nearTime>.5){s.spoken=true;narrate(q.title+'. Speel mee!');}
    }
    const dir=s.heading!(pos,dist<=12?{x:tx,z:tz}:undefined);
    trail.visible=!!active && !near && !sprintInvitation.has(p);
    trail.position.set(pos.x,pos.y-.13,pos.z);
    trail.rotation.y=dir;
    trail.children.forEach((dot,i)=>{
      const off=(t*1.4)%1;
      const a=i===4?1.38:2.1+(i+off)*.78;
      dot.position.set(0,.35+.1*Math.sin(t*4-i),a);
      dot.visible=gap>a-.2;
      if(i!==4) dot.scale.setScalar(1-.14*i);
    });
    const demo=active&&action==='jump'?Math.abs(Math.sin(t*3))*.94:0;
    scene.visible=!active||(!external||(action==='ride'||action==='toss')&&!near)&&dist<34;
    scene.position.set(tx,point.y,tz);
    icon.current.visible=!!active&&!showing;
    icon.current.position.y=1.88+.12*Math.sin(3*t)+demo;
    if(scene.visible&&icon.current.visible)card.paint(step.icon,action==='build'&&local?(ready?mint:'#fc7b77'):color);
    blocks.visible=!!active&&action==='build'&&dist<16;
    blocks.position.set(tx,point.y+.23,tz);
    blocks.children.forEach((child,j)=>{
      child.visible=j<=s.hits;
      child.position.x=j===s.hits?slider:0;
    });
    pads.visible=!!active&&action==='play'&&dist<16;
    pads.position.set(point.x,point.y+.05,point.z);
    pads.children.forEach((child,j)=>child.scale.y=j===lane?1.8+.6*Math.sin(t*5):.55);
    const previous=q.steps[index-1];
    const carrying=!!active&&previous?.action==='carry'&&!external;
    carried.current.visible=carrying;
    if(carrying){
      parcel.paint(previous.icon,mint);
      carried.current.position.set(pos.x-.86,pos.y+.72+.09*Math.sin(t*6),pos.z);
    }
    g.userData={id:q.id,step:index,x:tx,z:tz,y:point.y,near,ready,hits:s.hits};
    if(t<s.wait||p.isLaunched())return;
    if(!active){
      if(near&&!sprintInvitation.has(p)&&take(p,'noise')){
        if(startQuest(slot,q.id)){playBell(pos);ring(pos,{color:gold,radius:2.7});}
        else {s.feedback={...message,button:'',inviting:false,line:'Help eerst mee met de andere finale'};s.until=t+3;}
      }
      return;
    }
    if(external||!near)return;
    if(action==='jump'){
      if(!p.jumpedAt||gameNow()-p.jumpedAt>90)return;
    } else if(!enter&&!take(p,'noise'))return;
    if(action==='build'&&!ready){
      s.misses++;s.wait=t+.16;
      playBoing(pos,.75);
      recordPlay(label(q.id),'retry',Math.min(3,index+1));
      return;
    }
    if(multi){
      if(action==='build')playClack(pos,.7);
      playXylo(action==='play'?lane*2+1:s.hits*2+2,pos);
      emit('star',pos,{color:[mint,gold],count:7,up:3});
      s.wait=t+.43;
      s.hits++;
      if(s.hits<3)return;
    }
    if(action==='lights'||action==='fireworks'||action==='music') festivalCue(slot,q.id==='concert'?'concert':action);
    if(!advance(slot,q.id,index))return;
    const final=index===q.steps.length-1;
    ring(pos,{radius:3.4,color:mint});
    if(final){
      playCheer();
      burstConfetti(pos,54,5);
      s.feedback={...message,icon:q.kind==='finale'?'🎉':'🏅',line:'Goed gedaan!',current:index+1,button:'',timing:undefined};
      s.until=t+3.1;
    } else playTwinkle(pos);
  },-2);
  return <group ref={ref} name={'Parkfeest '+slot} visible={false}>
    <group>
      {[0,1,2,3].map(i=><mesh key={i} layers-mask={mask} renderOrder={12}>
        <sphereGeometry args={[.16,7,5]}/><meshBasicMaterial color={i%2?'#fff5b0':color} depthTest={false} depthWrite={false}/>
      </mesh>)}
      <mesh rotation-x={Math.PI/2} layers-mask={mask} renderOrder={13}>
        <coneGeometry args={[.34,.73,5]}/><meshBasicMaterial color={color} depthTest={false} depthWrite={false}/>
      </mesh>
    </group>
    <group>
      <LabelSprite kind="ticket" ref={icon} scale={[1.46,1.46,1]} layers-mask={mask} renderOrder={10}>
        <spriteMaterial map={card.map} depthTest={false} depthWrite={false}/>
      </LabelSprite>
      <mesh rotation-x={-Math.PI/2} position-y={.09} layers-mask={mask}>
        <ringGeometry args={[1.1,1.32,32]}/><meshBasicMaterial color={color} side={2}/>
      </mesh>
    </group>
    <group>{pages.map(i=><mesh key={i} position-y={i*.4} layers-mask={mask}>
      <boxGeometry args={[1.8,.39,.86]}/><meshStandardMaterial color={waveColors[i]}/>
    </mesh>)}</group>
    <group>{pages.map(i=><mesh key={i} position-x={(i-1)*2.6} layers-mask={mask}>
      <cylinderGeometry args={[1.15,1.21,.22,16]}/><meshStandardMaterial color={waveColors[i]}/>
    </mesh>)}</group>
    <sprite ref={carried} scale={[.82,.82,1]} layers-mask={mask} renderOrder={12}>
      <spriteMaterial map={parcel.map} depthWrite={false} depthTest={false}/>
    </sprite>
  </group>;
}

export function ParkCampaign({anchor}:{anchor:number}){
  const done=useCampaign(s=>s.done);
  const roster=useGame(s=>s.players);
  const offers=useMemo(()=>activities.filter(q=>!done.includes(q.id)).map(q=>{
    const step=invitation(q);
    return {q,step,point:localPoint(anchor,step),bonus:q.kind==='extra',mask:0,covered:0};
  }),[done,anchor]);
  // Guide (-2) selects the visible camera layers before Invitation (0) draws them.
  useGameFrame(()=>{for(const offer of offers)offer.mask=offer.covered=0;},-3);
  return <group name="Het Grote Parkfeest">
    {offers.map(offer=><Invitation key={offer.q.id} offer={offer}/>)}
    {roster.filter(k=>!k.bot&&!k.picking).map(k=><Guide key={k.slot} slot={k.slot} anchor={anchor} offers={offers}/>)}
  </group>;
}
