import { useEffect, useMemo, useRef } from 'react';
import { Group, MathUtils, Mesh } from 'three';
import { playCrack, playGhost, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit } from '../fx';
import { crab } from '../lands/beach-art';
import { spottedDino, stripedChick } from '../lands/lost-animal-art';
import { melody, robotParts } from '../lands/sprint-play';
import { makeToys } from '../lands/sprint-toys';
import { playing, take } from '../play/Interactions';
import { canBoard, players } from '../runtime';
import { zone } from '../worldspace';
import { buttonX, choice, controls, festivalCue, stage } from './cues';
import { Banner, showButton } from './Prompts';
import { colors, garland, gold, podium, starburst } from './stage-art';

export const beachStage = {x: zone(-7).x-16, z: zone(-7).z-26};
export const newShow = () => ({slot:0, lights:-100, song:-100, fireworks:-100, note:-1, burst:-1});
type Show = ReturnType<typeof newShow>;

function Performers({beach,show,x,z}: {beach:boolean; show:Show; x:number; z:number}) {
  const cast = useMemo(() => ({
    singers: makeToys('choir'), parts: makeToys('robot'),
    animals: beach ? [crab()] : [spottedDino(),stripedChick(),crab()]
  }), [beach]);
  const robot = useRef<Group>(null), ghosts = useRef<Group>(null), crowd = useRef<Group>(null);
  useEffect(() => () => {
    for (const g of [...Object.values(cast.singers), ...Object.values(cast.parts), ...cast.animals]) g?.dispose();
  },[cast]);
  useGameFrame((_,dt) => {
    if (!dt || !robot.current || !ghosts.current || !crowd.current) return;
    const t = gameClock.time, now = t-show.song;
    const child = useCampaign.getState().players[show.slot];
    const singing = now >= 0 && now < 4.56;
    const beat = Math.floor(now/.57);
    if (singing && beat !== show.note) {
      show.note = beat;
      const pitch = melody[choice(child.song,beat)][beat];
      playGhost(pitch,[x,1.3,z]);
      if(beach) playXylo(pitch,[x,1.5,z],.45);
      emit('star',[x+(beat<4?-4+beat:beat-3),2.5,z],{color:colors[beat%3],count:5,up:2});
    }
    const dance = Math.sin(now*5.5) * (singing ? 1 : .16);
    const who = choice(child.song,beat%8);
    ghosts.current.children.forEach((g,i) => {
      (g as Mesh).geometry = choice(child.song,i) ? cast.singers.extra : cast.singers.target;
      const jump = singing && beat===i ? Math.sin(Math.PI*(now/.57-beat)) : 0;
      g.position.set(i<4 ? i-4.05 : i-2.95, .22+.08*Math.sin(t*4+i)+jump*.84, .72);
      g.scale.setScalar(.58+.21*jump);
      g.rotation.z = .12*Math.sin(t*3+i);
    });
    robot.current.position.set(.13*dance,.16+Math.abs(dance)*.24,.32);
    robot.current.children.forEach((part,i) => {
      const [x0,y,width,height] = robotParts[i];
      const pink = choice(child.robot,i);
      const art = cast.parts;
      (part as Mesh).geometry = i===7 ? (pink?art.extra:art.target) : (pink?art.pink!:art.blue!);
      const arm = i===4 || i===5;
      const swing = arm ? .32 + Math.sign(x0)*dance*.31 : 0;
      part.position.set(x0,y+swing,0);
      part.rotation.z = arm ? -Math.sign(x0)*swing : i===7 ? dance*.21 : 0;
      part.scale.set(width,height,Math.min(.75,width));
    });
    const arrival = MathUtils.smoothstep(t-show.lights,0,3.8);
    crowd.current.children.forEach((guest,i) => {
      const side = i%2 ? 1 : -1;
      const pulse = singing && i%2===who ? .58:.14;
      const row = i>>1;
      guest.position.set(side*(2.03+row*1.52+(1-arrival)*5),
        Math.abs(Math.sin(t*5+i))*pulse+.09, 6.43+row*.36+(1-arrival)*3);
      guest.rotation.y = Math.PI-side*.55+.21*Math.sin(t*3+i);
      guest.rotation.z = .1*Math.sin(t*5+i);
      guest.scale.setScalar(.76+.06*row);
    });
  });
  return <>
    <group ref={ghosts}>{robotParts.map((_,i)=><mesh key={i} geometry={cast.singers.target}><meshLambertMaterial vertexColors /></mesh>)}</group>
    <group ref={robot}>{robotParts.map((_,i)=><mesh key={i} geometry={cast.parts.target}><meshLambertMaterial vertexColors /></mesh>)}</group>
    <group ref={crowd}>{Array.from({length:6},(_,i)=><mesh key={i} geometry={cast.animals[i%cast.animals.length]}><meshLambertMaterial vertexColors /></mesh>)}</group>
  </>;
}

// Coordinates in the renderer use absolute park space. Physics, sounds,
// effects and player positions are relative to the current world anchor.
export function Stage({show,anchor,chapter,beach=false}: {show:Show;anchor:number;chapter:number;beach?:boolean}) {
  const point = beach ? beachStage : stage;
  const x = point.x-zone(anchor).x, z = point.z-zone(anchor).z;
  const floor = useMemo(() => podium(beach?6:chapter), [beach,chapter]);
  const glow = useMemo(garland, []), fireworks = useMemo(starburst, []);
  const lights = useRef<Mesh>(null), rockets = useRef<Group>(null), deck = useRef<Group>(null);
  const lit = useCampaign(s=>s.players.some(p=>(p.progress.feast??0)>=3));
  useEffect(() => () => floor.dispose(),[floor]);
  useEffect(() => () => { glow.dispose(); fireworks.dispose(); },[glow,fireworks]);
  useGameFrame((_,dt) => {
    if (!dt || !lights.current || !rockets.current || !deck.current) return;
    const t = gameClock.time;
    if (beach) deck.current.position.y=.12+.08*Math.cos(t*2);
    const on = t-show.lights<24 || t-show.song<9 || t-show.fireworks<9;
    lights.current.visible = chapter===6 || lit || on;
    lights.current.scale.y=on ? 1+.038*Math.cos(t*5) : 1;
    const elapsed = t-show.fireworks;
    rockets.current.children.forEach((g,i)=>{
      const age = elapsed-.69*i;
      g.visible = age>=0 && age<1.53;
      if (!g.visible) return;
      const side = i%2 ? -1:1;
      const dx = i===6 ? 0 : side * (3.4+1.89*Math.sin(i));
      const height = 5.57+1.2*(i%3);
      const lift = Math.min(1,age/.37);
      g.position.set(dx,lift*height,-1.7);
      g.rotation.z = side*.34*age;
      const rise = MathUtils.smoothstep(age,.36,.83);
      g.scale.setScalar(.075+(i===6?2.45:1.55)*rise*(1-MathUtils.smoothstep(age,.98,1.53)));
      if(age>.37 && show.burst<i) {
        show.burst=i;
        const at:[number,number,number]=[x+dx,height,z-1.7];
        playCrack(at);
        burstConfetti(at,37,5);
        emit('star',at,{color:colors[i%3],count:22,up:3,speed:5,size:.26});
      }
    });
    if(chapter<6) return;
    for(const p of players.values()) {
      if (!playing(p) || !canBoard(p) || p.position.y>2.65) continue;
      const quest = useCampaign.getState().players[p.slot]?.active;
      if(quest===(beach?'concert':'feast')) continue;
      for(let i=0;i<controls.length;i++) {
        const ax=x+buttonX(i);
        if(Math.hypot(ax-p.position.x,z+4-p.position.z)>1.85) continue;
        showButton(p,ax,2.4,z+4);
        if(take(p,'noise')) {
          if(beach) {
            show.slot=p.slot;
            show[(['lights','song','fireworks'] as const)[i]]=t;
            if(i===1) show.note=-1;
            if(i===2) show.burst=-1;
          } else festivalCue(p.slot,controls[i]);
          playTwinkle(p.position,.9+i*.15);
        }
      }
    }
  });
  return <group name={beach?'Wereldconcert':'Het Grote Parkfeest'} ref={deck} position={[point.x,0,point.z]}>
    <mesh geometry={floor}><meshLambertMaterial vertexColors /></mesh>
    <mesh geometry={glow} ref={lights} visible={false}><meshBasicMaterial vertexColors /></mesh>
    <group ref={rockets}>{Array.from({length:7},(_,i)=><mesh key={i} visible={false} geometry={fireworks}><meshBasicMaterial vertexColors /></mesh>)}</group>
    {chapter>=2 && <Banner title={beach?'Wereldconcert':'Het Parkfeest'} color={gold} y={4.91} width={4.8}/>}
    {chapter>=5 && <Performers show={show} beach={beach} x={x} z={z} />}
  </group>;
}
