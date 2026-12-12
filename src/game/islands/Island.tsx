import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useRef, useState } from 'react';
import * as T from 'three';
import { playBounce, playChomp, playFanfare, playSplash, playSqueak, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { finaleOn } from '../finale';
import { burstConfetti, emit, ring } from '../fx';
import { players, props, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { Prop } from '../world/Prop';
import { BONUS, CX, EDGE, ISLANDS, useJourney } from './journey';
import { Scenery } from './Scenery';

const yellow = '#ffce22',
  white = '#fff9e6',
  orange = '#ff6f1c',
  red = '#ff303e';
function Orb({
  color,
  x = 0,
  y = 0,
  z = 0,
  r,
  h = r,
  d = r,
  tilt = 0
}: {
  color: string;
  x?: number;
  y?: number;
  z?: number;
  r: number;
  h?: number;
  d?: number;
  tilt?: number;
}) {
  return (
    <mesh position={[x, y, z]} scale={[r, h, d]} rotation-z={tilt} castShadow>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color={color} roughness={0.56} />
    </mesh>
  );
}

function Duck({ mom = false }) {
  const color = mom ? white : yellow;
  return (
    <group scale={mom ? 2.45 : 1}>
      <Orb color={color} r={0.4} y={0.33} h={0.33} d={0.5} />
      <Orb color={color} r={0.36} y={0.78} z={0.18} />
      <Orb color={orange} r={0.21} y={0.72} z={0.5} h={0.085} d={0.16} />
      {[-1, 1].map((k) => (
        <group key={k}>
          <Orb color="#231934" r={0.062} x={k * 0.154} y={0.84} z={0.49} />
          <Orb color="white" r={0.018} x={k * 0.154 + 0.013} y={0.861} z={0.543} />
          <Orb color="#ff9b72" r={0.07} x={k * 0.238} y={0.72} z={0.446} h={0.04} />
          <Orb color={mom ? '#f2dfb6' : '#ffaf1d'} r={0.12} x={k * 0.345} y={0.35} h={0.2} d={0.32} />
          <Orb color={orange} r={0.15} x={k * 0.19} y={0.065} z={0.11} h={0.065} d={0.18} />
        </group>
      ))}
      {mom && (
        <>
          <Orb color={red} y={1.09} z={0.18} r={0.27} h={0.11} />
          <Orb color={yellow} y={1.2} z={0.18} r={0.05} />
        </>
      )}
    </group>
  );
}

function Toy({ index }: { index: number }) {
  if (index === 1) return <Duck />;
  if (index === 2)
    return (
      <>
        <mesh position-y={1.44} castShadow>
          <torusGeometry args={[1.42, 0.16, 12, 48]} />
          <meshStandardMaterial color={yellow} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => (
          <Orb key={i} x={Math.sin(i * 0.628) * 1.42} y={1.44 + Math.cos(i * 0.628) * 1.42} r={0.175} color={white} />
        ))}
      </>
    );
  return (
    <group position-y={0.82}>
      <Orb color={red} r={0.46} h={0.49} x={-0.13} tilt={0.18} />
      <Orb color={red} r={0.46} h={0.49} x={0.13} tilt={-0.18} />
      <Orb color="#844226" r={0.05} h={0.25} y={0.52} tilt={-0.21} />
      <Orb color="#45bb38" r={0.24} h={0.1} d={0.13} y={0.62} x={-0.19} tilt={-0.5} />
      <Orb color="#ffe4d5" r={0.067} h={0.115} d={0.038} x={-0.31} y={0.19} z={0.39} tilt={-0.42} />
    </group>
  );
}

function Pad({ index }: { index: number }) {
  if (index === 1)
    return (
      <group rotation-y={0.5}>
        <Duck mom />
      </group>
    );
  if (index === 2)
    return (
      <>
        <Orb color={white} y={1.31} r={0.61} h={1.28} />
        <Orb color={red} y={2.25} r={0.5} h={0.77} />
        <Orb color="#144578" r={0.33} d={0.11} y={1.5} z={0.54} />
        <Orb color="#41dfff" r={0.24} d={0.09} y={1.5} z={0.6} />
        {[-1, 1].map((k) => (
          <Orb key={k} color={red} r={0.28} h={0.73} x={k * 0.58} y={0.66} tilt={k * -0.4} />
        ))}
      </>
    );
  return (
    <>
      <Orb color={white} r={0.58} h={0.68} y={0.42} />
      <Orb color={red} r={1.38} h={0.54} y={0.92} />
      <Orb color={white} r={0.32} h={0.08} y={1.42} />
      {Array.from({ length: 8 }, (_, i) => (
        <Orb
          key={i}
          color={white}
          r={0.21}
          h={0.098}
          x={0.98 * Math.sin((i * Math.PI) / 4)}
          z={0.98 * Math.cos((i * Math.PI) / 4)}
          y={1.28}
        />
      ))}
    </>
  );
}

function Goal({ index, i }: { index: number; i: number }) {
  const ref = useRef<T.Group>(null);
  const found = useJourney((s) => s.found);
  const won = useJourney((s) => s.won);
  const def = ISLANDS[index];
  const [x, z] = def.stops[i];
  const taken = found.includes(i);
  useGameFrame((_, dt) => {
    const g = ref.current;
    if (!g || dt === 0) return;
    if (taken && index === 1) {
      const rank = found.indexOf(i);
      const leader = [...players.values()].find((p) => !p.bot && !p.asleep);
      if (!leader) return;
      const tx = won ? def.pad[0] + 2 : leader.position.x - CX;
      const tz = won ? def.pad[1] + (rank - 1) * 1.3 : leader.position.z;
      const dx = tx - g.position.x,
        dz = tz - g.position.z,
        dist = Math.hypot(dx, dz);
      const speed = Math.min(11, Math.max(0, dist - (won ? 0 : 1.55 + rank * 1.1)) * 4);
      if (dist > 0.15) {
        g.position.x += (speed * dt * dx) / dist;
        g.position.z += (speed * dt * dz) / dist;
        g.rotation.y = Math.atan2(dx, dz);
      }
      g.position.y = Math.abs(Math.sin(gameClock.time * 10 + i)) * speed * 0.024;
      g.rotation.z = Math.sin(gameClock.time * 10 + i) * 0.1;
    } else {
      g.position.set(x, index === 2 ? 0 : 0.1 + Math.sin(gameClock.time * 3 + i) * 0.1, z);
      g.rotation.y = index === 2 ? (i === 1 ? 0.98 : 0) : Math.sin(gameClock.time * 2 + i) * 0.35;
    }
  });
  if (taken && index !== 1) return null;
  return (
    <group ref={ref} position={[x, 0, z]}>
      <Toy index={index} />
    </group>
  );
}

// Follow a winding line of gold beads. Each child has their own line, including in split view.
function Breadcrumbs({ slot, index }: { slot: number; index: number }) {
  const dots = useRef<T.Group>(null);
  useGameFrame(() => {
    const p = players.get(slot),
      group = dots.current;
    if (!group) return;
    const { won, found, party, passport } = useJourney.getState();
    const info = useGame.getState().players.find((a) => a.slot === slot);
    group.visible = !!p && !p.bot && !p.asleep && (!won || (party && !passport.bonus.includes(index))) && !info?.picking;
    if (!p || !group.visible) return;
    const def = ISLANDS[index];
    const [x, z] = party ? BONUS : (def.stops.find((_, i) => !found.includes(i)) ?? def.pad);
    const dx = x - (p.position.x - CX),
      dz = z - p.position.z;
    const dist = Math.hypot(dx, dz);
    const n = Math.max(1, Math.min(16, Math.floor(dist / 0.61)));
    group.children.forEach((dot, i) => {
      dot.visible = i < n;
      if (i >= n) return;
      const a = i / n;
      dot.position.set(x - dx * a, 0.09, z - dz * a);
      dot.scale.setScalar(0.106 + Math.sin(gameClock.time * 6 + i * 0.77) * 0.036);
    });
  });
  return (
    <group ref={dots}>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color={i % 2 ? '#ff9b16' : '#fffdf3'} />
        </mesh>
      ))}
    </group>
  );
}

function Marker({ index }: { index: number }) {
  const ref = useRef<T.Group>(null);
  const { found, won, party, passport } = useJourney();
  const picking = useGame((s) => s.players.every((p) => p.picking || p.bot));
  const def = ISLANDS[index];
  const goal = def.stops.find((_, i) => !found.includes(i));
  const [x, z] = party ? BONUS : (goal ?? def.pad);
  const h = party ? 1.75 : goal ? [2.28, 1.9, 3.55][index] : [2, 3.65, 3.64][index];
  useGameFrame(() => {
    if (ref.current) ref.current.position.y = h + Math.sin(gameClock.time * 4) * 0.13;
  });
  if ((won && (!party || passport.bonus.includes(index))) || picking) return null;
  return (
    <group position={[x, 0, z]}>
      {party && (
        <mesh rotation-x={-Math.PI / 2} position-y={0.019}>
          <circleGeometry args={[1.3, 48]} />
          <meshBasicMaterial color={yellow} />
        </mesh>
      )}
      <mesh rotation-x={-Math.PI / 2} position-y={0.027}>
        <ringGeometry args={[1.21, 1.33, 48]} />
        <meshBasicMaterial color="#fffced" />
      </mesh>
      <group ref={ref} position-y={h}>
        {[-1, 1].map((k) => (
          <group key={k} rotation-z={0.66 * k} position-x={-0.17 * k}>
            <mesh>
              <capsuleGeometry args={[0.159, 0.46, 6, 12]} />
              <meshBasicMaterial color="#fffef0" />
            </mesh>
            <mesh position-z={0.085}>
              <capsuleGeometry args={[0.105, 0.46, 6, 12]} />
              <meshBasicMaterial color="#ff7022" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function blast(x: number, z: number, radius: number) {
  ring([x, 0.22, z], { radius, color: '#fff5aa', duration: 0.49 });
  props.forEach((prop) => {
    const b = prop.getBody();
    if (!b || !prop.enabled || prop.heldBy !== null) return;
    const t = b.translation(),
      dx = t.x - x,
      dz = t.z - z;
    if (Math.hypot(dx, dz) > radius) return;
    const a = prop.id * 2.4;
    b.setLinvel({ x: dx * 1.55 + Math.sin(a) * 4, y: 7 + (prop.id % 6), z: dz * 1.55 + Math.cos(a) * 4 }, true);
    b.setAngvel({ x: 3, y: Math.sin(a) * 4, z: 6 }, true);
  });
}

function collect(p: PlayerRuntime, index: number, i: number) {
  const journey = useJourney.getState();
  if (!journey.find(i)) return;
  const t = p.position;
  if (index === 0) {
    p.feed();
    playChomp(t);
  }
  if (index === 1) playSqueak(t);
  if (index === 2) p.powerUp('chili');
  playXylo(journey.found.length * 2, t);
  emit('star', [t.x, 1, t.z], { count: 17, color: [yellow, white], speed: 3, up: 5 });
}

function Activities({ index }: { index: number }) {
  const [shower, setShower] = useState(0);
  const nextShower = useRef(0);
  const lastNoise = useRef(new Map<number, number>());
  const launch = useRef(new Map<number, number>());
  const impact = useRef(0);
  const showMap = useRef(0);
  useGameFrame((_, dt) => {
    const state = useGame.getState();
    if (!dt || state.phase !== 'play' || finaleOn()) return;
    const def = ISLANDS[index];
    const now = gameClock.time;
    const [lx, lz] = def.landing;
    if (impact.current && now >= impact.current) {
      impact.current = 0;
      blast(CX + lx, lz, 5);
      burstConfetti([CX + lx, 1, lz], 68);
      playBounce();
    }
    if (showMap.current && now >= showMap.current) {
      showMap.current = 0;
      useJourney.getState().startParty();
      state.setMapOpen(true);
    }
    for (const p of players.values()) {
      const { x, y, z } = p.position;
      const dx = x - CX;
      if (Math.hypot(dx, z) > EDGE + 0.55) {
        p.getBody()?.setTranslation({ x: CX + dx * 0.78, y: 1.5, z: z * 0.78 }, true);
        p.getBody()?.setLinvel({ x: -dx * 0.45, y: 4, z: -z * 0.45 }, true);
        playSplash(p.position);
        continue;
      }
      if (p.bot || p.asleep || state.players.find((info) => info.slot === p.slot)?.picking) continue;
      if (p.noiseAt > 0 && lastNoise.current.get(p.slot) !== p.noiseAt) {
        lastNoise.current.set(p.slot, p.noiseAt);
        blast(x, z, 5.6);
        const j = useJourney.getState();
        if (j.party && now > nextShower.current && Math.hypot(dx - BONUS[0], z - BONUS[1]) < 3.6) {
          nextShower.current = now + 4;
          j.surprise();
          setShower((n) => n + 1);
          burstConfetti([x, 2, z], 52);
          playFanfare();
        }
      }
      if (y > 3 || p.isLaunched()) continue;
      def.stops.forEach(([tx, tz], i) => {
        if (Math.hypot(dx - tx, z - tz) < 1.36) collect(p, index, i);
      });
      const journey = useJourney.getState();
      if (now < (launch.current.get(p.slot) ?? 0) || Math.hypot(dx - def.pad[0], z - def.pad[1]) > 1.82) continue;
      const ready = journey.found.length === def.stops.length;
      launch.current.set(p.slot, now + 2.2);
      if (index === 1) {
        playSqueak(p.position);
        if (!ready) continue;
        players.forEach((k) => {
          if (!k.asleep) k.hop(11);
        });
        blast(x, z, 7);
        playSplash(p.position);
      } else {
        const apex = index === 0 ? 6 : 9;
        if (ready && index === 0) p.powerUp('giant');
        p.launchTo(new T.Vector3(CX + lx, 0, lz), apex);
        impact.current = now + (index === 0 ? 1.26 : 1.61);
      }
      if (journey.win()) {
        playFanfare();
        burstConfetti([x, 1.5, z], 65);
        showMap.current = now + 3.45;
      }
    }
  });
  if (!shower) return null;
  // A fresh shower replaces the previous toys, bounding the number of active bodies.
  return (
    <group key={shower}>
      {Array.from({ length: 14 }, (_, i) => (
        <Prop
          key={i}
          kind={index === 0 ? 'melon' : index === 1 ? 'duck' : 'beachball'}
          splatty={index === 0}
          position={[CX + Math.cos(i * 2.4) * 3.2, 5 + i * 0.68, -7 + Math.sin(i * 2.4) * 2.2]}
          velocity={[Math.cos(i * 2.4) * 3.3, 1, 3 + (i % 5)]}
        />
      ))}
    </group>
  );
}

function Toys({ index }: { index: number }) {
  const [x, z] = ISLANDS[index].landing;
  if (index === 1)
    return (
      <>
        {[-1, 0, 1].map((i) => (
          <Prop key={i} kind="beachball" position={[CX - 5 + i * 1.85, 0.8, 4.7]} />
        ))}
        <Prop kind="duck" position={[CX + 5, 0.4, 6]} />
        <Prop kind="melon" splatty position={[CX + 4, 0.5, 6]} />
      </>
    );
  return (
    <>
      {Array.from({ length: 10 }, (_, i) => {
        const row = Math.floor((Math.sqrt(8 * i + 1) - 1) / 2);
        const offset = i - (row * (row + 1)) / 2 - row / 2;
        return (
          <Prop
            key={i}
            kind={index === 0 ? 'hay' : 'pin'}
            position={[
              CX + x + offset * (index === 0 ? 1.28 : 0.92),
              index === 0 ? 0.57 + (3 - row) * 1.105 : 0.44,
              z + (index === 0 ? 0 : row * 0.94)
            ]}
          />
        );
      })}
      <Prop kind={index === 0 ? 'ball' : 'bowling'} position={[CX + 3.6, 0.55, 5.6]} />
      <Prop kind={index === 0 ? 'melon' : 'soccer'} splatty={index === 0} position={[CX + 5.4, 0.58, 5.2]} />
      <Prop kind="beachball" position={[CX - 6.4, 0.86, 5.6]} />
    </>
  );
}

export function Island({ index }: { index: number }) {
  const def = ISLANDS[index];
  const slots = useGame((s) => s.players);
  return (
    <>
      <group position-x={CX}>
        <Scenery index={index} />
        {def.stops.map((_, i) => (
          <Goal key={i} index={index} i={i} />
        ))}
        <group position={[def.pad[0], 0, def.pad[1]]}>
          <Pad index={index} />
        </group>
        <Marker index={index} />
        {slots.map((p) => (
          <Breadcrumbs key={p.slot} slot={p.slot} index={index} />
        ))}
      </group>
      <RigidBody type="fixed" colliders={false} position={[CX, 0, 0]}>
        <CylinderCollider args={[0.55, 14.48]} position={[0, -0.55, 0]} />
        <CylinderCollider args={[2, 1.8]} position={[0, 2, -11.35]} />
        {Array.from({ length: 32 }, (_, i) => {
          const a = (i * Math.PI) / 16;
          return (
            <CuboidCollider
              key={i}
              args={[1.38, 1.1, 0.16]}
              position={[Math.sin(a) * 12.73, 1, Math.cos(a) * 12.73]}
              rotation={[0, a, 0]}
              restitution={0.71}
            />
          );
        })}
      </RigidBody>
      <Toys index={index} />
      <Activities index={index} />
    </>
  );
}
