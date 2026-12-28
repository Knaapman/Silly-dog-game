import { useEffect, useMemo, useRef } from 'react';
import { Group, MathUtils, Vector3 } from 'three';
import { playBell, playChuff, playToot } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, poof, ring } from '../fx';
import { controls, playing, take } from '../play/Interactions';
import { boarded, canBoard, debugInfo, players, readyToHopOff, rider, vehicleMotion, vehicleOf, type PlayerRuntime } from '../runtime';
import { Model } from '../village/market-models';
import { zone } from '../worldspace';
import { Banner, showButton } from './Prompts';
import { interval, railPoint, route, stations, terminus } from './rail';

const ink = '#34315e', cream = '#fff6db', gold = '#ffcb44', cherry = '#fb406d';
const sides = [-1, 1];
function railway(edge: number) {
  const m = new Model(), to = terminus(edge);
  const count = Math.ceil(interval(edge,to) / 2.8);
  const from = railPoint(edge, to, 0), end = railPoint(edge, to, 1);
  const yaw = Math.atan2(end.x - from.x, end.z - from.z);
  for (let i=0; i<count; i++) {
    const b = railPoint(edge, to, (i+1)/count);
    const mid = from.clone().lerp(b, .5);
    const tilt = -Math.atan2(b.y-from.y, Math.hypot(b.x-from.x, b.z-from.z));
    const dx = Math.sin(yaw) * Math.sin(tilt), dz = Math.cos(yaw) * Math.sin(tilt);
    // Lay two coloured rails on a ribbed ribbon, batching a whole segment.
    for (const side of sides) {
      const a = from.clone(), c = b.clone();
      a.x += side * .7 * Math.cos(yaw);
      a.z -= side * .7 * Math.sin(yaw);
      c.x += side * .7 * Math.cos(yaw);
      c.z -= side * .7 * Math.sin(yaw);
      m.rod(side === 1 ? '#64efe5' : gold, a.toArray(), c.toArray(), .115);
    }
    m.rod(ink, from.toArray(), b.toArray(), .21);
    m.box('#6361a8', [mid.x-dx*.09, mid.y-.1, mid.z-dz*.09], [1.78,.16,.44], 0, [0,yaw,0]);
    if (i%5 === 2 && mid.y > .7) {
      m.rod('#5478bc', [mid.x,0,mid.z], mid.toArray(), .18);
      m.oval('#5bccb0', [mid.x,0,mid.z], [.61,.33,.61]);
      m.box(cream, [mid.x,mid.y-.3,mid.z], [1.56,.3,.38], 0, [0,yaw,0]);
    }
    from.copy(b);
  }
  return m.finish();
}

function platform(color: string) {
  const m = new Model();
  m.box(ink,[0,.02,0],[4.9,.13,4.2],.06);
  m.box(color,[0,.09,0],[4.64,.1,3.98],.05);
  for (const x of sides) {
    m.rod(cream,[x*2.16,0,-1.8],[x*2.16,3.65,-1.8],.105);
    m.oval(gold,[x*2.16,3.72,-1.8],[.23,.29,.23]);
  }
  m.box(color,[0,3.65,-1.8],[4.5,.29,.55],.125);
  for(let i=0;i<8;i++) m.box(gold,[-1.9+i*.54,.15,1.9],[.35,.04,.14]);
  // White train emblem at the front edge.
  m.box(cream,[0,.17,1.15],[1.44,.05,.43],.04);
  m.box(cream,[-.48,.17,.81],[.5,.05,.33]);
  for (const d of sides) m.oval(ink,[d*.43,.21,1.4],[.16,.045,.16]);
  return m.finish();
}

function locomotive() {
  const m = new Model();
  m.box(ink,[0,.48,0],[2.64,.35,4.75],.14);
  m.box(cherry,[0,.76,0],[2.48,.41,4.61],.15);
  m.box('#54d1bf',[0,.97,-.43],[2.19,.1,3.49]);
  for (const side of sides) {
    for (const z of [-1.4,0,1.46]) {
      m.oval(ink,[side*1.17,.43,z],[.19,.42,.42]);
      m.oval(gold,[side*1.32,.43,z],[.09,.24,.24]);
    }
    m.box(gold,[side*1.2,1.24,-.35],[.14,.42,3.88],.06);
  }
  m.rod('#ee4246',[0,1.42,1.02],[0,1.42,2.4],.69);
  m.rod(cream,[0,1.42,2.39],[0,1.42,2.53],.6);
  m.rod(ink,[0,1.68,1.8],[0,2.67,1.8],.24);
  m.rod(gold,[0,2.58,1.8],[0,2.79,1.8],.35);
  for(const d of sides) {
    m.oval(ink,[d*.24,1.5,2.53],[.08,.14,.08]);
    m.oval(cherry,[d*.37,1.31,2.53],[.095,.055,.034]);
  }
  m.oval(cherry,[0,1.32,2.57],[.11,.095,.1]);
  return m.finish();
}

function Segment({edge}: {edge:number}) {
  const geo = useMemo(() => railway(edge), [edge]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo}><meshLambertMaterial vertexColors /></mesh>;
}
function Station({index}: {index:number}) {
  const {hue,x,z,name} = stations[index];
  const geo = useMemo(() => platform(hue), [hue]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <group position={[x,0,z]}>
    <mesh geometry={geo}><meshLambertMaterial vertexColors /></mesh>
    <group position={[0,0,-1.47]}><Banner title={name} color={hue} y={4.51} /></group>
  </group>;
}

function newTrain() {
  return {
    from: 0, to: 1, fraction: 0, speed: 0, rest: 0, smoke: 0, toot: 0,
    riders: [] as PlayerRuntime[], seat: new Vector3(), motion: new Vector3(),
    position: railPoint(0,1,0), next: new Vector3()
  };
}

// Keep the train independent of the streamed neighbourhoods. In particular,
// never remount it when a sibling adds a new segment while it's moving.
export function Railway({rail, anchor}: {rail:number; anchor:number}) {
  const origin = zone(anchor);
  const train = useMemo(newTrain, []);
  const order = useMemo(() => route(rail), [rail]);
  const loco = useMemo(locomotive, []);
  const car = useRef<Group>(null);
  useEffect(() => {
    debugInfo.parkTrain = train;
    vehicleMotion.set(train, train.motion);
    return () => {
      for (const p of train.riders) if (vehicleOf.get(p) === train) p.hold(null);
      vehicleMotion.delete(train);
      delete debugInfo.parkTrain;
      loco.dispose();
    };
  }, [train,loco]);

  useGameFrame((_,dt) => {
    if (!dt || !car.current) return;
    const t = gameClock.time, now = train.position;
    for(let i=train.riders.length-1; i>=0; i--) {
      const p = train.riders[i];
      const held = vehicleOf.get(p) === train;
      const aboard = held && playing(p) && rider(p.slot) === p;
      if (aboard && !(readyToHopOff(p) && controls(p).pressed.jump)) continue;
      if (held) p.hold(null);
      train.riders.splice(i,1);
      if (aboard) {
        const side = i%2 ? 1 : -1;
        const a = car.current.rotation.y;
        train.seat.copy(p.position);
        train.seat.x += side*2.5*Math.cos(a);
        train.seat.z -= side*2.5*Math.sin(a);
        train.seat.y = 0;
        p.launchTo(train.seat, p.position.y + 1.6);
      }
    }
    // A stranded empty train can be summoned from any open platform.
    for(const p of players.values()) {
      if (!playing(p) || p.position.y > 2.2 || !canBoard(p) || rider(p.slot) !== p) continue;
      const occupied = train.riders.length > 0;
      if (occupied && train.fraction !== 0) continue;
      for(let i=0;i<stations.length && i<=rail;i++) {
        if (occupied && train.from !== i) continue;
        const x = stations[i].x - origin.x, z = stations[i].z - origin.z;
        if (Math.hypot(p.position.x-x,p.position.z-z-1.6) > 2.15) continue;
        showButton(p,x,2.78,z+1.65);
        if (!take(p,'noise')) break;
        if (!occupied) {
          train.from = i;
          train.to = order[(order.indexOf(i)+1)%order.length];
          train.fraction = train.speed = 0;
          train.rest = t+2;
          poof([x,1.2,z], cream, 23);
        }
        boarded(p);
        train.riders.push(p);
        playBell(p.position);
        ring(p.position, {radius: 2.8,color:gold});
        break;
      }
    }
    const driver = train.riders[0];
    if (driver) {
      const stick = controls(driver);
      const throttle = Math.hypot(stick.x,stick.z);
      if (t >= train.rest) {
        const distance = interval(train.from,train.to);
        const wanted = Math.min(7+Math.min(1,throttle)*10, 3+(1-train.fraction)*distance*1.3);
        train.speed = MathUtils.damp(train.speed,wanted,4,dt);
        train.fraction += dt * train.speed / distance;
        if (train.fraction>=1) {
          const index = order.findIndex((n,i) => n === train.to && order[(i+order.length-1)%order.length] === train.from);
          const previous = train.from;
          train.from = train.to;
          train.to = order[(index+1)%order.length];
          // A new edge can complete a loop mid-ride, while travelling in
          // reverse. Finish the journey to the original terminus first.
          if (index < 0 && previous > train.from && train.from > 0) train.to = train.from-1;
          train.fraction = train.speed = 0;
          train.rest = t+3.2;
          playBell(driver.position);
        }
      }
      if (train.speed>1 && t>=train.smoke) {
        train.smoke = t + .32;
        emit('puff',[now.x-origin.x,now.y+2.9,now.z-origin.z],{count:3,up:2.4,speed:.75,color:cream});
        playChuff(driver.position);
      }
      if (t>train.toot && train.riders.some(p=>take(p,'noise'))) {
        train.toot=t+.6;
        playToot(driver.position);
        emit('star',driver.position,{count:10,color:gold});
      }
    } else train.speed = 0;
    railPoint(train.from,train.to,train.fraction,now);
    railPoint(train.from,train.to,train.fraction+.01,train.next);
    const yaw = Math.atan2(train.next.x-now.x, train.next.z-now.z);
    car.current.position.copy(now);
    car.current.rotation.y = yaw;
    train.motion.set(Math.sin(yaw)*train.speed,0,Math.cos(yaw)*train.speed);
    train.riders.forEach((p,i)=>{
      const x = i%2 ? .54 : -.54, z = i < 2 ? .35 : -1.02;
      train.seat.set(now.x-origin.x+x*Math.cos(yaw)+z*Math.sin(yaw),now.y+1.02+p.size*.5,
        now.z-origin.z-x*Math.sin(yaw)+z*Math.cos(yaw));
      p.hold(train.seat,false,yaw,train);
      if (train.rest>t) showButton(p,train.seat.x+x*1.14,train.seat.y+(i<2?1.18:2.1),train.seat.z,true);
    });
  });
  return <group name="Parktrein">
    {stations.slice(0,rail).map((s,i)=><Segment key={s.id} edge={i} />)}
    {stations.slice(0,rail+1).map((s,i)=><Station key={s.id} index={i} />)}
    <group ref={car} position={[stations[0].x,.13,stations[0].z]}>
      <mesh geometry={loco}><meshLambertMaterial vertexColors /></mesh>
    </group>
  </group>;
}
