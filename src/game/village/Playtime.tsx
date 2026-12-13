import {localPoint} from '../worldspace';
import { lastBounce } from './friends-events';
import {parade} from './places';
import {assistance,practice} from '../assist';
import {Sculpt} from '../player/sculpt';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  playAnimalNoise,
  playBigFart,
  playBoing,
  playClack,
  playHonk,
  playRumble,
  playSlideWhistle,
  playSplash,
  playSqueak,
  playWhaleSong,
  playXylo
} from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { lambert } from '../materials';
import { RADIUS } from '../player/constants';
import { canBoard, players, props, rider, shakeCamera, type PlayerRuntime, type PropEntry } from '../runtime';
import { useGame } from '../store';
import { Prop } from '../world/Prop';
import { discover, useBook } from './book';
import { inPond } from './talent-ground';
import { bounceModel, buttonBase, buttonCap, mallard, reedsAndPads, slideModel, slidePoint } from './playtime-models';

const yellow = '#ffcb2e',
  foam = '#faffff',
  pool = ['#7ae6ff', '#51c6ff', foam];

function playing(p: PlayerRuntime) {
  return !p.bot && !p.asleep && useGame.getState().players.some((info) => info.slot === p.slot && !info.picking);
}

function Trampoline() {
  const mesh = useRef<T.Mesh>(null);
  const model = useMemo(bounceModel, []);
  const flying=useRef(new Set<PlayerRuntime>());
  const hoop=useRef<T.Group>(null);
  const gold=useMemo(()=>{
    const s=new Sculpt();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      s.star([Math.cos(a)*1.48,0,Math.sin(a)*1.48],i%2?.135:.235);
    }
    return s.finish();
  },[]);
  const playersAt = useRef(new WeakMap<PlayerRuntime, number>());
  const toysAt = useRef(new WeakMap<PropEntry, number>());
  const last = useRef(-10);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const time = gameClock.time;
    if(hoop.current) {
      hoop.current.visible=time-last.current<2.8||useBook.getState().target==='circus';
      hoop.current.rotation.y=time*1.25;
      hoop.current.position.y=4.05+.14*Math.sin(3*time);
    }
    for(const kid of flying.current){
      if(players.get(kid.slot)!==kid||!playing(kid)){flying.current.delete(kid);continue;}
      const {x,y,z}=kid.position;
      if(Math.abs(y-4.05)<.66&&Math.hypot(x-9,z-1)<1.42+assistance(kid.slot)){
        discover('circus',kid.slot);
        practice(kid.slot,'success');
        emit('star',kid.position,{count:32,color:[foam,yellow,'#fc579a'],speed:6,up:6});
        playXylo(7,kid.position);
        flying.current.delete(kid);
      }else if(y<1.6&&kid.velocity.y<0){
        flying.current.delete(kid);
        if(useBook.getState().target==='circus')practice(kid.slot,'retry');
        emit('puff',kid.position,{count:8,speed:2.4,color:['#ffc6eb',foam],up:3});
      }
    }
    // Friends can arrive at different times. Their combined weight boosts the next take-off.
    players.forEach((p) => {
      if (!playing(p) || !canBoard(p) || (playersAt.current.get(p) ?? 0) > time) return;
      const { x, y, z } = p.position;
      if (Math.hypot(x - 12, z - 1) > 2.38 || y > RADIUS * p.size + 0.49 || p.velocity.y > 2) return;
      const tandem = Array.from(players.values()).some(
        (friend) =>
          friend !== p && playing(friend) && canBoard(friend) && Math.hypot(friend.position.x - 12, friend.position.z - 1) < 2.78
      );
      playersAt.current.set(p, time + 0.65);
      flying.current.add(p);
      p.hop(tandem ? 21 : 15.5);
      playBoing(p.position, tandem ? 1.32 : 1);
      emit(tandem ? 'heart' : 'star', [x, 0.54, z], {
        color: tandem ? '#fa477f' : [yellow, foam],
        count: tandem ? 18 : 8,
        speed: 3.3,
        up: 5
      });
      ring([12, 0.33, 1], { color: foam, radius: 2.55, duration: 0.36 });
      last.current = time;
      lastBounce.set(p, time);
      discover('bounce', p.slot);
    });
    props.forEach((prop) => {
      if (!prop.enabled || prop.heldBy != null || (toysAt.current.get(prop) ?? 0) > time) return;
      const body = prop.getBody();
      if (!body?.isDynamic()) return;
      const { x, y, z } = localPoint(body.translation());
      if (Math.abs(x - 12) > 2.4 || Math.hypot(x - 12, z - 1) > 2.38 || y > prop.radius + 0.42) return;
      const vel = body.linvel();
      if (vel.y > 3) return;
      body.setLinvel({ x: vel.x * 0.4 + (x - 12) * 0.85, y: 12, z: vel.z * 0.4 + (z - 1) * 0.85 }, true);
      toysAt.current.set(prop, time + 0.6);
      if (time - last.current > 0.15) playBoing([x, y, z], 1.6);
      last.current = time;
    });
    const age = time - last.current;
    if (mesh.current) mesh.current.scale.y = 1 - 0.65 * Math.cos(age * 26) * Math.exp(-age * 6);
  });
  return (
    <>
      <mesh ref={mesh} position={[12, 0, 1]} geometry={model} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={hoop} position={[9,4.05,1]} visible={false}>
        <mesh rotation-x={Math.PI/2}><torusGeometry args={[1.46,.092,8,36]}/><meshBasicMaterial color="#ff922d"/></mesh>
        <mesh geometry={gold}><meshBasicMaterial vertexColors/></mesh>
      </group>
      <Prop kind="beachball" position={[15, 1, 3.8]} />
      <Prop kind="ball" color="#fb5649" position={[10.2, 0.46, -1.65]} />
    </>
  );
}

type SlideRide = { elapsed: number; start: T.Vector3; at: T.Vector3 };
function Slide() {
  const model = useMemo(slideModel, []);
  const step = useMemo(() => new RoundedBoxGeometry(0.59, 0.26, 1.79, 1, 0.1), []);
  const rides = useRef(new Map<PlayerRuntime, SlideRide>());
  useEffect(() => {
    const active = rides.current;
    return () => {
      active.forEach((_, p) => p.hold(null));
      active.clear();
    };
  }, []);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const active = rides.current;
    active.forEach((_, p) => {
      if (rider(p.slot) !== p || !playing(p)) {
        p.hold(null);
        active.delete(p);
      }
    });
    players.forEach((p) => {
      let ride = active.get(p);
      if (!ride) {
        const { x, y, z } = p.position;
        if (!playing(p) || !canBoard(p) || rider(p.slot) !== p || x < 20.46 || x > 24.44 || Math.abs(z - 1) > 1.24 || y > 3.74) return;
        ride = { elapsed: 0, start: new T.Vector3(x, y, z), at: new T.Vector3() };
        active.set(p, ride);
      }
      const prev = ride.elapsed;
      const t = (ride.elapsed += dt);
      const foot = RADIUS * p.size;
      if (t < 0.78) {
        const f = t / 0.78;
        ride.at.set(21, 2.84 + foot, 1).lerp(ride.start, 1 - f);
        ride.at.y += 0.21 * Math.abs(Math.sin(f * Math.PI * 5));
        if (Math.floor(t / 0.156) > Math.floor(prev / 0.156)) playXylo(Math.floor(t / 0.156), ride.at, 0.38);
      } else if (t < 1.53) {
        if (prev < 0.78) playSlideWhistle('down', ride.at);
        const f = (t - 0.78) / 0.75;
        ride.at.set(...slidePoint(f * f));
        ride.at.y += foot + 0.17;
        if (Math.floor(t * 12) > Math.floor(prev * 12)) emit('star', ride.at, { count: 1, color: [yellow, foam], size: 0.12 });
      } else {
        p.hold(null);
        p.launchTo(new T.Vector3(12, 0.18, 1), 2.4);
        active.delete(p);
        return;
      }
      p.hold(ride.at, false, -Math.PI / 2);
    });
  });
  return (
    <>
      <mesh castShadow receiveShadow geometry={model}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {['#ffba3c', '#00aeac', '#f6434b', '#ffba3c', '#00aeac', '#f6434b'].map((color, i) => (
        <mesh key={i} position={[21 + i * 0.425, 2.64 - i * 0.451, 1]} geometry={step} material={lambert(color)} castShadow />
      ))}
      <RigidBody colliders={false} type="fixed">
        <CuboidCollider position={[18.1, 1.48, 1]} rotation={[0, 0, 0.378]} args={[3.04, 0.11, 0.93]} />
        <CuboidCollider position={[22.16, 1.38, 1]} rotation={[0, 0, -0.8]} args={[1.61, 0.12, 0.95]} />
      </RigidBody>
    </>
  );
}

type Family = { echo?: number; quack?: number; arrived?:boolean;wetUntil: number; nextRipple: number; lastShake: number; followUntil: number; inWater: boolean; movingUntil: number };
function Pond({ duck }: { duck: T.BufferGeometry }) {
  const pond = useMemo(reedsAndPads, []);
  const family = useRef(new WeakMap<PlayerRuntime, Family>());
  const ducks = useRef<T.Group>(null);
  const adopted = useMemo(() => Array.from({ length: 4 }, () => ({ p: null as PlayerRuntime | null })), []);
  const target = useMemo(() => new T.Vector3(), []);
  useGameFrame((_, dt) => {
    if (!dt || !ducks.current) return;
    const time = gameClock.time;
    const keepers: PlayerRuntime[] = [];
    players.forEach((p) => {
      if (!playing(p)) return;
      const { x, y, z } = p.position;
      let state = family.current.get(p);
      const wet = inPond(x, z) && y < 1.4 && canBoard(p);
      if (!state) {
        if (!wet) return;
        state = { wetUntil: -1, nextRipple: 0, lastShake: -1, followUntil: -1, inWater: false, movingUntil: -1 };
        family.current.set(p, state);
      }
      if (wet) {
        if (!state.inWater) {
          state.arrived=false;
          playAnimalNoise('duck', p.position);
          emit('heart', [x, y + 1, z], { color: '#ff6e79', count: 5 });
          discover('ducks', p.slot);
        }
        state.followUntil=time+26;
        parade.set(p,state.followUntil);
        state.wetUntil = time + 8;
        if (state.nextRipple < time) {
          ring([x, 0.17, z], { color: '#c6fbff', radius: 1.04, duration: 0.75 });
          state.nextRipple = time + (Math.hypot(p.velocity.x, p.velocity.z) > 1 ? 0.28 : 0.91);
        }
      }
      state.inWater = wet;
      if (state.followUntil > time) {
        keepers.push(p);
        // Echo each action in a wave down the line. One quack per family keeps
        // four ducklings and four children from talking over one another.
        if (p.jumpedAt > 0 && gameNow() - p.jumpedAt < 100) state.echo = p.jumpedAt / 1000;
        if (p.noiseAt > 0 && gameNow() - p.noiseAt < 100) state.quack = p.noiseAt / 1000 + 0.34;
        if (state.quack && time >= state.quack) {
          playAnimalNoise('duck', p.position);
          state.quack = undefined;
          state.lastShake = time;
        }
        if(Math.hypot(x,z-18)<2.9 && y<2.8 && !state.arrived){
          state.arrived=true;
          discover('herd',p.slot);
          state.lastShake=time;
          playAnimalNoise('duck',p.position);
          emit('heart',p.position,{count:18,up:5,speed:3,color:['#fe7099','#ffe16f']});
        }
        if (Math.hypot(p.velocity.x, p.velocity.z) > 0.65) state.movingUntil = time + 0.35;
      }
      if (time > state.wetUntil || !canBoard(p)) return;
      if (p.noiseAt > 0 && gameNow() - p.noiseAt < 130 && time - state.lastShake > 0.45) {
        state.lastShake = time;
        playSplash(p.position);
        emit('drop', [x, y + 0.77, z], { color: pool, count: 47, up: 6, speed: 8, spread: 1.3, size: 0.18 });
        ring([x, 0.22, z], { color: foam, radius: 3.5 });
        discover('splash', p.slot);
      }
      if (!wet && Math.floor(time * 6) !== Math.floor((time - dt) * 6))
        emit('drop', p.position, { count: 1, color: pool, speed: 0.55, up: 0.9, size: 0.083 });
    });
    // Share ducklings between the kids who have been in the water recently.
    ducks.current.children.forEach((d, i) => {
      const owner = keepers.length ? keepers[i % keepers.length] : null;
      if (owner !== adopted[i].p) {
        adopted[i].p = owner;
        if (owner) emit('heart', [d.position.x, 1.26, d.position.z], { color: '#ff6881', count: 4 });
      }
      // When the leader stops the little train opens out into a fan.
      const trail = owner && family.current.get(owner)!.movingUntil > time;
      const side = i < 2 ? -1 : 1;
      if (owner && trail) {
        const previous = ducks.current!.children[i - keepers.length];
        target.copy(previous?.position ?? owner.position);
        const heading = previous?.rotation.y ?? owner.facing;
        const gap = previous ? 1.21 : 1.51;
        target.x -= gap * Math.sin(heading);
        target.z -= gap * Math.cos(heading);
      } else if (owner) {
        target.set(
          owner.position.x + side * (i === 0 || i === 3 ? 2.67 : 1.48),
          0,
          owner.position.z + (i === 0 || i === 3 ? -0.38 : 0.51) + 0.21 * Math.sin(time * 1.9 + i)
        );
      } else target.set(-12 + Math.sin(time * 0.49 + i * 1.53) * 2.65, 0, 16 + Math.cos(time * 0.49 + i * 1.53) * 1.8);
      const dx = target.x - d.position.x,
        dz = target.z - d.position.z,
        distance = Math.hypot(dx, dz);
      const walk = Math.min(distance, dt * (owner ? (trail ? 11 : 5.2) : 2.4));
      if (walk > 0.0001) {
        d.position.x += (dx / distance) * walk;
        d.position.z += (dz / distance) * walk;
      }
      const turn = (owner && distance < 0.52 ? (trail ? owner.facing : -side * 0.39) : Math.atan2(dx, dz)) - d.rotation.y;
      d.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-11 * dt));
      const swimming = inPond(d.position.x, d.position.z);
      const familyState = owner && family.current.get(owner)!;
      const called = familyState ? time - Math.max(familyState.lastShake, (familyState.echo ?? -5) + 0.145) - i * 0.10 : 10;
      const pop = called > 0 && called < 0.75 ? Math.sin((called / 0.75) * Math.PI) * 1.27 : 0;
      d.position.y = pop + (swimming ? 0.084 + Math.sin(time * 5 + i) * 0.04 : Math.abs(Math.sin(time * 11 + i)) * 0.11);
      const lean = owner?.flopped ? side * 1.33 : 0;
      d.rotation.z = T.MathUtils.damp(d.rotation.z, lean + 0.095 * Math.sin((swimming ? 5 : 12) * time + i), 14, dt);
    });
  });
  return (
    <>
      <mesh position={[-12, 0, 16]} geometry={pond} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={ducks}>
        {adopted.map((_, i) => (
          <mesh
            key={i}
            geometry={duck}
            castShadow
            scale={0.77}
            position={[-12 + Math.sin(i * 1.53) * 2.65, 0.085, 16 + Math.cos(i * 1.53) * 1.8]}
          >
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function ForbiddenButton({ duck }: { duck: T.BufferGeometry }) {
  const base = useMemo(buttonBase, []),
    cap = useMemo(buttonCap, []),
    queen = useMemo(() => mallard(true), []);
  const lights = useRef<T.Group>(null),
    orbit = useRef<T.Group>(null),
    switchTop = useRef<T.Mesh>(null),
    visitor = useRef<T.Mesh>(null);
  const state = useRef({ stage: 0, since: -20, occupied: new Set<PlayerRuntime>(), nextPress: 0, glitter: 0 });
  useGameFrame((_, dt) => {
    if (!dt) return;
    const s = state.current;
    const now = gameClock.time;
    const loc: [number, number, number] = [13, 0.62, 16];
    s.occupied.forEach((p) => {
      if (players.get(p.slot) !== p || !playing(p)) s.occupied.delete(p);
    });
    players.forEach((p) => {
      if (!playing(p)) return;
      const { x, y, z } = p.position;
      const touching = canBoard(p) && Math.hypot(x - 13, z - 16) < 1.76 && y < 0.68 + p.size * RADIUS;
      if (!touching) {
        s.occupied.delete(p);
        return;
      }
      // A fresh landing or distinct call is always required, even with two children on the switch.
      const press = !s.occupied.has(p) || (p.noiseAt > 0 && gameNow() - p.noiseAt < 95);
      s.occupied.add(p);
      if (!press || now < s.nextPress) return;
      s.since = now;
      s.stage = (s.stage % 3) + 1;
      s.nextPress = now + (s.stage === 3 ? 4 : 0.42);
      playClack(loc);
      ring(loc, { color: yellow, radius: 3.29 });
      if (s.stage === 1) {
        playBigFart(loc);
        emit('puff', loc, { count: 21, up: 2.5, speed: 4, color: ['#edff89', '#8fe567'] });
      } else if (s.stage === 2) {
        playHonk(loc);
        playRumble(loc);
        emit('feather', loc, { count: 22, up: 5, color: [yellow, foam] });
        shakeCamera(0.16);
      } else {
        playWhaleSong(loc);
        playSplash(loc);
        shakeCamera(0.32);
        discover('button', p.slot);
        emit('drop', loc, { count: 58, color: pool, speed: 7, up: 10, life: 1.5 });
        emit('confetti', loc, { count: 120, speed: 9, up: 12 });
        players.forEach((friend) => {
          if (playing(friend) && canBoard(friend) && friend.position.distanceTo(p.position) < 5.4) friend.hop(12.5);
        });
      }
    });
    const age = now - s.since;
    if (s.stage === 3 && age > 4) s.stage = 0;
    if (switchTop.current) switchTop.current.scale.y = 1 - 0.58 * Math.cos(age * 13) * Math.exp(-age * 7);
    lights.current?.children.forEach((light, i) => {
      (light as T.Mesh).material = lambert(i % 3 < s.stage ? '#83ff51' : '#605052');
    });
    if (visitor.current) {
      const giant = visitor.current;
      giant.visible = s.stage === 3;
      if (giant.visible) {
        giant.position.set(14.86, Math.sin(age * 3) * 0.24 + 0.44, 12.64);
        giant.rotation.y = -0.24 + Math.sin(age * 4.8) * 0.16;
        giant.rotation.z = Math.sin(age * 5.6) * 0.14;
        giant.scale.setScalar(Math.max(0.01, Math.min(1, age * 2.9, (4 - age) * 2)) * 3.44);
        if (s.glitter < now) {
          s.glitter = now + 0.19;
          emit('confetti', [14.86, 4.76, 13], { count: 9, speed: 5.7, up: 2 });
          emit('drop', [14.24, 2.46, 15], { count: 12, color: pool, speed: 2.75, up: 4, dir: [-2, 0, 4] });
        }
      }
    }
    orbit.current?.children.forEach((d, i) => {
      d.visible = i < [0, 1, 4, 8][s.stage];
      if (!d.visible) return;
      const a = (i / 8) * Math.PI * 2 + now * (s.stage === 3 ? 2.45 : 1.51);
      const distance = s.stage === 3 ? 3.6 : 2.16;
      d.position.set(13 + distance * Math.sin(a), 0.73 + 0.54 * Math.sin(a * 3 + now * 4), 16 + distance * Math.cos(a));
      d.rotation.y = a + Math.PI * 0.5;
      d.rotation.z = Math.sin(a * 4) * 0.26;
      if (i === 0 && s.stage === 3 && age >= 0.47 && age - dt < 0.47) playSqueak(loc);
    });
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.099, 1.78]} position={[13, 0.095, 16]} />
      </RigidBody>
      <mesh geometry={base} position={[13, 0, 16]} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={switchTop} geometry={cap} position={[13, 0, 16]} receiveShadow>
        <meshPhongMaterial vertexColors shininess={35} />
      </mesh>
      <group ref={lights}>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[13 + (i < 3 ? -2.83 : 2.83), 1.2 + (i % 3) * 0.51, 15.61]} material={lambert('#605052')}>
            <sphereGeometry args={[0.221, 14, 9]} />
          </mesh>
        ))}
      </group>
      <mesh ref={visitor} geometry={queen} visible={false} castShadow>
        <meshPhongMaterial vertexColors shininess={27} />
      </mesh>
      <group ref={orbit}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} geometry={duck} visible={false} castShadow scale={0.68}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function Playtime() {
  const duck = useMemo(() => mallard(), []);
  return (
    <>
      <Trampoline />
      <Slide />
      <Pond duck={duck} />
      <ForbiddenButton duck={duck} />
    </>
  );
}
