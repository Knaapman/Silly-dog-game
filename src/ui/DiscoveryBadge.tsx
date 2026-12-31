import {labels, layout} from './padLabels';
import {padIdOf} from '../game/input';
import {location} from '../game/worldspace';
import { useHints } from '../game/campaign/guide';
import { canCatchPail } from '../game/lands/partners';
import { useEffect, useRef, useState } from 'react';
import { Vector3 } from 'three';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../game/config';
import { playTap } from '../game/audio';
import { gameNow } from '../game/clock';
import { getInput, type SourceId } from '../game/input';
import { DREAM, useJourney, VILLAGE } from '../game/islands/journey';
import { isPaused, useGame } from '../game/store';
import { friends, keepsakes, useBook, type Find } from '../game/village/book';
import { districtFor, homeOf, narrate } from '../game/village/places';
import { nearestSpot, stageX, stageZ } from '../game/village/home-spots';
import { canReplay, replayCharge } from '../game/sky/replay';
import { byDoor, returnCharge } from '../game/village/return';
import { reservedCall } from '../game/village/talent-actions';
import { lands } from '../game/lands/themes';
import { canBoard, players, debugInfo, type PlayerRuntime } from '../game/runtime';
import { callFriend, regroupTarget } from '../game/player/rescue';
import { useStudio } from '../game/play/studio';
import { useViews, views } from '../game/views';
import { inPlaySession, racing, sprintInvitation } from '../game/play/busy';
import { clearCueRects, placeCues, type CueTarget } from './cue-placement';
import { PlayerShapeIcon } from './PlayerShapeIcon';
import { FindArt } from './FindArt';
import { ACTION_UI } from './actions';
import { CloseIcon, HomeIcon } from './Icons';
import { SpeciesIcon } from './SpeciesIcon';
import './atlas.css';
import './individual-cues.css';

function BookIcon() {
  return (
    <svg viewBox="0 0 42 38" width="1.4em" height="1.35em" aria-hidden>
      <g transform="rotate(-9 20 20)">
        <rect x="4" y="5" width="33" height="32" rx="5" fill="#75375d" />
        <rect x="6" y="5" width="31" height="30" rx="5" fill="#fff6d2" />
        <rect x="4" y="2" width="33" height="30" rx="4" fill="#ff6653" />
        <path d="M10 3V31" stroke="#cf4155" strokeWidth="3" />
        <path fill="#fff7cf" d="M23 26C1 11 22 6 23 14C29 5 41 13 23 26" />
      </g>
    </svg>
  );
}

function Photo({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 22 22" width="1em" height="1em" aria-hidden>
      <rect
        x="1.5"
        y="1.5"
        width="19"
        height="19"
        rx="3.5"
        fill={filled ? '#fff' : '#ece7dc'}
        stroke={filled ? '#177f81' : '#bcb3a6'}
        strokeWidth="2"
      />
      {filled && (
        <>
          <rect x="4" y="4" width="14" height="12" rx="2" fill="#73d9fa" />
          <circle cx="14" cy="8" r="2.3" fill="#fff060" />
          <path d="M4 13L9 8L13 13L15 11L18 14V16H4Z" fill="#248860" />
        </>
      )}
    </svg>
  );
}

function ActionButton({ source }: { source: SourceId }) {
  if (source === 'kb1' || source === 'kb2' || source === 'touch')
    return <span className="noise-key">{source === 'kb1' ? 'R' : source === 'kb2' ? '/' : ACTION_UI.noise.icon}</span>;
  return (
    <svg viewBox="0 0 42 42" width="2em" height="2em" aria-label="Bovenste knop">
      <circle cx="21" cy="21" r="20" fill="#264562" />
      <circle cx="21" cy="11" r="8" fill="#ffce31" stroke="#fff" strokeWidth="2" />
      <text x="21" y="15" fontWeight="bold" fill="#102c45" textAnchor="middle" fontSize="12">{labels(padIdOf(source))[3]}</text>
      <circle cx="10" cy="22" r="5" fill="#54b2ff" />
      <circle cx="32" cy="22" r="5" fill="#ff6678" />
      <circle cx="21" cy="32" r="5" fill="#50d680" />
    </svg>
  );
}

const hints = {
  foxes: 'Roep om de vosjes te laten dansen!',
  bus: 'Toeter voor de bus!',
  catchPail: 'Roep om de emmer!',
  home: 'Houd vast om naar huis te gaan',
  replay: 'Houd de roepknop vast om dit level opnieuw te spelen',
  moon: 'Roep om te dromen!',
  furniture: 'Roep voor een ander meubel!',
  ride: 'Toeter voor opa!',
  onward: 'Rijd naar de trampoline!',
  call: 'Houd vast voor je truc'
};
type Cue = keyof typeof hints | Find;
const label = (id: Cue) => id in hints ? hints[id as keyof typeof hints] : keepsakes[id as Find][1];

function CuePicture({ id }: { id: Cue }) {
  switch (id) {
    case 'foxes':
      return (
        <svg viewBox="0 0 42 38" width="1.7em" height="1.7em" aria-hidden>
          <path d="M5 22L3 3L15 10Q21 8 27 10L39 3L37 22Q29 36 21 35Q13 36 5 22Z" fill="#ff8627" stroke="#382849" strokeWidth="3" />
          <path d="M6 22Q17 21 21 28Q25 21 36 22Q21 45 6 22Z" fill="#fff3cd" />
          <g fill="#382849"><circle cx="14" cy="18" r="2"/><circle cx="28" cy="18" r="2"/><ellipse cx="21" cy="28" rx="3" ry="2.5"/></g>
        </svg>
      );
    case 'replay':
      return (
        <span className="flex items-center gap-1">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#146075" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M3 4v6h6M3.5 9a9 9 0 1 1 1 8" />
          </svg>
          <span className="flex flex-col items-center whitespace-nowrap">
            Opnieuw
            <span className="text-[0.86em] text-[#146075]">Houd vast</span>
          </span>
        </span>
      );
    case 'home':
      return <HomeIcon size={22} />;
    case 'bus':
      return (
        <svg viewBox="0 0 32 32" width="1.7em" height="1.7em" aria-hidden>
          <rect x="4" y="3" width="24" height="24" rx="6" fill="#ffbd2a" stroke="#363760" strokeWidth="2" />
          <rect x="7" y="7" width="18" height="11" rx="3" fill="#66e3ee" stroke="#363760" strokeWidth="2" />
          <path d="M9 26v2m14-2v2" stroke="#363760" strokeWidth="5" strokeLinecap="round" />
          <circle cx="10" cy="22" r="2" fill="#fff" />
          <circle cx="22" cy="22" r="2" fill="#fff" />
        </svg>
      );
    case 'moon':
      return <FindArt id="dream" />;
    case 'furniture':
      return <FindArt id="decor" />;
    case 'catchPail':
      return <FindArt id="castle" />;
    case 'ride':
      return <FindArt id="wake" />;
    case 'onward':
      return <FindArt id="bounce" />;
    case 'call':
      return <FindArt id="magic" />;
    default:
      return <FindArt id={id} />;
  }
}

// Match the real interaction radii. Occupied vehicles own the action even if
// they pass a different attraction. Never use another child's control legend.
function nearby(p: PlayerRuntime, stage: number | null): Cue | null {
  const {x,z}=location(useJourney.getState().island,p.position); const {y}=p.position;
  if (stage === VILLAGE) {
    const engine = debugInfo.fireTruck as { riders: PlayerRuntime[] } | undefined;
    if (engine?.riders.includes(p)) return 'water';
    const cart = debugInfo.cart as { riders: PlayerRuntime[]; grandpaAboard: boolean; x: number; z: number } | undefined;
    if (cart?.riders[0] === p) {
      if (cart.grandpaAboard) return 'onward';
      if (Math.hypot(cart.x + 10, cart.z + 4.4) < 6.65) return 'ride';
      return null;
    }
    if (cart?.riders[1] === p) return 'delivery';
  }
  if (!canBoard(p)) return null;
  if (canReplay(p)) return 'replay';
  if (byDoor(p)) return 'home';
  if (stage === -9 && Math.hypot(x - 28, z - 24) < 9) return 'foxes';
  if (stage === DREAM && y <= 4 && Math.hypot(x + 10, z) < 4.4) return 'dream';
  if (stage === lands.beach.id && canCatchPail.has(p)) return 'catchPail';
  if (stage === lands.winter.id && Math.hypot(x + 8, z + 4) < 2.9) return 'winter';
  if (stage === lands.carnival.id && Math.abs(x) < 5.9 && z >= -9 && z <= -2.27 && y < 3) return 'carnival';
  if (stage !== VILLAGE) return null;
  if ((x - 3.18) ** 2 + (y - 0.65) ** 2 + (z + 14.25) ** 2 <= 10) return 'bus';
  if (Math.hypot(x, z - 18) < 1.86) return 'moon';
  if (Math.hypot(x + 13, z - 0.7) < 2.4) return 'portrait';
  if (Math.hypot(x + 21, z - 19) < 3.2 && y < 3) return 'disco';
  if (Math.hypot(x - 12, z - 1) < 2.55) return 'egg';
  if (Math.hypot(x - 15.25, z - 4.7) < 2.75) return 'bear';
  if (y > 2.82 && Math.abs(x - stageX) < 2.78 && Math.abs(z - stageZ) < 2) return 'treehouse';
  if (y <= 2.53) {
    const spot = nearestSpot(p);
    if (spot >= 0) return spot === 3 ? 'treehouse' : spot === 2 ? 'adopt' : 'furniture';
  }
  if (y <= 3 && Math.hypot(x + 16, z + 10) < 2.78) return 'cuddle';
  return null;
}

function CueIcon({ slot, source, id }: { slot: number; source: SourceId; id: Cue }) {
  return (
    <>
      <span className="cue-owner">
        <PlayerShapeIcon shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={20} />
      </span>
      <CuePicture id={id} />
      {id === 'onward' ? (
        <span className="cue-direction">➜</span>
      ) : (
        <span className="cue-ring">
          <ActionButton source={source} />
        </span>
      )}
    </>
  );
}

const sharedRect = { x: 0, y: 0, w: 1, h: 1 };

// The same noise button operates many attractions. A held-button tip is
// useful only if no mission, ride, sprint or nearby activity owns that input.
function localCue(p:PlayerRuntime, source:SourceId, mission:boolean) {
  const stage=location(useJourney.getState().island,p.position).id;
  let id=nearby(p,stage);
  let fill=id==='replay'?replayCharge(p.slot):id==='home'?returnCharge(p.slot):0;
  if (!id && !mission && getInput(source).held.noise && canBoard(p) && p.noiseAt>0 &&
      p.power!=='chili' && !(stage===VILLAGE && reservedCall(p))) {
    const age=gameNow()-p.noiseAt;
    if (age>=0 && age<720) {
      id='call';
      fill=Math.min(1,age/320);
    }
  }
  return {id,fill};
}

/** One placement pass per camera for both in-world mission buttons and
 * personal cues. React only needs another render when an icon changes. */
export function IndividualCues() {
  const roster = useGame((s) => s.players);
  const { editing, watching } = useStudio();
  const kids = roster.filter((k) => !k.bot && !k.asleep && !k.picking && !editing.includes(k.slot) && !watching.includes(k.slot));
  const box = useRef<HTMLDivElement>(null);
  const [icons, setIcons] = useState<(Cue | null)[]>([]);
  const paused = useGame(isPaused);
  const split = useViews(s => s.split);
  const anchor = useJourney(s => s.island);
  useEffect(() => {
    if (paused) return;
    let raf=0;
    const projected=new Vector3();
    const slots=roster.map(p=>p.slot);
    let prev:(Cue|null)[]=[];
    function layout() {
      raf=requestAnimationFrame(layout);
      clearCueRects();
      const root=box.current, hud=root?.parentElement;
      if (!root || !hud) return;
      const W=root.clientWidth,H=root.clientHeight;
      const hints=useHints.getState(), mapSlot=useGame.getState().mapSlot;
      const next:(Cue|null)[]=[];
      const buttons=hud.querySelectorAll<HTMLElement>('[data-mission-key], [data-player-cue]');
      const missions:HTMLElement[]=[], personal:HTMLElement[]=[];
      for (const button of buttons) {
        const {missionKey,playerCue}=button.dataset;
        if (missionKey!==undefined) missions[Number(missionKey)]=button;
        else personal[Number(playerCue)]=button;
      }
      const progress:number[]=[];
      for (const row of hud.querySelectorAll<HTMLElement>('[data-progress-for]')) {
        for (const slot of row.dataset.progressFor!.split(' ')) progress[Number(slot)]=row.offsetHeight;
      }
      const shown=new Set<HTMLElement>();
      const panes=views.split?views.list:[{members:slots,cam:views.shared,rect:sharedRect}];
      for (const {members,cam,rect} of panes) {
        if (!cam) continue;
        const width=Math.round(rect.w*W),height=Math.round(rect.h*H);
        const requests:CueTarget[]=[];
        const nodes:{el:HTMLElement; x:number; y:number; left:number; top:number}[]=[];
        let progressHeight=0;
        for (const slot of members) {
          progressHeight=Math.max(progressHeight,progress[slot]??0);
          const p=players.get(slot), kid=roster.find(k=>k.slot===slot);
          if (!p || !kid || !personal[slot] || slot===mapSlot || isPaused()) continue;
          const hint=hints[slot];
          const mission=hint?.button&&hint.point;
          const el=mission?missions[slot]:personal[slot];
          if (!el) continue;
          let kind:CueTarget['kind'];
          if (mission) {
            kind=hint.timing==='go'?'now':hint.inviting?'ticket':'mission';
            projected.set(mission.x,mission.y,mission.z).project(cam);
            if (Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))>1)
              projected.copy(p.position).setY(p.position.y+1.25*p.size).project(cam);
          } else {
            if (racing.has(p) || sprintInvitation.has(p) || inPlaySession.has(p)) continue;
            const {id,fill}=localCue(p,kid.source,!!hint);
            next[slot]=id;
            if (!id || el.dataset.action!==id) continue;
            kind=id==='call'?'extra':'local';
            projected.copy(p.position);
            if (id==='water') projected.x+=2.45*((debugInfo.fireTruck as {riders:PlayerRuntime[]}).riders[0]===p?-1:1);
            projected.y+=1.24*p.size;
            projected.project(cam);
            if (id==='onward') el.style.setProperty('--cue-turn',Math.atan2(1-p.position.z,12-p.position.x)+'rad');
            el.style.setProperty('--cue-charge',Math.round(fill*360)+'deg');
          }
          if (Math.abs(projected.z)>1) continue;
          // Personal badges have a shape outside the upper left corner. Both
          // bubble types also have a speech tail below their measured body.
          const left=mission?5:19,top=mission?5:10;
          const w=el.offsetWidth+left+5,h=el.offsetHeight+top+13;
          requests.push({slot,kind,x:(1+projected.x)*width/2-(left-5)/2,y:(1-projected.y)*height/2,w,h});
          nodes[slot]={el,left,top,x:mission?0:rect.x*W,y:mission?0:rect.y*H};
        }
        for (const pos of placeCues(members,width,height,progressHeight,requests)) {
          const {el,left,top,x,y}=nodes[pos.slot];
          const dx=Math.round(x+pos.x+left*pos.scale),dy=Math.round(y+pos.y+top*pos.scale);
          el.style.transformOrigin='top left';
          el.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+pos.scale+')';
          shown.add(el);
        }
      }
      for (const el of buttons) el.style.visibility=shown.has(el)?'visible':'hidden';
      if ([0,1,2,3].some(i=>prev[i]!==next[i])) {
        prev=next;
        setIcons(next);
      }
    }
    layout();
    return ()=>{cancelAnimationFrame(raf);clearCueRects();};
  }, [roster, paused, editing, watching]);
  if (paused) return null;
  return (
    <div ref={box} className="personal-cues">
      {kids.map((k) => {
        const id = icons[k.slot];
        return (
          <div
            key={k.slot}
            data-player-cue={k.slot}
            data-action={id ?? undefined}
            aria-label={id ? label(id) : undefined}
            className="personal-cue"
            style={{ borderColor: k.color }}
          >
            {id && <CueIcon slot={k.slot} source={k.source} id={id} />}
          </div>
        );
      })}
      {split && (anchor === null || anchor >= 0) && !editing.length && !watching.length && (
        <div className="cue-rejoins">{kids.map(k => <Rejoin key={k.slot} slot={k.slot} source={k.source} />)}</div>
      )}
    </div>
  );
}

export function Rejoin({ slot, source }: { slot: number; source: SourceId }) {
  const [target, setTarget] = useState(() => regroupTarget(slot));
  useEffect(() => {
    const timer = window.setInterval(() => setTarget(regroupTarget(slot)), 140);
    return () => window.clearInterval(timer);
  }, [slot]);
  const pad = source.startsWith('pad');
  const key = pad ? (layout(padIdOf(source)) === 'switch' ? 'ZL' : 'LT') : source === 'kb1' ? 'H' : source === 'kb2' ? 'N' : '';
  const title = pad ? 'Houd ' + key + ' ingedrukt om naar een vriendje te gaan' : key ? 'Naar een vriendje (' + key + ')' : 'Naar een vriendje';
  return (
    <button
      data-testid={'rejoin-' + slot}
      title={title}
      aria-label={title}
      disabled={target == null}
      onClick={() => callFriend(slot)}
      style={{ borderColor: PLAYER_COLORS[slot] }}
    >
      <PlayerShapeIcon color={PLAYER_COLORS[slot]} shape={PLAYER_SHAPES[slot]} size={23} />
      <span>{key}{pad && <span className="hold-label"> vasthouden</span>}</span>
      <span>›</span>
      {target != null ? <PlayerShapeIcon color={PLAYER_COLORS[target]} shape={PLAYER_SHAPES[target]} size={21} /> : <span>…</span>}
    </button>
  );
}

function useMoment(members?: number[]) {
  const last = useBook((s) => s.last);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!last) return;
    const timer = window.setInterval(() => {
      if (gameNow() - last.at < 3200) return;
      tick((t) => t + 1);
      window.clearInterval(timer);
    }, 140);
    return () => window.clearInterval(timer);
  }, [last]);
  const recent = last && gameNow() - last.at < 3200 ? last : null;
  useEffect(() => {
    if (!recent?.shared || (members && !members.includes(recent.slots[0]))) return;
    const token = window.setTimeout(() => narrate(keepsakes[recent.id][0]), 420);
    return () => window.clearTimeout(token);
  }, [recent, members]);
  return recent;
}

function Owners({ slots }: { slots: number[] }) {
  return (
    <span className="cue-owners">
      {slots.map((slot) => (
        <PlayerShapeIcon key={slot} shape={PLAYER_SHAPES[slot]} color={PLAYER_COLORS[slot]} size={23} />
      ))}
    </span>
  );
}

function openBook(source?: SourceId) {
  if (useGame.getState().mapSlot != null) return;
  useBook.setState({ page: 'photos' });
  useGame.getState().setMapOpen(true, source);
  playTap();
}

export function BookButton() {
  const count = useBook(s => s.found.length);
  return (
    <button className="read-book" onClick={() => openBook()} data-testid="book"
      title="Foto’s en tips (B)" aria-label={'Foto’s en tips, ' + count + ' ontdekt'}>
      <BookIcon />
      <Photo filled />
      {count}
    </button>
  );
}

export function DiscoveryBadge({ members, area }: { members?: number[]; area?: number | null }) {
  const { target, owner } = useBook();
  const kids = useGame(s => s.players).filter(p => !p.bot && !p.asleep && (!members || members.includes(p.slot)));
  const last = useMoment(members);
  const alert = last && (!members || last.slots.some(slot => members.includes(slot))) ? last : null;
  // A group trip has no owner. Keep its discovery in the district it belongs to
  // if the children subsequently wander in different directions.
  const mine = !members || (owner !== null ? members.includes(owner) :
    target && area != null && districtFor(homeOf(target)) === area);
  const story = alert ? keepsakes[alert.id][0] : mine && target ? keepsakes[target][1] : '';
  if (kids.some(p => p.picking) || (members && !story)) return null;
  const pet = alert?.shared && friends[alert.id];
  const owners = alert ? alert.slots.filter(slot => !members || members.includes(slot)) : owner == null ? [] : [owner];
  return (
    <div className="discovery-widget" data-compact={!!members}>
      {!members && <BookButton />}
      {story && (
        <button
          key={alert?.at ?? story}
          className={'discovery-toast' + (alert ? ' new-find' : '')}
          title={story}
          onClick={
            alert
              ? () => openBook(members ? kids.find(p => owners.includes(p.slot))?.source : undefined)
              : () => {
                  useBook.setState({ target: null, owner: null });
                  playTap();
                }
          }
        >
          {kids.length > 1 && !!owners.length && <Owners slots={owners} />}
          {pet ? <SpeciesIcon species={pet} /> : alert ? <FindArt id={alert.id} /> : target && <FindArt id={target} />}
          <span className="cue-story">{story}</span>
          {target && !alert && <CloseIcon size={19} />}
        </button>
      )}
    </div>
  );
}

export function Excursion() {
  const target = useBook((s) => s.target);
  const alert = useMoment();
  const id = alert?.id ?? target;
  if (!id) return null;
  return (
    <button className="trip-card" onClick={() => useBook.setState({ target: null, owner: null, last: null })}>
      {alert && <Owners slots={alert.slots} />}
      <FindArt id={id} />
      {keepsakes[id][alert ? 0 : 1]}
      <CloseIcon size={16} />
    </button>
  );
}
