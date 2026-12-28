import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Group, Sprite, SRGBColorSpace } from 'three';
import { useGameFrame, gameClock, gameNow } from '../clock';
import { PLAYER_COLORS } from '../config';
import { type SourceId } from '../input';
import { players, vehicleOf } from '../runtime';
import { playing, take } from '../play/Interactions';
import { racing, inPlaySession, sprintInvitation } from '../play/busy';
import { useSky } from '../sky/state';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { narrate } from '../village/places';
import { makeCompass } from '../lands/park-guide';
import { atDuckBooth } from '../lands/star-shot';
import { walkTo } from '../lands/access';
import { callKey, jumpKey } from '../noiseCue';
import { zone } from '../worldspace';
import { playBell, playBoing, playCheer, playClack, playTwinkle, playXylo } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { festivalCue } from '../festival/cues';
import { rideSpot } from '../expansion/rides';
import { recordPlay } from '../playStats';
import { beaconHints, useBeacon } from '../quests/BeaconProgress';
import { chickHints, useChick } from '../quests/ChickProgress';
import { stories, useStories } from '../quests/StoryProgress';
import { activities, byId, label, names, type ActivityDefinition, type Step } from './catalog';
import { advance, available, isClassic, startQuest, useCampaign } from './state';
import { choicesForPark, countArea, invitation, localPoint, publish, type Hint } from './guide';

const gold='#ffc538', mint='#53ecbc', blue='#50cafa';
const actionLine:Partial<Record<Step['action'],string>>={
  build:'Druk in het groen', catch:'Vang het plaatje', play:'Loop op het lichtje',
  jump:'Spring op de ster', run:'Volg de poortjes'
};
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
function Invitation({q,anchor,bonus}:{q:ActivityDefinition;anchor:number;bonus:boolean}){
  const pos=localPoint(anchor,invitation(q));
  const card=useMemo(ticketCard,[]);
  const ref=useRef<Group>(null!);
  const color=bonus?blue:gold;
  useEffect(()=>()=>card.map.dispose(),[card]);
  useGameFrame(()=>{
    const group=ref.current;
    group.visible=false;
    for(const p of players.values()) {
      if(playing(p)&&!useCampaign.getState().players[p.slot]?.active&&!useSky.getState().slots[p.slot]&&
        Math.hypot(p.position.x-pos.x,p.position.z-pos.z)<24) {group.visible=true;break;}
    }
    if(!group.visible)return;
    card.paint(q.icon,color);
    const wave=Math.sin(gameClock.time*3+pos.x);
    group.children[1].position.y=2.1+.16*wave;
    group.children[2].rotation.y=gameClock.time*1.6;
  });
  return <group name={'Uitnodiging '+q.title} position={[pos.x,pos.y,pos.z]} ref={ref} visible={false}>
    <mesh rotation-x={-Math.PI/2} position-y={.08}>
      <ringGeometry args={[1.18,1.36,28]}/><meshBasicMaterial color={color} side={2}/>
    </mesh>
    <sprite scale={[1.8,1.8,1]}><spriteMaterial map={card.map} depthWrite={false}/></sprite>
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

type Offer = {q:ActivityDefinition; step:Step; bonus:boolean};
const pages=[0,1,2];
const waveColors=['#ed6b77','#ffd042','#52b2fa'];
function Guide({anchor,slot,offers}:{anchor:number;slot:number;offers:Offer[]}){
  const ref=useRef<Group>(null!);
  const icon=useRef<Sprite>(null!);
  const carried=useRef<Sprite>(null!);
  const card=useMemo(ticketCard,[]),parcel=useMemo(ticketCard,[]);
  const memory=useMemo(()=>({
    key:'',hits:0,misses:0,nearTime:0,seconds:0,assist:false,spoken:false,
    phase:0,wait:0,feedback:null as Hint|null,until:0,ride:'',routeX:0,routeZ:0,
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
    const {players:kids,chapter,done}=useCampaign.getState(),kid=kids[slot];
    const pos=p.position, source=p.source as SourceId;
    if(!kid)return;
    const active=kid.active;
    if(active) {
      s.seconds+=dt;
      if(s.seconds>=1){s.seconds-=1;recordPlay(label(active),'seconds');}
    } else s.seconds=0;
    if(racing.has(p)||walkTo.has(p)) return publish(slot,null);
    if(vehicleOf.has(p)){
      const task=active&&byId.get(active),part=active?kid.progress[active]??0:0;
      const goal=task&&task.steps[part];
      if(goal&&goal.action==='ride'){
        s.ride=task.id;
        const driving=['cart','truck','tractor','bumper'].includes(task.id);
        const line=driving?'Rijd een stukje':task.id==='fire'?'Spuit water!':goal.hint;
        return publish(slot,{icon:goal.icon,title:task.title,line,current:part,total:task.steps.length,button:task.id==='fire'?callKey(source):'',inviting:false,assist:false,bonus:false});
      }
      if(s.ride && ['cart','truck','tractor','bumper','fire'].includes(s.ride)) {
        return publish(slot,{icon:'✅',title:'Rit gelukt!',line:'Spring om af te stappen',current:0,total:0,button:jumpKey(source),inviting:false,assist:false,bonus:false});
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
      let best=Infinity;
      for(const offer of offers){
        const point=localPoint(anchor,offer.step),distance=Math.hypot(point.x-pos.x,point.z-pos.z);
        // Keep the main trail in sight. A child can always approach a blue ticket instead.
        if(offer.bonus&&distance>3.1)continue;
        const score=distance+(offer.bonus&&distance>2.5?4:0);
        if(score<best){best=score;q=offer.q;step=offer.step;bonus=offer.bonus;}
      }
    }
    if(!step||!q)return publish(slot,null);
    if(active && step.action==='ride')step=rideSpot(q.id,step);
    const {action}=step;
    const point=localPoint(anchor,step);
    const key=q.id+'/'+index+'/'+!!active+'/'+chapter;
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
    const ready=s.assist||Math.abs(slider)<.94;
    const button=active&&action==='jump'?jumpKey(source):callKey(source);
    const enter=active&&(action==='play'||action==='catch'||action==='run');
    const showing=near && !enter && !(active&&action==='ride'&&q.id!=='claw');
    const act=active?step.hint:q.title;
    const title=active?(q.kind==='extra'?'Deel '+(1+Math.floor(index/3))+' · ':'')+q.title:
      (q.kind==='finale'?'Finale':q.kind==='extra'?'Achter het podium':zone(step.area).name);
    const line=active&&local&&multi?actionLine[action]+'  '+s.hits+'/3':act;
    const timing=active&&near&&action==='build'?(ready?'go':'wait'):undefined;
    const areaDone=countArea(q.area,done);
    const message:Hint={icon:active?step.icon:q.icon,title,line,
      current:active?index:q.kind==='local'?areaDone:0,total:active?q.steps.length:q.kind==='local'?(bonus?5:3):0,
      button:showing?button:'',inviting:!active,bonus:bonus||q.kind==='extra',assist:s.assist,timing};
    publish(slot,message);
    if(!active&&near&&!s.spoken){s.spoken=true;narrate(q.title+'. Speel mee!');}
    const dir=dist>12?s.heading!(pos):Math.atan2(tx-pos.x,tz-pos.z);
    trail.visible=!near && !sprintInvitation.has(p);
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
    scene.visible=!!active&&(!external||(action==='ride'||action==='toss')&&!near)&&dist<34;
    scene.position.set(tx,point.y,tz);
    icon.current.position.y=1.88+.12*Math.sin(3*t)+demo;
    if(scene.visible)card.paint(step.icon,action==='build'&&local?(ready?mint:'#fc7b77'):color);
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
        else {s.feedback={...message,line:'Help eerst mee met de andere finale'};s.until=t+3;}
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
      const next=useCampaign.getState().chapter;
      const count=useCampaign.getState().players[slot].earned.length;
      const gifts:Record<number,string>={1:'Nieuwe outfit',2:'Eigen garage',3:'Zwembad',4:'Nieuwe outfit',5:'Nieuw speelgoed',6:'Snellere auto',8:'Nieuwe outfit',10:'Nieuw speelgoed',12:'Snellere auto',15:'Nieuwe outfit'};
      const reward=!kid.earned.includes(q.id)?gifts[count]:undefined;
      s.feedback={...message,icon:next!==chapter?'🎉':'🏅',line:next!==chapter?names[next-1]:'Goed gedaan!'+(reward?' · '+reward:''),current:index+1,button:'',timing:undefined};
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
      <sprite ref={icon} scale={[1.46,1.46,1]} layers-mask={mask} renderOrder={10}>
        <spriteMaterial map={card.map} depthTest={false} depthWrite={false}/>
      </sprite>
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
  const chapter=useCampaign(s=>s.chapter),done=useCampaign(s=>s.done);
  const roster=useGame(s=>s.players);
  const offers=useMemo(()=>{
    const main=choicesForPark();
    return activities.filter(q=>available(q.id)&&!done.includes(q.id)).map(q=>({q,step:invitation(q),bonus:!main.includes(q)}));
  },[chapter,done]);
  return <group name="Het Grote Parkfeest">
    {offers.map(({q,bonus})=><Invitation key={q.id} q={q} anchor={anchor} bonus={bonus}/>)}
    {roster.filter(k=>!k.bot&&!k.picking).map(k=><Guide key={k.slot} slot={k.slot} anchor={anchor} offers={offers}/>)}
  </group>;
}
