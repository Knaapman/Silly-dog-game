import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { activeRide, driveStep, finishRide, useRideSpot } from '../expansion/rides';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playBoing, playBell, playPop, playTwinkle, playWhoosh, playXylo } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { picnicCue } from '../village/market-models';
import { useSeeThrough } from '../world/seeThrough';
import { useBumperBuddy } from '../world/bumperBuddy';
import { worldPoint } from '../worldspace';
import { colours, shootingStar } from './fair-art';
import { goalHalf, kickoff, stepBall, bump, clawAim, court, parked, rebound, steer } from './fair-arcade';
import { bumperCar, bumperCourt, cabinet, finger, grip, teddy } from './fair-arcade-art';

const live = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const spaces = colours.map((_, i) => parked(i));
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);

function Bumpers() {
  const art = useMemo(() => ({ floor: bumperCourt(), cars: colours.map(bumperCar), star: shootingStar() }), []);
  const lights = useRef<T.Group>(null),
    ball = useRef<T.Group>(null),
    fleet = useRef<T.Group>(null),
    star = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      party:0,
      ball: kickoff(),
      goals: 0,
      cars: spaces.map((home) => ({ ...home, bumper: new T.Vector3(), driver: null as PlayerRuntime | null, boost: 0, last: 0 })),
      cool: new WeakMap<PlayerRuntime, number>(),
      seat: new T.Vector3(),
      count: 0
    }),
    []
  );
  const { x, z } = court;
  const buddy = useBumperBuddy(state.cars, x, z);
  const parking = useMemo(() => () => {
    const free = state.cars.find(c => !c.driver) ?? state.cars[0];
    return { x: x + free.x, z: z + free.z };
  }, [x,z,state]);
  useRideSpot('bumper',parking);
  useGameFrame((_, dt) => {
    if (!dt || !fleet.current || !star.current) return;
    const now = gameNow(),
      { cars, seat, cool } = state;
    for (const car of cars) {
      const p = car.driver;
      if (!p || p.bot) continue;
      const valid = rider(p.slot) === p && live(p) && Math.hypot(p.position.x - x - car.x, p.position.z - z - car.z) < 5;
      if (!valid || (readyToHopOff(p) && input(p).pressed.jump)) {
        car.driver = null;
        p.hold(null);
        cool.set(p, now + 1900);
        if (valid) p.launchTo(seat.set(x + car.x, 0, Math.min(z + 11.5, z + car.z + 3.6)), p.position.y + 2);
      }
    }
    for (const p of players.values()) {
      if (
        Math.abs(p.position.x - x) > 11 ||
        Math.abs(p.position.z - z) > 11 ||
        p.position.y > 1.92 ||
        !live(p) ||
        !canBoard(p) ||
        (cool.get(p) ?? 0) > now
      )
        continue;
      const car = cars.find((c) => !c.driver && Math.hypot(p.position.x - x - c.x, p.position.z - z - c.z) < 1.65);
      if (!car) continue;
      car.driver = p;
      boarded(p);
      playBell(p.position);
    }
    buddy.update(now);
    const driving = cars.some((c) => c.driver);
    for (const [i, car] of cars.entries()) {
      const p = car.driver;
      if (!p) {
        if (!driving) {
          const home = spaces[i];
          car.x = T.MathUtils.damp(car.x, home.x, 2.4, dt);
          car.z = T.MathUtils.damp(car.z, home.z, 2.4, dt);
          car.yaw = T.MathUtils.damp(car.yaw, Math.PI, 2.4, dt);
          car.vx = car.vz = 0;
        } else steer(car, 0, 0, dt, false);
        continue;
      }
      if (p.bot) {
        steer(car, buddy.x, buddy.z, dt, false);
        continue;
      }
      const controls = input(p),
        boost = controls.pressed.noise && now > car.boost;
      if (boost) {
        car.boost = now + 1000;
        playWhoosh(p.position);
        emit('star', p.position, { color: colours[i], count: 8, up: 2 });
      }
      steer(car, controls.x, controls.z, dt, boost);
    }
    const impact = (car: (typeof cars)[number], speed: number) => {
      const p = car.driver;
      if (!p || speed < 4 || now < car.last) return;
      car.last = now + 320;
      playBoing(p.position, 1.3);
      rumble(p.source as SourceId, 0.32, 0.5, 90);
      ring([x + car.x, 0.175, z + car.z], { color: '#ffda58', radius: 2, duration: 0.32 });
    };
    for (let i = 0; i < cars.length; i++)
      for (let j = i + 1; j < cars.length; j++) {
        const speed = bump(cars[i], cars[j]);
        impact(cars[i], speed);
        impact(cars[j], speed);
      }
    // A team can chase the light in any car. A second circuit makes it
    // weave, but missing it never takes away an earlier star.
    const before = state.count,
      n = before % 4,
      drift = state.count >= 4 ? 1.69 : 0;
    const tx = (n === 0 || n === 3 ? -5 : 5) + drift * Math.sin(now * 0.0022),
      tz = (n % 2 ? 5 : -5) + drift * Math.cos(now * 0.0022);
    star.current.position.set(tx, 0.14, tz);
    star.current.children[1].position.y = 1.22 + 0.185 * Math.sin(now * 0.004);
    star.current.children[1].rotation.z = 0.22 * Math.cos(now * 0.003);
    for (const [i, car] of cars.entries()) {
      impact(car, rebound(car));
      const body = fleet.current.children[i];
      body.position.set(car.x, 0, car.z);
      body.rotation.y = car.yaw;
      const p = car.driver;
      if (!p) continue;
      car.bumper.copy(worldPoint(seat.set(x + car.x, 0, z + car.z)));
      p.hold(seat.set(x + car.x, 0.78 + 0.5 * p.size, z + car.z), false, car.yaw, car);
      if (p.bot) continue;
      driveStep(p,'bumper',car);
      if(Math.hypot(car.x-6,car.z+6)<1.8&&now>=state.party){
       state.party=now+2200;burstConfetti(p.position,32,5);playTwinkle(p.position);
      }
      if (before !== state.count || Math.hypot(car.x - tx, car.z - tz) > 1.65) continue;
      state.count++;
      playXylo(n + 4, p.position);
      emit('star', p.position, { count: 10, color: '#ffe45e', up: 3 });
      if (n === 3) {
        burstConfetti(p.position, 36, 5);
      }
    }
    if (ball.current) {
      const b = state.ball;
      if (!driving) {
        b.x = T.MathUtils.damp(b.x, 0, 3, dt);
        b.z = T.MathUtils.damp(b.z, 0, 3, dt);
        b.vx = b.vz = 0;
        b.assists.clear();
      } else {
        const goal = stepBall(b, cars, dt);
        if (goal) {
          const team = b.assists.size > 1;
          const spot = new T.Vector3(x + b.x, 1.5, z + goal * 9);
          burstConfetti(spot, team ? 62 : 28, 5);
          playTwinkle(spot);
          if (team)
            for (const id of b.assists) {
              const child = players.get(id);
              if (child) emit('heart', child.position, { count: 8, up: 4 });
            }
          ball.current.userData.goals = ++state.goals;
          Object.assign(b, kickoff());
        }
      }
      ball.current.position.set(b.x, 1.18, b.z);
      ball.current.rotateOnWorldAxis(new T.Vector3(1, 0, 0), b.vz * dt);
      ball.current.rotateOnWorldAxis(new T.Vector3(0, 0, 1), -b.vx * dt);
    }
    if (!driving) state.count = 0;
    lights.current?.children.forEach((star, i) => {
      star.visible = i < state.count % 4 || (state.count > 0 && state.count % 4 === 0);
    });
  }, -.1);
  return (
    <group position={[x, 0, z]}>
      <mesh geometry={art.floor} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[6,.2,-6]} name="Confettiknop"><cylinderGeometry args={[1.46,1.6,.24,24]}/><meshLambertMaterial color="#ff56c1"/></mesh>
      <group ref={ball} name="Botsbal">
        {['#ff5779', '#fff9db', '#ffbc21', '#fff9db', '#18c9fb', '#fff9db'].map((color, i) => (
          <mesh key={i} rotation-y={(Math.PI * i) / 3} castShadow>
            <sphereGeometry args={[1, 6, 14, 0, Math.PI / 3]} />
            <meshLambertMaterial color={color} />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((side) => (
        <group key={side} position={[0, 0, 9.12 * side]}>
          {[-1, 1].map((k) => (
            <mesh key={k} position={[goalHalf * k, 1.45, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 2.9, 10]} />
              <meshBasicMaterial color={side < 0 ? '#ff466f' : '#1ef8ff'} />
            </mesh>
          ))}
          <mesh position={[0, 0.18, 0]}>
            <boxGeometry args={[goalHalf * 2, 0.09, 1.1]} />
            <meshBasicMaterial color={side < 0 ? '#ff466f' : '#1ef8ff'} />
          </mesh>
        </group>
      ))}
      <group ref={lights}>
        {[-1.5, -0.5, 0.5, 1.5].map((i) => (
          <mesh key={i} position={[i * 1.41, 2.1, -9.17]} geometry={art.star} scale={1.18} visible={false}>
            <meshBasicMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={fleet} name="Botsauto’s">
        {art.cars.map((geometry, i) => (
          <mesh key={i} geometry={geometry} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={star} name="Lichtjacht">
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.3, 1.52, 32]} />
          <meshBasicMaterial color="#ffe66c" />
        </mesh>
        <mesh geometry={art.star} scale={1.94} rotation-x={-0.55}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
    </group>
  );
}

function Claw({ expert }: { expert: boolean }) {
  const x = expert ? -33 : -40,
    z = -11;
  const trophies = useRef<T.Group>(null);
  const art = useMemo(
    () => ({ case: cabinet(expert), claw: grip(), jaw: finger(), toy: teddy(expert ? '#ffbf64' : '#ff8eb2'), cue: picnicCue() }),
    [expert]
  );
  const box = useRef<T.Group>(null),
    claw = useRef<T.Group>(null),
    cue = useRef<T.Mesh>(null),
    bear = useRef<T.Mesh>(null),
    cable = useRef<T.Mesh>(null),
    lamp = useRef<T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>>(null);
  const s = useMemo(() => ({ player: null as PlayerRuntime | null, round: 0, misses: 0, time: 0, start: 0 }), []);
  useSeeThrough(box, x, z, 3.55, 0.16);
  useGameFrame((_, dt) => {
    if (!dt || !claw.current || !cue.current || !bear.current || !cable.current || !lamp.current) return;
    const now = gameNow();
    if (!s.player) s.time += dt;
    const aim = clawAim(s.time, s.round, expert, s.misses);
    // On the third try the practice machine waits above the bear for the
    // child's own call. Keep the harder cabinet and free play unchanged.
    if (!expert && s.misses >= 2 && (s.player ? activeRide(s.player,'claw') >= 0 :
      [...players.values()].some(p => activeRide(p,'claw') >= 0 && Math.hypot(p.position.x-x,p.position.z-z-3.06)<2.49))) {
      aim.x=aim.target;
      aim.aligned=true;
    }
    cue.current.visible = false;
    if (!s.player)
      for (const p of players.values()) {
        if (Math.hypot(p.position.x - x, p.position.z - z - 3.06) > 2.49 || p.position.y > 2.32 || !live(p) || !canBoard(p)) continue;
        cue.current.visible = true;
        if (input(p).pressed.noise) {
          s.start = now;
          s.player = p;
          playPop(p.position);
          break;
        }
      }
    const t = s.player ? (now - s.start) * 0.001 : 0;
    const down = T.MathUtils.smoothstep(t, 0, 0.43) - T.MathUtils.smoothstep(t, 0.6, 1.16);
    const catchToy = aim.aligned && t > 0.43;
    const rise = catchToy ? T.MathUtils.smoothstep(t, 0.6, 1.16) : 0;
    const deliver = catchToy ? T.MathUtils.smoothstep(t, 1.16, 1.85) : 0;
    const close = T.MathUtils.smoothstep(t, 0.4, 0.6) - T.MathUtils.smoothstep(t, 1.1, 1.28);
    const cx = aim.aligned ? T.MathUtils.lerp(aim.x, aim.target, close) : aim.x,
      cy = 3.78 - 1.42 * down;
    claw.current.position.set(cx, cy, 0.25);
    for (const i of [1, 2]) claw.current.children[i].rotation.z = (i === 1 ? 1 : -1) * (0.35 - close * 0.47);
    cable.current.position.set(cx, (4.56 + cy) / 2, 0.25);
    cable.current.scale.y = 4.56 - cy;
    cue.current.scale.setScalar(aim.aligned ? 1.22 : 1);
    lamp.current.material.color.set(aim.aligned ? '#64ffe0' : '#ff9b35');
    bear.current.position.set(
      aim.target * (1 - deliver),
      1.79 + rise * 1.42 - deliver * 1.61 + Math.sin(deliver * Math.PI) * 1.25,
      0.25 + deliver * 2.85
    );
    bear.current.rotation.z = 0.125 * Math.sin(s.time * 3) * (1 - down);
    if (s.player && t >= (aim.aligned ? 1.85 : 1.16)) {
      const p = s.player;
      s.player = null;
      if (aim.aligned) {
        s.round++;
        if (trophies.current)
          trophies.current.children.forEach((toy, i) => {
            toy.visible = i < s.round;
          });
        s.misses = 0;
        playTwinkle([x, 1, z + 3]);
        burstConfetti([x, 1.5, z + 3], 26, 4);
        if (rider(p.slot) === p && live(p) && Math.hypot(p.position.x - x, p.position.z - z) < 9) {
          finishRide(p,'claw');
          rumble(p.source as SourceId, 0.22, 0.38, 120);
        }
      } else {
        s.misses++;
        playBoing([x, 2, z], 0.81);
      }
    }
  });
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[x, 2.46, z]} args={[3.29, 2.46, 1.36]} />
      </RigidBody>
      <group ref={box} position={[x, 0, z]} name={expert ? 'Grijpmachine •••' : 'Grijpmachine •'}>
        <mesh geometry={art.case} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh ref={bear} name="Knuffelbeer" geometry={art.toy}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh ref={cable}>
          <cylinderGeometry args={[0.054, 0.054, 1, 7]} />
          <meshLambertMaterial color="#f7fcff" />
        </mesh>
        <group ref={claw}>
          <mesh geometry={art.claw}>
            <meshLambertMaterial vertexColors />
          </mesh>
          {[1, -1].map((side) => (
            <mesh key={side} geometry={art.jaw} scale-x={side} position-x={side * 0.17}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
          <mesh ref={lamp} position-z={0.29}>
            <sphereGeometry args={[0.186, 10, 8]} />
            <meshBasicMaterial />
          </mesh>
        </group>
        <group ref={trophies}>
          {[-1, 0, 1].map((i) => (
            <mesh key={i} visible={false} geometry={art.toy} scale={0.47} position={[i * 0.66, 0.63, 1.58]}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
        <mesh ref={cue} name="Toeterknop" geometry={art.cue} position={[-2.63, 1.45, 1.92]} rotation-x={-0.54}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
    </>
  );
}

export function FairArcade() {
  return (
    <>
      <Bumpers />
      <Claw expert={false} />
      <Claw expert />
    </>
  );
}
