import { useEffect, useRef, useState } from 'react';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { useCampaign } from '../game/campaign/state';
import { useHints } from '../game/campaign/guide';
import { names } from '../game/campaign/catalog';
import { isPaused, useGame } from '../game/store';
import { gameNow } from '../game/clock';
import { narrate } from '../game/village/places';
import { useViews, layoutRects } from '../game/views';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import './campaign.css';

const reveal = [
  null,
  ['🏡 🌱 🌊', 'Help op drie plekken per gebied'],
  ['🏗️ 🌳', 'Bouwplaats en Springbos zijn open!'],
  ['🦕 ❄️', 'Dinovallei en Sneeuwberg zijn open!'],
  ['🎡 🎠', 'De Kermis is open!'],
  ['🌙 ✨', 'Dromenland is open!'],
  ['🚂 🚀 🐾', 'Zeven avonturen achter het podium!']
];

function NewChapter({chapter}:{chapter:number}) {
  const prev=useRef(chapter);
  const [shown,show]=useState(false);
  useEffect(()=>{
    const earned=chapter>prev.current;
    prev.current=chapter;
    show(earned);
    if(!earned)return;
    narrate(reveal[chapter][1]);
    const end=gameNow()+5000;
    const timer=window.setInterval(()=>{
      if(gameNow()>=end){show(false);clearInterval(timer);}
    },180);
    return ()=>clearInterval(timer);
  },[chapter]);
  return shown ? <div className="feast-open" role="status">
    <span>{reveal[chapter][0]}</span><b>{names[chapter-1]}</b>
    <div>{reveal[chapter][1]}</div>
  </div>:null;
}

export function CampaignHud(){
  const hints=useHints();
  const chapter=useCampaign(s=>s.chapter);
  const roster=useGame(s=>s.players);
  const hidden=useGame(isPaused);
  const {split,groups}=useViews();
  if(hidden)return null;
  const rows=split?groups:[roster.map(p=>p.slot)];
  const rects=layoutRects(rows.length);
  return <><NewChapter chapter={chapter}/>{rows.map((row,i)=>{
    const kids=row.filter(slot=>hints[slot]&&roster.some(p=>p.slot===slot&&!p.picking&&!p.asleep&&!p.bot));
    const r=rects[i];
    if(!kids.length||!r)return null;
    const top=!split && kids.length===1;
    return <div key={i} className="feast-row" data-solo={top} data-small={kids.length>1||split}
      style={{left:r.x*100+'%',width:r.w*100+'%',bottom:top?undefined:(1-r.y-r.h)*100+'%'}}>
      {kids.map(slot=>{
        const h=hints[slot]!;
        return <div key={slot} className="feast-task" data-testid={'parkquest-'+slot} data-extra={h.bonus}
          data-prompt={!!h.button} style={{borderBottomColor:PLAYER_COLORS[slot]}}>
          <span className="feast-emblem">{h.icon}<small><PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={16}/></small></span>
          <div className="feast-copy">
            <div className="feast-title">
              <span>{h.bonus?'💙':h.assist?'✨':'⭐'} {h.inviting&&!split&&kids.length===1?names[chapter-1]+' · ':''}{h.title}</span>
              {!!h.total&&<strong>{h.current}/{h.total}</strong>}
            </div>
            <div className="feast-line">{h.line}</div>
            {!!h.total&&<div className="feast-beads">{Array.from({length:h.total},(_,j)=><i key={j} data-lit={j<h.current}/>)}</div>}
          </div>
          {h.button&&<div className="feast-button" data-timing={h.timing}><b>{h.button}</b>{h.inviting&&<span>Speel mee!</span>}
            {h.timing&&<span>{h.timing==='go'?'Nu!':'Even…'}</span>}</div>}
        </div>;
      })}
    </div>;
  })}</>;
}
