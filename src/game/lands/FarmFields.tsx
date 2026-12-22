import { targets, recycle, carried, type Item } from '../play/items';
import { useWorldOffset } from '../worldspace';
import { FarmPasture } from './FarmPasture';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playBell, playMoo, playSqueak, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { animals, flowerRows, bales, gates, loft, ramp, stones, trees } from './farm-fields';
import * as art from './farm-country';

const [lx, lz, lh] = loft;
type Tractor = { x: number; z: number; driver: PlayerRuntime | null; spray: number };
const gap = (p: PlayerRuntime, x: number, z: number) => Math.hypot(p.position.x - x, p.position.z - z);
const amber = ['#ffad11', '#fff5a8', '#56ffee'];

function geography() {
  return {
    flower: art.sunflower(),
    grass: art.paths(),
    pasture: art.meadows(),
    barn: art.barn(),
    bell: art.bell(),
    apple: art.apple(),
    tree: art.tree(),
    pig: art.resident('pig'),
    lamb: art.resident('lamb'),
    calf: art.resident('calf')
  };
}

export function FarmFields({ machine }: { machine: Tractor }) {
  const models = useMemo(geography, []);
  const blossoms = useRef<T.Group>(null),
    orchard = useRef<T.Group>(null);
  const bell = useRef<T.Mesh>(null),
    fruits = useRef<T.Group>(null),
    cargo = useRef<T.Group>(null),
    creatures = useRef<T.Group>(null),
    checkpoints = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      children: [] as PlayerRuntime[],
      bags: new Set<PlayerRuntime>(),
      picked: trees.map(() => 0),
      friends: animals.map(() => ({ fed: 0, met: 0, child: null as PlayerRuntime | null })),
      ding: -10,
      onLoft: false,
      blossoms: flowerRows.map(() => false),
      completed: 0,
      marked: gates.map(() => false)
    }),
    []
  );
  const trampoline=useMemo(()=>new T.Vector3(31,0,-8),[]);
  const offset = useWorldOffset();
  useEffect(() => {
    const deliver = (item: Item, p: PlayerRuntime) => {
      if (!creatures.current || !['apple', 'carrot'].includes(item.kind)) return;
      for (const [i, mesh] of creatures.current.children.entries()) {
        const point = mesh.position.clone();
        point.x += offset.x;
        point.z += offset.z;
        if (point.distanceTo(p.position) > 4 || state.friends[i].fed > gameClock.time) continue;
        return {
          point,
          apply: () => {
            const friend = state.friends[i];
            friend.fed = gameClock.time + 9;
            friend.child = p;
            recycle(item, gameClock.time);
            emit('heart', point, { count: 9, up: 3 });
            playTwinkle(point);
          }
        };
      }
    };
    targets.add(deliver);
    return () => {
      targets.delete(deliver);
    };
  }, [offset, state]);
  useGameFrame((_, dt) => {
    if (
      !dt ||
      !blossoms.current ||
      !orchard.current ||
      !bell.current ||
      !fruits.current ||
      !cargo.current ||
      !creatures.current ||
      !checkpoints.current
    )
      return;
    const t = gameClock.time,
      s = state;
    s.children.length = 0;
    for (const p of players.values()) {
      if (
        p.asleep ||
        p.bot ||
        Math.abs(p.position.x) > 50 ||
        Math.abs(p.position.z) > 45 ||
        !useGame.getState().players.some((child) => child.slot === p.slot && !child.picking)
      )
        continue;
      s.children.push(p);
    }
    for(const child of s.children)if(child.grounded&&gap(child,31,-8)<1.86&&child.position.y<1.6&&!child.isLaunched())child.hop(12);
    for (const owner of s.bags) if (!s.children.includes(owner)) s.bags.delete(owner);
    // Apples drift down from the tree as you approach. No grab button or countdown.
    for (const [i, [x, z]] of trees.entries()) {
      const crown = orchard.current.children[i] as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
      const behind = s.children.some((p) => Math.abs(p.position.x - x) < 3.15 && p.position.z < z - 0.32 && p.position.z > z - 9.5);
      const mat = crown.material;
      mat.opacity = T.MathUtils.damp(mat.opacity, behind ? 0.21 : 1, 12, dt);
      const transparent = mat.opacity < 0.995;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.depthWrite = !transparent;
        mat.needsUpdate = true;
      }
      const mesh = fruits.current.children[i];
      mesh.visible = t >= s.picked[i];
      if (!mesh.visible) continue;
      mesh.position.y = 1.07 + 0.15 * Math.sin(i + 3 * t);
      mesh.rotation.y = 0.3 * Math.sin(t + i);
      for (const p of s.children) {
        if (p.position.y > 3 || s.bags.has(p) || gap(p, x, z + 1.9) > 2.18) continue;
        s.picked[i] = t + 4.4;
        s.bags.add(p);
        mesh.visible = false;
        playTwinkle(p.position);
        emit('star', [x, 1.3, z + 1.9], { count: 7, color: amber });
        break;
      }
    }
    for (const [i, a] of animals.entries()) {
      const friend = s.friends[i],
        mesh = creatures.current.children[i];
      // For a while after feeding, copy the child who brought the apple.
      // Ease back into the meadow if they leave or drive away.
      if (friend.child && (t >= friend.fed || !s.children.includes(friend.child) || gap(friend.child, a.x, a.z) > 13)) friend.child = null;
      const buddy = friend.child ?? s.children.find((p) => carried(p)?.kind === 'carrot' && gap(p, a.x, a.z) < 12);
      const tx = buddy ? buddy.position.x - 2.2 * Math.sin(buddy.facing) : a.x + Math.sin(0.72 * t + i) * 1.23;
      const tz = buddy ? buddy.position.z - 2.2 * Math.cos(buddy.facing) : a.z + Math.cos(0.53 * t + i) * 0.91;
      const step = Math.min(1, (dt * 8) / Math.max(0.5, Math.hypot(tx - mesh.position.x, tz - mesh.position.z)));
      const x = T.MathUtils.lerp(mesh.position.x, tx, step),
        z = T.MathUtils.lerp(mesh.position.z, tz, step);
      let target: PlayerRuntime | null = null,
        nearest = 8;
      for (const p of s.children) {
        if (p.position.y > 3) continue;
        const d = gap(p, x, z);
        if (d < nearest) {
          nearest = d;
          target = p;
        }
        if (d < 2.96 && friend.fed <= t && s.bags.delete(p)) {
          friend.fed = t + 9;
          friend.child = p;
          if (a.kind === 'calf') playMoo(mesh.position);
          else playSqueak(mesh.position);
          emit('heart', [x, 2.4, z], { color: '#ff385f', count: 9, up: 3 });
          ring([x, 0.07, z], { radius: 2.8, color: '#ff80a3' });
        }
      }
      const fed = friend.fed > t,
        hop = fed ? Math.max(0, 1 - (9 - friend.fed + t) * 0.46) : 0;
      if (buddy) target = buddy;
      const yaw = target ? Math.atan2(target.position.x - x, target.position.z - z) : 0.56 * Math.cos(t * 0.43 + i);
      mesh.rotation.y += Math.atan2(Math.sin(yaw - mesh.rotation.y), Math.cos(yaw - mesh.rotation.y)) * (1 - Math.exp(-dt * 5));
      mesh.rotation.z = 0.065 * Math.sin(t * (fed ? 9 : 4) + i);
      const bounce = buddy ? T.MathUtils.clamp(buddy.position.y - 0.54 * buddy.size, 0, 2.1) : 0;
      mesh.position.set(x, Math.max(bounce, Math.abs(Math.sin(t * 5)) * (0.04 + hop * 0.84)), z);
      if(a.kind==='calf'&&Math.hypot(x-trampoline.x,z-trampoline.z)<2.1){
       mesh.position.y=.35+Math.abs(Math.sin(t*3))*3.3;mesh.rotation.z=t*6;
      }
      mesh.children[0].visible = !fed && !!target;
      mesh.children[0].position.y = 2.85 + 0.17 * Math.cos(t * 3);
      mesh.children[1].visible = fed;
      if (target && nearest < 2.8 && !fed && t > friend.met) {
        friend.met = t + 8;
        emit('heart', [x, 2.15, z], { count: 2, color: '#ff7996', up: 1.75 });
      }
    }
    for (const child of cargo.current.children) child.visible = false;
    for (const p of s.bags) {
      const bag = cargo.current.children[p.slot];
      if (!bag) continue;
      bag.visible = true;
      bag.position.copy(p.position);
      bag.position.y += 1.92 * p.size + 0.14 * Math.sin(t * 3);
      bag.rotation.z = 0.14 * Math.sin(t * 4);
    }
    for (const [i, [x, z]] of flowerRows.entries()) {
      const plant = blossoms.current.children[i];
      if (
        !s.blossoms[i] &&
        (s.children.some((p) => gap(p, x, z) < 1.9) ||
          (machine.driver && Math.hypot(machine.x - x, machine.z - z) < (machine.spray > t ? 5.5 : 3.4)))
      ) {
        s.blossoms[i] = true;
        playXylo(i % 5, [x, 1.9, z], 0.7);
        emit('star', [x, 1.8, z], { color: amber, count: 7 });
        if (s.blossoms.every(Boolean)) burstConfetti([x, 1.8, z]);
      }
      plant.rotation.z = 0.13 * Math.sin(t * 2.35 + i);
      plant.scale.setScalar(T.MathUtils.damp(plant.scale.x, s.blossoms[i] ? 1 : 0.33, 7, dt));
    }
    const arrived = s.children.some((p) => gap(p, lx, lz) < 1.76 && p.position.y > lh);
    if (arrived && !s.onLoft && t - s.ding > 1.3) {
      s.ding = t;
      playBell(bell.current.position);
      burstConfetti([lx, lh + 1.28, lz], 34, 5);
    }
    s.onLoft = arrived;
    const age = t - s.ding;
    bell.current.rotation.z = 0.91 * Math.sin(10 * age) * Math.exp(-1.5 * age);
    // Drive or walk the same circuit in either direction. A friend can finish the loop.
    if (s.completed && t >= s.completed) {
      s.completed = 0;
      s.marked.fill(false);
    }
    for (const [i, [x, z]] of gates.entries()) {
      const post = checkpoints.current.children[i];
      const through =
        s.children.some((p) => p.position.y < 3.6 && gap(p, x, z) < 2.57) ||
        (machine.driver && Math.hypot(machine.x - x, machine.z - z) < 2.57);
      if (!s.marked[i] && through) {
        s.marked[i] = true;
        playXylo(s.marked.filter(Boolean).length + 1, post.position);
        emit('star', [x, 2.9, z], { color: amber, count: 16, up: 3 });
        if (s.marked.every(Boolean)) {
          s.completed = t + 12;
          playBell(post.position);
          for (const p of s.children) burstConfetti(p.position, 32, 5);
        }
      }
      post.rotation.y = t * 1.7;
      post.position.y = 4.31 + 0.12 * Math.sin(t * 4 + i);
      post.scale.setScalar(s.marked[i] ? 1 : 0.64);
      post.children[0].visible = s.marked[i];
      post.children[1].visible = !s.marked[i];
      for (let k = 0; k < 4; k++) post.children[k + 2].visible = s.marked[k];
    }
  });
  return (
    <>
      <FarmPasture animal={models.lamb} kids={state.children} />
      <mesh geometry={models.grass} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={models.barn} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={models.pasture} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={bell} name="Hooizolderbel" geometry={models.bell} position={[lx, lh + 3.18, lz]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={blossoms}>
        {flowerRows.map(([x, z], i) => (
          <mesh name={'Zonnebloem ' + i} key={i} position={[x, 0, z]} scale={0.33} geometry={models.flower} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={orchard}>
        {trees.map(([x, z], i) => (
          <mesh key={i} position={[x, 0, z]} geometry={models.tree} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={fruits}>
        {trees.map(([x, z], i) => (
          <mesh key={i} position={[x, 1, z + 1.9]} geometry={models.apple} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={cargo}>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} name={'Farm apple ' + i} visible={false} geometry={models.apple}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh position={trampoline}><cylinderGeometry args={[2,2,.56,22]}/><meshLambertMaterial color="#ff6a5a"/></mesh>
      <mesh position={[31,.3,-8]}><cylinderGeometry args={[1.65,1.65,.08,22]}/><meshLambertMaterial color="#274f73"/></mesh>
      <group ref={creatures}>
        {animals.map(({ x, z, kind }, i) => (
          <mesh key={i} position={[x, 0, z]} geometry={models[kind]} castShadow>
            <meshLambertMaterial vertexColors />
            <mesh position={[0, 2.8, 0]} visible={false} scale={0.8} geometry={models.apple}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh name={'Fed animal ' + i} visible={false} position={[0, 2.22, 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.53, 0.1, 6, 12]} />
              <meshStandardMaterial color="#ffca16" emissive="#ff9e22" emissiveIntensity={0.42} />
            </mesh>
          </mesh>
        ))}
      </group>
      <group ref={checkpoints}>
        {gates.map(([x, z], i) => (
          <group position={[x, 4.35, z]} key={i}>
            <mesh name={'Farm gate ' + i} visible={false}>
              <octahedronGeometry args={[0.65]} />
              <meshBasicMaterial color="#ffcf13" />
            </mesh>
            <mesh>
              <octahedronGeometry args={[0.68]} />
              <meshBasicMaterial color="#fff4dd" />
            </mesh>
            {gates.map((_, k) => (
              <mesh key={k} visible={false} position={[Math.cos((k * Math.PI) / 2) * 0.82, 0, Math.sin((k * Math.PI) / 2) * 0.82]}>
                <sphereGeometry args={[0.16, 7, 5]} />
                <meshBasicMaterial color="#fff9b2" />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[lx, lh / 2, lz]} args={[6, lh / 2, 4]} />
        <CuboidCollider position={[ramp.x, 2, ramp.z]} rotation={[0, 0, -ramp.angle]} args={[ramp.length / 2, 0.23, 1.83]} />
        {bales.map(([x, z, h], i) => (
          <CuboidCollider key={'hay' + i} position={[x, h / 2, z]} args={[1.29, h / 2, 1.29]} />
        ))}
        {stones.map(([x, z, h], i) => (
          <CylinderCollider key={'rock' + i} position={[x, h / 2, z]} args={[h / 2, 0.99]} />
        ))}
        {trees.map(([x, z], i) => (
          <CylinderCollider key={'tree' + i} position={[x, 1.45, z]} args={[1.45, 0.42]} />
        ))}
      </RigidBody>
    </>
  );
}
