import { useLayoutEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { useHints, type Hint } from '../game/campaign/guide';
import { isPaused, useGame } from '../game/store';
import { players } from '../game/runtime';
import { useViews, layoutRects, viewFor, views, type Rect } from '../game/views';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import './campaign.css';

function Emblem({slot,hint}:{slot:number;hint:Hint}){
  return <span className="feast-emblem" data-extra={hint.bonus}>{hint.icon}
    <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={18}/>
  </span>;
}

// Show the physical position as well as the actual letter, including Switch's right-hand A.
function Face({index}:{index:number}){
  return <svg viewBox="0 0 42 42" className="feast-face"
    aria-label={['Onderste knop','Rechterknop','Linkerknop','Bovenste knop'][index]}>
    {[[21,32],[32,21],[10,21],[21,10]].map(([x,y],i)=>
      <circle key={i} cx={x} cy={y} r={i===index?8:5} fill={i===index?'#ffcd36':'#95b0ce'}
        stroke={i===index?'white':'none'} strokeWidth={2}/>)}
  </svg>;
}

// Each pane owns its projection and collision list. Anchors are live, even when
// nothing about the text changes (camera motion, a moving fire truck, etc.).
function Pane({rect,kids,hints}:{rect:Rect;kids:number[];hints:(Hint|null)[]}){
  const pane=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const root=pane.current!;
    const buttons=Array.from(root.querySelectorAll<HTMLElement>('[data-mission-key]'));
    if(!buttons.length)return;
    const progress=root.querySelector<HTMLElement>('.feast-row');
    const v=new Vector3();
    let frame=0;
    function place(){
      const width=root.clientWidth,height=root.clientHeight;
      const top=height<320?48:68,bottom=height-(height<320?42:58)-(progress?.offsetHeight??0)-14;
      const placed:Rect[]=[];
      for(const button of buttons){
        const slot=Number(button.dataset.missionKey);
        const cam=views.split?viewFor(slot)?.cam:views.shared;
        const point=useHints.getState()[slot]?.point;
        if(!cam||!point){button.style.visibility='hidden';continue;}
        v.set(point.x,point.y,point.z).project(cam);
        if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>1){
          const p=players.get(slot);
          if(p)v.copy(p.position).setY(p.position.y+1.25*p.size).project(cam);
        }
        if(!Number.isFinite(v.x+v.y)||Math.abs(v.z)>1){button.style.visibility='hidden';continue;}
        const w=button.offsetWidth,h=button.offsetHeight;
        const x=Math.max(6,Math.min(width-w-6,(1+v.x)*width/2-w/2));
        const y=Math.max(top,Math.min(bottom-h,(1-v.y)*height/2-h));
        // Stand together at one ticket without covering another child's key.
        const rows=[y,...placed.flatMap(p=>[p.y-h-12,p.y+p.h+12])].sort((a,b)=>Math.abs(a-y)-Math.abs(b-y));
        const cols=[x,...placed.flatMap(p=>[p.x-w-8,p.x+p.w+8])].sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));
        let left=x,up=y;
        for(const col of cols){
          if(col<6||col+w>width-6)continue;
          const row=rows.find(a=>a>=top&&a+h<=bottom&&placed.every(p=>
            col+w+8<=p.x||p.x+p.w+8<=col||a+h+12<=p.y||p.y+p.h+12<=a));
          if(row!==undefined){left=col;up=row;break;}
        }
        placed.push({x:left,y:up,w,h});
        button.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(up)+'px,0)';
        button.style.visibility='visible';
      }
      frame=requestAnimationFrame(place);
    }
    place();
    return ()=>cancelAnimationFrame(frame);
  },[kids]);
  const tasks=kids.filter(slot=>!hints[slot]!.inviting);
  return <div ref={pane} className="feast-pane" style={{
    left:rect.x*100+'%',top:rect.y*100+'%',width:rect.w*100+'%',height:rect.h*100+'%'
  }}>
    {kids.map(slot=>{
      const h=hints[slot]!;
      return h.button&&h.point?<div key={slot} className="feast-action" data-testid={'quest-action-'+slot}
        data-mission-key={slot} data-timing={h.timing} style={{borderColor:PLAYER_COLORS[slot]}}>
        <Emblem slot={slot} hint={h}/>
        <strong>{h.face!==undefined&&<Face index={h.face}/>}<b>{h.button}</b></strong>
        <span className="feast-verb">{h.verb}</span>
      </div>:null;
    })}
    {!!tasks.length&&<div className="feast-row">
      {tasks.map(slot=>{
        const h=hints[slot]!;
        return <div key={slot} className="feast-task" data-testid={'parkquest-'+slot} title={h.title}
          style={{borderBottomColor:PLAYER_COLORS[slot]}}>
          {h.button?<PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={18}/>:<Emblem slot={slot} hint={h}/>}
          <span className="feast-line">{h.assist?'✨ ':''}{h.line}</span>
          {!!h.total&&<strong>{h.current}/{h.total}</strong>}
        </div>;
      })}
    </div>}
  </div>;
}

export function CampaignHud(){
  const hints=useHints(), roster=useGame(s=>s.players), mapSlot=useGame(s=>s.mapSlot);
  const hidden=useGame(isPaused);
  const {split,groups}=useViews();
  if(hidden)return null;
  const rows=split?groups:[roster.map(p=>p.slot)];
  const rects=layoutRects(rows.length,rows);
  return <>{rows.map((row,i)=>{
    const kids=row.filter(slot=>slot!==mapSlot&&hints[slot]&&roster.some(p=>p.slot===slot&&!p.picking&&!p.asleep&&!p.bot));
    return kids.length&&rects[i]?<Pane key={i} rect={rects[i]} kids={kids} hints={hints}/>:null;
  })}</>;
}
