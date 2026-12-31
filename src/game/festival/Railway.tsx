import { useEffect, useMemo, useRef } from 'react';
import { CylinderGeometry, Group, MathUtils, Vector3, type MeshLambertMaterial, type Sprite } from 'three';
import { useForestSight } from '../lands/forest-sight';
import { LabelSprite } from '../nameplates';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { makeSignal } from './rail-signal';
import { supports } from './rail-piers';
import { railService, direction, chooseExit, type Direction } from './rail-controls';
import { playBell, playChuff, playToot } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, poof, ring } from '../fx';
import { controls, playing, take } from '../play/Interactions';
import { boarded, canBoard, debugInfo, players, readyToHopOff, rider, vehicleMotion, vehicleOf, type PlayerRuntime } from '../runtime';
import { Model } from '../village/market-models';
import { zone } from '../worldspace';
import { Banner, showButton } from './Prompts';
import { interval, railPoint, stations, terminus } from './rail';

const ink = '#34315e', cream = '#fff6db', gold = '#ffcb44', cherry = '#fb406d';
const sides = [-1, 1];
function railway(edge: number) {
  const m = new Model(), to = terminus(edge);
  const length = interval(edge,to);
  const count = Math.ceil((length-5) / 2.15);
  // Join offset rails at the same tangent on either side of every sleeper.
  function profile(i:number) {
    const f = (2.5+(length-5)*i/count)/length;
    const center = railPoint(edge,to,f);
    const tangent = railPoint(edge,to,f+.002).sub(railPoint(edge,to,f-.002));
    const yaw = Math.atan2(tangent.x,tangent.z);
    const ends = sides.map(d=>center.clone().add(new Vector3(d*Math.cos(yaw),0,-d*Math.sin(yaw))));
    return {center,ends,yaw};
  }
  let a = profile(0);
  for (let i=1;i<=count;i++) {
    const b = profile(i);
    // Quiet blue-green rails and narrow cross ties leave the ground visible.
    for (let j=0;j<2;j++) m.rod('#509994',a.ends[j].toArray(),b.ends[j].toArray(),.085);
    m.rod('#538188',a.center.toArray(),b.center.toArray(),.13);
    m.box('#82b4a8',[a.center.x,a.center.y-.08,a.center.z],[2.25,.13,.23],0,[0,a.yaw,0]);
    a=b;
  }
  for(const f of supports(edge)){
    const p = railPoint(edge,to,f);
    const ahead=railPoint(edge,to,f+.002);
    const yaw=Math.atan2(ahead.x-p.x,ahead.z-p.z);
    m.rod('#80aba5',[p.x,0,p.z],p.toArray(),.155);
    m.oval('#609781',[p.x,.02,p.z],[.43,.2,.43]);
    m.box(cream,[p.x,p.y-.27,p.z],[2.12,.28,.34],0,[0,yaw,0]);
  }
  return m.finish();
}

function platform(color: string) {
  const m = new Model();
  // Low turntable, clear on every side. The old overhead arch ran straight
  // through the locomotive when entering a platform from the north.
  m.add('#456476',new CylinderGeometry(3,3,.1,36),[0,.01,0],[0,0,0]);
  m.add(color,new CylinderGeometry(2.87,2.87,.05,36),[0,.08,0],[0,0,0]);
  m.add('#427481',new CylinderGeometry(2.34,2.34,.04,36),[0,.12,0],[0,0,0]);
  for(let i=0;i<24;i++) {
    const a=2*Math.PI*i/24;
    m.box(i%2?cream:gold,[Math.sin(a)*2.65,.12,Math.cos(a)*2.65],[.38,.025,.13],0,[0,a,0]);
  }
  // Train silhouette, visible even when the train is at another stop.
  m.box(cream,[0,.16,.12],[2.1,.035,.68]);
  m.box(cream,[-.6,.16,-.44],[.91,.035,.72]);
  m.box('#427481',[-.6,.19,-.45],[.42,.03,.35]);
  m.box(cream,[.71,.16,-.46],[.27,.04,.48]);
  m.box(cream,[.71,.16,-.7],[.51,.04,.18]);
  for (const d of sides) m.oval(gold,[d*.63,.17,.67],[.29,.032,.29]);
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

function Segment({edge,sight}: {edge:number; sight:MeshLambertMaterial['onBeforeCompile']}) {
  const geo = useMemo(() => railway(edge), [edge]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo}><meshLambertMaterial vertexColors onBeforeCompile={sight} /></mesh>;
}
function Station({index}: {index:number}) {
  const {hue,x,z,name} = stations[index];
  const geo = useMemo(() => platform(hue), [hue]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <group position={[x,0,z]}>
    <mesh geometry={geo}><meshLambertMaterial vertexColors /></mesh>
    <Banner title={name} color={hue} y={3.25} width={3.45} />
  </group>;
}

function newTrain() {
  return {
    from: 0, to: 1,
    lastDirection: null as Direction|null, atSwitch: -1, selected: -1, wait: 0, fraction: 0, speed: 0, rest: 0, smoke: 0, toot: 0,
    riders: [] as PlayerRuntime[], seat: new Vector3(), motion: new Vector3(),
    position: railPoint(0,1,0), next: new Vector3()
  };
}

// Keep the train independent of the streamed neighbourhoods. In particular,
// never remount it when a sibling adds a new segment while it's moving.
export function Railway({rail, anchor}: {rail:number; anchor:number}) {
  const origin = zone(anchor);
  const train = useMemo(newTrain, []);
  const service = useMemo(() => railService(rail), [rail]);
  const sight = useForestSight();
  const signal = useMemo(makeSignal, []);
  const board = useRef<Sprite>(null);
  const loco = useMemo(locomotive, []);
  const car = useRef<Group>(null);
  useEffect(() => {
    debugInfo.parkTrain = train;
    vehicleMotion.set(train, train.motion);
    return () => {
      for (const p of train.riders) if (vehicleOf.get(p) === train) p.hold(null);
      vehicleMotion.delete(train);
      delete debugInfo.parkTrain;
      signal.map.dispose();
      loco.dispose();
    };
  }, [train,loco,signal]);

  useGameFrame((_,dt) => {
    if (!dt || !car.current) return;
    const t = gameClock.time, now = train.position;
    for(let i=train.riders.length-1; i>=0; i--) {
      const p = train.riders[i];
      const held = vehicleOf.get(p) === train;
      const aboard = held && (playing(p) || useGame.getState().mapSlot===p.slot) && rider(p.slot) === p;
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
        if (Math.hypot(p.position.x-x,p.position.z-z) > 3.1) continue;
        showButton(p,x,2.78,z+1.65);
        if (!take(p,'noise')) break;
        if (!occupied) {
          train.from = i;
          train.to = service.automatic(i);
          train.lastDirection = null;
          train.atSwitch = train.selected = -1;
          train.fraction = train.speed = 0;
          train.wait = service.exits[i].length>2 ? 5 : service.exits[i].length>1 ? 3.2 : 2;
          train.rest = t+train.wait;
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
    if (board.current) board.current.visible=false;
    if (driver) {
      const stick = controls(driver);
      const throttle = Math.hypot(stick.x,stick.z);
      const stopped = t < train.rest;
      const approaching = !stopped && service.exits[train.to].length>2 &&
        (1-train.fraction)*interval(train.from,train.to)<23;
      const junction = stopped ? train.from : approaching ? train.to : -1;
      const dir = direction(stick.x,stick.z);
      if (junction>=0 && service.exits[junction].length>1) {
        const choices = service.exits[junction];
        const opening = train.atSwitch!==junction;
        if (opening) train.selected = stopped ? train.to : service.automatic(junction,train.from);
        const turn = chooseExit(choices,train.lastDirection,dir,opening);
        if (turn!==undefined && turn!==train.selected) {
          train.selected = turn;
          if(stopped) train.rest=Math.max(train.rest,t+.85);
        }
        if (stopped) train.to = train.selected;
        train.atSwitch = junction;
        if (board.current) {
          board.current.visible=true;
          board.current.layers.set(hintLayer(driver.slot));
          signal.paint(driver.slot,choices,train.selected,stopped ? (train.rest-t)/train.wait : 1);
        }
      } else train.atSwitch=-1;
      if (dir || throttle<.32) train.lastDirection=dir;
      if (!stopped) {
        const distance = interval(train.from,train.to);
        const wanted = Math.min(7+Math.min(1,throttle)*10, 3+(1-train.fraction)*distance*1.3);
        train.speed = MathUtils.damp(train.speed,wanted,4,dt);
        train.fraction += dt * train.speed / distance;
        if (train.fraction>=1) {
          const previous=train.from;
          train.from=train.to;
          train.to=train.atSwitch===train.from ? train.selected : service.automatic(train.from,previous);
          train.fraction = train.speed = 0;
          train.wait=service.exits[train.from].length>2 ? 5 : 3.2;
          train.rest=t+train.wait;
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
    railPoint(train.from,train.to,train.fraction+.15/interval(train.from,train.to),train.next);
    const tangent = train.next.sub(now).normalize();
    const target = Math.atan2(tangent.x,tangent.z);
    const rotation = car.current.rotation;
    const delta = MathUtils.euclideanModulo(target-rotation.y+Math.PI,2*Math.PI)-Math.PI;
    const yaw = rotation.y + (t<train.rest ? MathUtils.clamp(delta,-4*dt,4*dt) : delta);
    car.current.position.copy(now);
    rotation.set(-Math.asin(MathUtils.clamp(tangent.y,-1,1)),yaw,0,'YXZ');
    train.motion.copy(tangent).multiplyScalar(train.speed);
    train.riders.forEach((p,i)=>{
      const x = i%2 ? .54 : -.54, z = i < 2 ? .35 : -1.02;
      train.seat.set(x,1.02,z).applyQuaternion(car.current!.quaternion).add(now);
      train.seat.x-=origin.x;
      train.seat.z-=origin.z;
      train.seat.y+=p.size*.5;
      p.hold(train.seat,false,yaw,train);
      if (train.rest>t) showButton(p,train.seat.x+x*1.14,train.seat.y+(i<2?1.18:2.1),train.seat.z,true);
    });
  });
  return <group name="Parktrein">
    {stations.slice(0,rail).map((s,i)=><Segment key={s.id} edge={i} sight={sight} />)}
    {stations.slice(0,rail+1).map((s,i)=><Station key={s.id} index={i} />)}
    <group ref={car} position={[stations[0].x,.13,stations[0].z]}>
      <mesh geometry={loco}><meshLambertMaterial vertexColors /></mesh>
      <LabelSprite ref={board} name="Treinrichting" position-y={4.55} visible={false} renderOrder={95} scale={[5.6,2.1,1]}>
        <spriteMaterial map={signal.map} transparent depthWrite={false} depthTest={false} toneMapped={false}/>
      </LabelSprite>
    </group>
  </group>;
}
