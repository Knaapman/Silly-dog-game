import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { useHints, type Hint } from '../game/campaign/guide';
import { isPaused, useGame } from '../game/store';
import { useViews, layoutRects, type Rect } from '../game/views';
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

// IndividualCues projects the live anchors and places both kinds of controls
// in one pass so they cannot cover each other on a shared camera.
function Pane({rect,kids,hints}:{rect:Rect;kids:number[];hints:(Hint|null)[]}){
  const tasks=kids.filter(slot=>!hints[slot]!.inviting);
  return <div className="feast-pane" style={{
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
    {!!tasks.length&&<div className="feast-row" data-progress-for={tasks.join(' ')}>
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
