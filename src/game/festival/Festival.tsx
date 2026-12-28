import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { playTwinkle } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { players } from '../runtime';
import { zone } from '../worldspace';
import { listenToFestival, stage } from './cues';
import { Prompts } from './Prompts';
import { Projects } from './Projects';
import { Railway } from './Railway';
import { beachStage, newShow, Stage } from './Stage';
import { rewards, Reward } from './Rewards';

function Nearby({anchor,x,z,children}:{anchor:number;x:number;z:number;children:ReactNode}) {
  const [present,setPresent] = useState(false);
  const visible = useRef(false);
  const origin = zone(anchor);
  useGameFrame(() => {
    let near = false;
    for (const p of players.values()) {
      if (!p.bot && Math.hypot(p.position.x+origin.x-x,p.position.z+origin.z-z) < (visible.current?60:48)) {
        near = true;
        break;
      }
    }
    if (near===visible.current) return;
    visible.current = near;
    setPresent(near);
  });
  return present ? children : null;
}

export function Festival({anchor}:{anchor:number}) {
  const chapter = useCampaign(s=>s.chapter);
  const done = useCampaign(s=>s.done);
  const rail = useCampaign(s=>s.rail);
  const shows = useMemo(() => ({park:newShow(),beach:newShow()}),[]);
  const origin = zone(anchor);
  useEffect(() => listenToFestival((slot,kind) => {
    const p = players.get(slot);
    const beach = kind==='concert' || (kind==='music' && p &&
      Math.hypot(p.position.x+origin.x-beachStage.x,p.position.z+origin.z-beachStage.z)<12);
    const show = beach ? shows.beach : shows.park;
    const now = gameClock.time;
    if(kind==='lights' || beach) {
      show.lights = now;
      if (p) playTwinkle(p.position);
    }
    if(kind==='music' || beach) {
      show.slot=slot;
      show.song=now;
      show.note=-1;
    }
    if(kind==='fireworks' || beach) {
      show.fireworks=now;
      show.burst=-1;
    }
  }),[shows,origin]);
  return <group position={[-origin.x,0,-origin.z]}>
    <Nearby anchor={anchor} {...stage}>
      <Stage show={shows.park} anchor={anchor} chapter={chapter}/>
    </Nearby>
    {done.includes('concert') && <Nearby anchor={anchor} {...beachStage}>
      <Stage show={shows.beach} anchor={anchor} chapter={chapter} beach/>
    </Nearby>}
    {rewards.map(r=>(r.id==='rescued'?chapter>=4:done.includes(r.id)) &&
      <Nearby key={r.id} anchor={anchor} x={r.x} z={r.z}>
        <Reward reward={r} anchor={anchor}/>
      </Nearby>)}
    {rail>0 && <Railway anchor={anchor} rail={rail}/>}
    <Projects anchor={anchor} done={done} chapter={chapter}/>
    <Prompts/>
  </group>;
}
