import { useCargo } from '../play/WorldItems';
import { driveStep, useRideSpot } from '../expansion/rides';
import { FarmFields } from './FarmFields';
import { LostAnimal } from './LostAnimal';
import { fieldObstacle, farmMud } from './farm-fields';
import { tend } from './partners';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playCheep, playCluck, playPutt, playBell, playBoing, playXylo, playSplash, playHonk } from '../audio';
import { assistance } from '../assist';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import * as art from './farm-art';
import { coop, farmHints } from './farm-goal';
import type { Vec2 } from '../layout';

const close = (p: PlayerRuntime, x: number, z: number) => Math.hypot(p.position.x - x, p.position.z - z);
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);
const playing = (p: PlayerRuntime) =>
  Math.abs(p.position.x) < 50 &&
  Math.abs(p.position.z) < 45 &&
  !p.bot &&
  !p.asleep &&
  useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const call = (p: PlayerRuntime) => p.noiseAt > 0 && gameNow() - p.noiseAt < 200;
const gold = ['#ffd044', '#fff8c7', '#ff7223'];

function Flock({machine}:{machine:Machine}) {
  const chick = useMemo(art.chick, []);
  const group = useRef<T.Group>(null);
  const flock = useMemo(() => art.chicks.map(([x, z]) => ({ x, z, owner: null as PlayerRuntime | null, home: false })), []);
  const helpers = useRef(new Set<PlayerRuntime>());
  const resting = useRef(0);

  useEffect(() => {
    farmHints.chick = (slot) => {
      const player = players.get(slot);
      if (!player || flock.some((c) => c.owner === player)) return coop;
      let goal = coop,
        nearest = Infinity;
      for (const c of flock) {
        if (c.home || c.owner) continue;
        const d = close(player, c.x, c.z);
        if (d < nearest) {
          nearest = d;
          goal = [c.x, c.z];
        }
      }
      return goal;
    };
    return () => {
      farmHints.chick = null;
    };
  }, [flock]);
  useGameFrame((_, dt) => {
    if (!group.current || !dt) return;
    const now = gameClock.time;
    if (resting.current && now >= resting.current) {
      resting.current = 0;
      helpers.current.clear();
      for (const [i, c] of flock.entries()) {
        c.home = false;
        [c.x, c.z] = art.chicks[i];
        emit('feather', [c.x, 0.65, c.z], { count: 7, color: gold });
      }
    }
    for (const [i, c] of flock.entries()) {
      const mesh = group.current.children[i];
      if (c.owner && (players.get(c.owner.slot) !== c.owner || !playing(c.owner))) c.owner = null;
      if (!c.owner && !c.home) {
        let reach = Infinity;
        for (const p of players.values()) {
          if (!playing(p)) continue;
          const d = close(p, c.x, c.z);
          if (d > 2 + assistance(p.slot) * 1.6 + (call(p) ? 4 : 0) || d >= reach) continue;
          reach = d;
          c.owner = p;
        }
        if (c.owner) {
          playCheep(mesh.position);
          emit('heart', [c.x, 1, c.z], { count: 5, up: 2.6, color: '#ff5566' });
        }
      }
      const owner = c.owner;
      if (owner && close(owner, ...coop) < 3.47) {
        helpers.current.add(owner);
        c.home = true;
        c.owner = null;
        playCluck(owner.position);
        ring([coop[0] + (i - 1) * 1.38, 0.46, coop[1]], { radius: 1.04, color: '#fff080' });
        if (flock.every((f) => f.home)) {
          resting.current = now + 9;
          burstConfetti([-10, 1.14, -10.65]);
          for (const child of helpers.current) if (players.get(child.slot) === child && playing(child)) discover('farm', child.slot);
        }
      }
      let x = art.chicks[i][0] + Math.sin(now + i * 2.7) * 0.7,
        z = art.chicks[i][1] + Math.cos(now + i) * 0.44;
      if (c.home) {
        x = coop[0] + (i - 1) * 1.38;
        z = coop[1];
      } else if (owner) {
        const face = owner.facing + (i - 1) * 0.86;
        const gap = owner.isLaunched() ? 2.45 : 1.52;
        x = owner.position.x - Math.sin(face) * gap;
        z = owner.position.z - Math.cos(face) * gap;
      }
      const riding=owner&&machine.riders.includes(owner);
      if(riding){
        x=machine.x-2.71*Math.sin(machine.yaw)+(i-1)*.52*Math.cos(machine.yaw);
        z=machine.z-2.71*Math.cos(machine.yaw)-(i-1)*.52*Math.sin(machine.yaw);
      }
      x = T.MathUtils.clamp(x, -48, 48);
      z = T.MathUtils.clamp(z, -43, 43);
      const k = 1 - Math.exp(-dt * (riding ? 38 : c.home ? 8 : c.owner ? 6 : 3));
      const dx = x - c.x,
        dz = z - c.z;
      c.x += dx * k;
      c.z += dz * k;
      const jump = Math.min(1, Math.hypot(dx, dz));
      if (c.home) mesh.rotation.y = 0.28 * Math.sin(now + i);
      else if (jump > 0.06) mesh.rotation.y = Math.atan2(dx, dz);
      mesh.rotation.z = 0.095 * Math.sin(now * 6 + i);
      mesh.position.set(c.x, (riding?1.19:c.home ? 0.312 : 0.022) + Math.abs(Math.sin(now * 7 + i)) * (0.106 + jump * 0.35), c.z);
    }
  });
  return (
    <group ref={group}>
      {art.chicks.map(([x, z], i) => (
        <mesh key={i} position={[x, 0, z]} geometry={chick} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}

const blocked = (x: number, z: number) =>
  (Math.abs(x + 10) < 6.08 && z < -11.658 && z > -22.4) ||
  fieldObstacle(x, z) ||
  Math.hypot(x - 11, z + 17.5) < 4.4 ||
  art.hay.some(([a, b]) => Math.hypot(x - a, z - b) < 2.78);

function startTractor() {
  return {
    x: 4,
    z: 1,
    yaw: -0.89,
    driver: null as PlayerRuntime | null,
    riders: [] as PlayerRuntime[],
    spin: 0,
    spray: 0,
    putt: 0,
    water: 0,
    cool: new WeakMap<PlayerRuntime, number>()
  };
}
type Machine = ReturnType<typeof startTractor>;
function Tractor({ machine: s }: { machine: Machine }) {
  useCargo(s, 'tractor', 4, 2.4);
  useRideSpot('tractor',s);
  const body = useRef<T.Group>(null);
  const rear = useRef<T.Mesh>(null),
    front = useRef<T.Mesh>(null);
  const model = useMemo(art.tractor, []),
    wheels = useMemo(art.tyres, []);
  const seat = useMemo(() => new T.Vector3(), []);
  const jets = useRef<T.InstancedMesh>(null);
  const drop = useMemo(() => new T.Matrix4(), []);
  useEffect(
    () => () => {
      for (const child of s.riders) child.hold(null);
      s.riders.length = 0;
      s.driver = null;
    },
    [s]
  );
  useGameFrame((_, dt) => {
    if (!body.current || !rear.current || !front.current || !dt) return;
    const now = gameClock.time;
    const driver = s.driver;
    if (driver) {
      const riding = rider(driver.slot) === driver && playing(driver) && close(driver, s.x, s.z) < 3.6;
      if (!riding || (readyToHopOff(driver) && input(driver).pressed.jump)) {
        driver.hold(null);
        if (riding) {
          // A jump should actually free the child from the tractor, even
          // when they release the stick immediately afterwards.
          seat.set(s.x, 0, s.z);
          for (const turn of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
            const x = s.x + Math.sin(s.yaw + turn) * 2.8;
            const z = s.z + Math.cos(s.yaw + turn) * 2.8;
            if (Math.abs(x) > 48 || Math.abs(z) > 43 || blocked(x, z)) continue;
            seat.set(x, 0, z);
            break;
          }
          driver.launchTo(seat, driver.position.y + 2);
        }
        s.cool.set(driver, now + 2.25);
        s.driver = null;
        s.spray = 0;
      }
    }
    const passenger = s.riders[1];
    if (
      passenger &&
      (!playing(passenger) ||
        rider(passenger.slot) !== passenger ||
        close(passenger, s.x, s.z) > 4 ||
        (readyToHopOff(passenger) && input(passenger).pressed.jump))
    ) {
      passenger.hold(null);
      s.cool.set(passenger, now + 2);
      s.riders.pop();
      if (players.get(passenger.slot) === passenger && close(passenger, s.x, s.z) < 4) passenger.hop(8);
    }
    if (!s.driver && s.riders[1]) s.driver = s.riders[1];
    if (!s.driver) {
      for (const p of players.values()) {
        if (!playing(p) || !canBoard(p) || p.position.y > 2.65 || close(p, s.x, s.z) > 1.77 || (s.cool.get(p) ?? 0) > now) continue;
        s.driver = p;
        boarded(p);
        playBell(p.position);
        break;
      }
    }
    const p = s.driver;
    if (!p) s.riders.length = 0;
    else {
      s.riders[0] = p;
      if (s.riders[1] === p) s.riders.pop();
      if (!s.riders[1])
        for (const q of players.values()) {
          if (q === p || !playing(q) || !canBoard(q) || (s.cool.get(q) ?? 0) > now || q.position.y > 2.65 || close(q, s.x, s.z) > 1.77)
            continue;
          s.riders.push(q);
          boarded(q);
          break;
        }
      s.riders[1]?.hold(seat.set(s.x + 0.65 * Math.sin(s.yaw), 2.1, s.z + 0.65 * Math.cos(s.yaw)), false, s.yaw, s);
    }
    if (p) {
      const controls = input(p);
      const len = Math.hypot(controls.x, controls.z);
      if (len > 0.16) {
        const speed = (11 - 2.2 * assistance(p.slot)) / Math.max(len, 1);
        const turn = Math.atan2(controls.x, controls.z) - s.yaw;
        s.yaw += T.MathUtils.clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -dt * 7, dt * 7);
        const x = T.MathUtils.clamp(s.x + controls.x * speed * dt, -47, 47);
        const z = T.MathUtils.clamp(s.z + controls.z * speed * dt, -42, 42);
        if (!blocked(x, s.z)) s.x = x;
        if (!blocked(s.x, z)) s.z = z;
        s.spin += (dt * len * speed) / 0.77;
        if (s.putt < now) {
          s.putt = now + 0.58;
          playPutt([s.x, 1, s.z]);
        }
      }
      if (controls.pressed.noise) {
        s.spray = now + 1;
        playHonk(p.position);
        ring([s.x, 0.35, s.z], { color: '#5ad6ff', radius: 4.54, duration: 0.85 });
      }
      if (now > s.water) {
        s.water = now + 0.112;
        if (farmMud(s.x, s.z)) emit('chunk', [s.x, 0.3, s.z], { count: 5, up: 3, speed: 3.3, color: ['#ac6046', '#783a34'] });
      }
      seat.set(s.x - 0.717 * Math.sin(s.yaw), 1.31 + 0.5 * p.size + 0.041 * Math.sin(s.spin * 2), s.z - 0.717 * Math.cos(s.yaw));
      p.hold(seat, false, s.yaw, s);
      for (const child of s.riders) driveStep(child,'tractor',s);
    }
    // Two fans of droplets trace the reach of the sprinklers. All drops
    // share one draw call, even when both children can see the tractor.
    if (jets.current) {
      jets.current.visible = !!p;
      if (p) {
        const boost = now < s.spray;
        let index = 0;
        for (const side of [-1, 1]) {
          for (let lane = -1; lane <= 1; lane++) {
            for (let j = 0; j < 8; j++) {
              const u = (j / 8 + now * 1.65 + lane * 0.21 + 1) % 1;
              const w = (boost ? 0.14 : 0.105) * (1 - 0.42 * u);
              const x = side * (1.2 + u * ((boost ? 3.42 : 1.79) - Math.abs(lane) * 0.5));
              const y = 1.43 * (1 - u) + (boost ? 6.8 : 3.45) * u * (1 - u);
              const z = -1.7 + u * (1.4 + lane * (boost ? 2.45 : 1.47));
              drop.makeScale(w, w * (0.97 + u), w).setPosition(x, y, z);
              jets.current.setMatrixAt(index++, drop);
            }
          }
        }
        jets.current.instanceMatrix.needsUpdate = true;
      }
    }
    body.current.position.set(s.x, 0, s.z);
    body.current.rotation.y = s.yaw;
    rear.current.rotation.x = s.spin;
    front.current.rotation.x = s.spin / 0.705;
  });
  return (
    <group ref={body} position={[s.x, 0, s.z]} rotation-y={s.yaw}>
      <instancedMesh ref={jets} name="Sproeiers" args={[undefined, undefined, 48]} visible={false} frustumCulled={false}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshLambertMaterial color="#57d8ff" emissive="#228bff" emissiveIntensity={0.31} />
      </instancedMesh>
      <mesh geometry={model} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={rear} geometry={wheels} position={[0, 0.766, -0.776]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={front} geometry={wheels} position={[0, 0.547, 1.126]} scale={[0.944, 0.705, 0.705]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
}

function Veggies({ machine }: { machine: Machine }) {
  const crop = useRef<T.Group>(null);
  const watered = useRef<T.InstancedMesh>(null);
  const soil = useMemo(() => new T.Matrix4(), []);
  const carrots = useMemo(() => art.carrot(), []);
  const golden = useMemo(() => {
    const model = art.carrot(true);
    model.name = 'Golden carrot';
    return model;
  }, []);
  useEffect(() => () => golden.dispose(), [golden]);
  const blossom = useMemo(art.blossom, []);
  const beds = useMemo(
    () => art.roots.map(([x, z]) => ({ x, z, wet: 0, h: 0, golden: false, gardener: null as PlayerRuntime | null })),
    []
  );
  const helpers = useRef(new Set<PlayerRuntime>());
  const party = useRef(0);
  useEffect(() => {
    farmHints.carrot = (slot) => {
      const player = players.get(slot);
      let goal: Vec2 = [11, -7],
        nearest = Infinity;
      if (player)
        for (const patch of beds) {
          if (patch.wet > gameClock.time) continue;
          const distance = close(player, patch.x, patch.z);
          if (distance < nearest) {
            nearest = distance;
            goal = [patch.x, patch.z];
          }
        }
      return goal;
    };
    return () => {
      farmHints.carrot = null;
    };
  }, [beds]);
  useGameFrame((_, dt) => {
    if (!dt || !crop.current) return;
    const now = gameClock.time;
    if (party.current && party.current < now) {
      party.current = 0;
      helpers.current.clear();
      for (const b of beds) {
        b.wet = 0;
        b.gardener = null;
        b.golden = false;
      }
    }
    // Stepping on a patch works, too. The watering tractor reaches several
    // beds at once. There is no clock on screen or loss of earned discoveries.
    for (const [i, b] of beds.entries()) {
      const mesh = crop.current.children[i];
      if (!party.current)
        for (const p of players.values()) {
          if (!playing(p)) continue;
          const help = assistance(p.slot);
          const watering = machine.driver === p;
          const distance = watering ? Math.hypot(machine.x - b.x, machine.z - b.z) : close(p, b.x, b.z);
          if (distance > (watering ? (machine.spray > now ? 4.7 : 3.1) : (call(p) ? 3.52 : 1.81) + help)) continue;
          if (now >= b.wet) {
            playXylo(i, [b.x, 1, b.z]);
            emit('drop', [b.x, 0.4, b.z], { count: 13, up: 4, color: ['#69cdff', '#fff8b6'] });
          }
          const touching = !watering && distance <= 1.81 + help && p.position.y < 2.2 && canBoard(p);
          if (tend(b, p, now, 9.4 + 5.6 * help, touching)) {
            playBell(p.position);
            ring([b.x, 0.18, b.z], { color: '#ffe64c', radius: 2.1, duration: 0.72 });
            emit('star', [b.x, 1.85, b.z], { count: 10, color: gold, speed: 2.5, up: 3.1 });
          }
          helpers.current.add(p);
        }
      const grown = now < b.wet || party.current > 0;
      const u = party.current ? Math.abs(Math.sin((party.current - now) * 5.5 + i * 0.56)) : 0;
      b.h += ((grown ? 1 : 0) - b.h) * (1 - Math.exp(-dt * 8));
      (mesh as T.Mesh).geometry = b.golden ? golden : carrots;
      mesh.children[0].visible = b.h > 0.42;
      mesh.children[0].scale.setScalar(b.h);
      mesh.position.y = -1.426 + 1.53 * b.h + u * 1.52;
      mesh.rotation.z = 0.093 * Math.sin(now * 3.4 + i) + u * 0.28;
      if (watered.current) {
        const wetness = b.h * Math.min(1, Math.max(0, b.wet - now) / 3);
        soil.makeScale(1.76 * wetness, 0.095, 1.92 * wetness).setPosition(b.x, 0.207, b.z);
        watered.current.setMatrixAt(i, soil);
      }
    }
    if (watered.current) watered.current.instanceMatrix.needsUpdate = true;
    if (!party.current && beds.every((b) => b.wet > now)) {
      party.current = now + 5.6;
      playSplash([11, 1, -7]);
      burstConfetti([11, 2, -7]);
      for (const child of helpers.current) if (players.get(child.slot) === child && playing(child)) discover('harvest', child.slot);
    }
  });
  return (
    <>
      <instancedMesh ref={watered} args={[undefined, undefined, beds.length]} name="Natte aarde" frustumCulled={false}>
        <sphereGeometry args={[1, 12, 6]} />
        <meshLambertMaterial color="#87432e" />
      </instancedMesh>
      <group ref={crop}>
        {beds.map((b, i) => (
          <mesh key={i} name={'Carrot ' + i} position={[b.x, -1.426, b.z]} geometry={carrots} castShadow>
            <meshLambertMaterial vertexColors />
            <mesh geometry={blossom} position={[0, 2.184, 0.175]} visible={false}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </mesh>
        ))}
      </group>
    </>
  );
}

export function Farmland() {
  const blades = useRef<T.Mesh>(null);
  const mill = useMemo(art.blades, []),
    ground = useMemo(art.field, []),
    farm = useMemo(art.backdrop, []);
  const machine = useMemo(startTractor, []);
  const springs = useRef(new WeakMap<PlayerRuntime, number>());
  useGameFrame((_, dt) => {
    if (!blades.current || !dt) return;
    const now = gameClock.time;
    blades.current.rotation.z = -now * 0.72;
    for (const p of players.values()) {
      if (!playing(p) || !canBoard(p) || (springs.current.get(p) ?? 0) > now || p.position.y > 2.18 || p.velocity.y > 2.2) continue;
      if (art.hay.some(([x, z]) => close(p, x, z) < 1.48)) {
        p.hop(12.55);
        springs.current.set(p, now + 0.74);
        playBoing(p.position, 0.87);
        emit('chunk', p.position, { color: gold, count: 17, up: 3, size: 0.108 });
      }
    }
  });
  return (
    <>
      <mesh geometry={farm} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={ground} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={mill} ref={blades} position={[11, 4.89, -14.5]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <FarmFields machine={machine} />
      <Flock machine={machine}/>
      <LostAnimal kind="chick" tractor={machine} />
      <Tractor machine={machine} />
      <Veggies machine={machine} />
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-10, 4, -17.2]} args={[4.77, 4, 3.8]} />
        <CuboidCollider position={[11, 4, -17.9]} args={[2.47, 4, 2.85]} />
      </RigidBody>
    </>
  );
}
