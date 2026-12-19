import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playAnimalNoise, playBoing, playSplash, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { recordPlay } from '../playStats';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { Model } from '../village/market-models';
import { mallard } from '../village/playtime-models';
import { inPond } from '../village/talent-ground';

const real = (p: PlayerRuntime) =>
  !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
const colours = ['#ff5785', '#ff9e38', '#ffe350', '#73efac', '#68ddff', '#b98aff'];
const mix = new T.Object3D();

// A little rubber duck shows the trick by tipping onto its belly. A real flop
// in the pond makes it grow a crown and start its own rainbow fountain.
function RoyalSplash() {
  const duck = useMemo(() => mallard(true), []);
  const bird = useRef<T.Mesh>(null),
    drops = useRef<T.InstancedMesh>(null);
  const state = useRef({ until: -1, next: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !bird.current || !drops.current) return;
    const now = gameClock.time,
      s = state.current;
    let near = false;
    for (const p of players.values()) {
      if (!real(p)) continue;
      const { x, y, z } = p.position;
      if (Math.hypot(x + 12, z - 16) > 11) continue;
      near = true;
      if (now < s.until || y > 1.45 || !inPond(x, z) || p.isLaunched() || p.ridingOn != null || p.grabbedBy != null) continue;
      if (!getInput(p.source as SourceId).pressed.flop) continue;
      s.until = now + 5;
      s.next = now;
      recordPlay('Geheim · Koningsplons', 'find');
      playSplash(p.position);
      ring([x, 0.2, z], { color: '#fffcec', radius: 4, duration: 0.64 });
      playAnimalNoise('duck', [-12, 1, 13.4]);
    }
    const active = s.until > now;
    const t = 5 - (s.until - now);
    const node = bird.current;
    node.visible = near || active;
    drops.current.visible = active;
    if (!node.visible) return;
    const show = active ? Math.min(1, t * 2, (5 - t) * 1.6) : 0;
    const bounce = Math.abs(Math.sin(now * 4));
    node.scale.setScalar(0.68 + 1.54 * show);
    node.position.y = 0.14 + show * 0.27 * bounce;
    node.rotation.z = 0.1 * Math.sin(now * 3) + show * 0.18 * Math.sin(t * 7);
    const dive = Math.max(0, Math.sin(now * 1.63)) ** 6;
    node.rotation.x = active ? 0 : dive * 1.32;
    node.rotation.y = active ? 0.46 * Math.sin(t * 5) : 0.43 * Math.sin(now * 1.8);
    if (!active) return;
    for (let i = 0; i < 60; i++) {
      const lane = i % 6;
      const u = (t * 1.05 + Math.floor(i / 6) * 0.1) % 1;
      const reach = (lane < 3 ? -1 : 1) * (2.6 + Math.abs(lane - 2.5) * 0.8);
      mix.position.set(reach * u, 3.13 * show * (1 - u) + (11 + (lane % 3)) * u * (1 - u) * show, 1.52 * u);
      mix.scale.setScalar(0.092 + 0.04 * Math.sin(u * Math.PI));
      mix.rotation.set(0, 0, 0);
      mix.updateMatrix();
      drops.current.setMatrixAt(i, mix.matrix);
    }
    drops.current.instanceMatrix.needsUpdate = true;
    if (t > 0.4 && now >= s.next) {
      s.next = now + 0.65;
      playXylo(Math.floor(t * 1.5) % 7, [-12, 1, 13.4], 0.43);
    }
  });
  return (
    <group position={[-12, 0, 13.4]}>
      <mesh ref={bird} name="Badeend met kroon" visible={false} geometry={duck}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <instancedMesh
        ref={drops}
        name="Koningsplons"
        visible={false}
        frustumCulled={false}
        args={[undefined, undefined, 60]}
        onUpdate={(mesh) => {
          for (let i = 0; i < 60; i++) mesh.setColorAt(i, new T.Color(colours[i % 6]));
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }}
      >
        <sphereGeometry args={[1, 7, 5]} />
        <meshBasicMaterial />
      </instancedMesh>
    </group>
  );
}
function popcorn() {
  const m = new Model();
  m.oval('#ffbd42', [0, 0, 0], [0.18, 0.16, 0.17]);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    m.oval(i % 2 ? '#fff5b9' : '#fffbe8', [0.16 * Math.sin(a), (0.13 * i) % 0.21, 0.16 * Math.cos(a)], [0.18, 0.19, 0.18]);
  }
  return m.finish();
}

// Calling already starts a three-second fox dance. Jump with the foxes
// while the kernel is bouncing to share the surprise across both screens.
function FirePop() {
  const puff = useMemo(popcorn, []);
  const kernel = useRef<T.Mesh>(null);
  const rain = useRef<T.InstancedMesh>(null);
  const state = useRef({ dance: -1, until: -1, next: 0 });
  useGameFrame((_, dt) => {
    if (!dt || !kernel.current || !rain.current) return;
    const now = gameClock.time,
      s = state.current;
    let jumped = false;
    for (const p of players.values()) {
      if (!real(p) || !canBoard(p) || Math.hypot(p.position.x - 28, p.position.z - 24) > 9) continue;
      const input = getInput(p.source as SourceId).pressed;
      if (input.noise) s.dance = now + 3;
      if (input.jump) jumped = true;
    }
    if (s.dance > now && jumped && now > s.until) {
      s.until = now + 4;
      s.dance = -1;
      s.next = now;
      recordPlay('Geheim · Popcornregen', 'find');
      emit('star', [28, 2, 24], { up: 5, count: 16, speed: 3, color: ['#ffc32b', '#fff7ad'] });
    }
    kernel.current.visible = now < s.dance && now > s.until;
    kernel.current.position.y = 2.6 + Math.max(0, Math.sin(now * 9)) * 0.97;
    kernel.current.rotation.z = now * 4;
    rain.current.visible = s.until > now;
    if (!rain.current.visible) return;
    const t = 4 - (s.until - now);
    if (now >= s.next && t < 2.3) {
      s.next = now + 0.32;
      playBoing([28, 2, 24], 1.2 + 0.65 * t);
    }
    for (let i = 0; i < 28; i++) {
      const u = T.MathUtils.clamp((t - i * 0.084) / 1.53, 0, 1);
      const a = i * 2.4,
        r = (2.7 + (i % 6) * 0.59) * u;
      mix.position.set(r * Math.sin(a), 2.24 * (1 - u) + (13 + (i % 5)) * u * (1 - u), r * Math.cos(a));
      mix.rotation.set(u * 8, a, u * 11);
      mix.scale.setScalar(Math.min(1, u * 7, (1 - u) * 6));
      mix.updateMatrix();
      rain.current.setMatrixAt(i, mix.matrix);
    }
    rain.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group position={[28, 0, 24]}>
      <mesh ref={kernel} visible={false} scale={[0.29, 0.38, 0.29]}>
        <sphereGeometry args={[1, 10, 7]} />
        <meshLambertMaterial color="#ffad13" />
      </mesh>
      <instancedMesh name="Popcornregen" visible={false} ref={rain} frustumCulled={false} args={[puff, undefined, 28]}>
        <meshLambertMaterial vertexColors />
      </instancedMesh>
    </group>
  );
}
export function ParkSecrets({ id }: { id: number }) {
  return id === -9 ? <FirePop /> : id === -1 ? <RoyalSplash /> : null;
}
