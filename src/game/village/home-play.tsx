import { Bedrooms } from './Bedrooms';
import { stageX, stageZ, buttonZ, spots, nearestSpot } from './home-spots';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playClack, playTwinkle, playXylo, playCheep, playBoing, playToot, playBell, playRustle } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { emit, ring } from '../fx';
import { bumperSeat } from '../play/bumper-seat';
import { zone } from '../worldspace';
import { petMode, selectedPet, waitPose } from '../play/companion-state';
import { daycarePose } from '../play/daycare-layout';
import { canBoard, debugInfo, players, type PlayerRuntime } from '../runtime';
import { saveJson } from '../storage';
import { useGame } from '../store';
import { discover, useBook } from './book';
import * as art from './home-art';
import { BED_X, heart } from './house-art';
import { homeKey, restore, useHome, type Home } from './home-state';

useBook.subscribe((b, prev) => {
  if (b.personal !== prev.personal && !b.found.length) useHome.setState(restore());
});
function save(patch: Partial<Home>) {
  useHome.setState(patch);
  debugInfo.home = useHome.getState();
  saveJson(homeKey, useHome.getState());
}
const colours = ['#ffda56', '#fffed7', '#ff647f', '#4deed2'];

function Spot({ i }: { i: number }) {
  const pad = useMemo(() => art.pad(i < 2 ? 0 : i - 1), [i]);
  const [x, z] = spots[i];
  const sign = useMemo(art.callSign, []);
  const prompt = useRef<T.Mesh>(null);
  const next = useRef(0);
  useGameFrame((_, dt) => {
    const now = gameNow();
    if (!dt || !prompt.current) return;
    const icon = prompt.current;
    icon.visible = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || p.position.y > 2.65 || Math.hypot(p.position.x - x, p.position.z - z) > 2.05) continue;
      if (now - p.noiseAt > 1400 && Math.hypot(p.velocity.x, p.velocity.z) < 1.9 && nearestSpot(p) === i && canBoard(p)) {
        icon.visible = true;
        icon.position.y = 2.3 + 0.107 * Math.sin(now * 0.004);
        if (next.current < now) {
          next.current = now + 1450;
          ring([x, 0.32, z], { radius: 1.55, duration: 1, color: i === 2 ? '#ff8aac' : '#ffce17' });
        }
        break;
      }
    }
  });
  return (
    <>
      <mesh position={[x, -0.08, z]} geometry={pad} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={prompt} visible={false} geometry={sign} position={[x + 0.63, 2.3, z]} rotation={[-0.59, 0.04, 0.16]}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </>
  );
}

function Piece({ i, choice }: { i: number; choice: number }) {
  const model = useMemo(() => art.furnishing(choice), [choice]);
  const mesh = useRef<T.Mesh>(null);
  const age = useRef(0);
  const lastJump = useRef(new WeakMap<PlayerRuntime, number>());
  const touched = useRef(-Infinity);
  useEffect(() => () => model.dispose(), [model]);
  useGameFrame((_, dt) => {
    if (!mesh.current || !dt) return;
    age.current = Math.min(1, age.current + dt * 2.7);
    const now = gameNow();
    let overlap = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || p.position.y > 1.75 || Math.hypot(p.position.x - x, p.position.z - z + 0.475) > 1.05) continue;
      overlap = true;
      if (!p.grounded || !p.jumpedAt || now - p.jumpedAt > 1350 || lastJump.current.get(p) === p.jumpedAt || !canBoard(p)) continue;
      lastJump.current.set(p, p.jumpedAt);
      touched.current = now;
      if (choice === 1) {
        playBoing(p.position);
        p.hop(8.7);
      }
      if (choice === 2) playBell(p.position);
      if (choice === 3) playRustle(p.position);
      if (choice === 4) playToot(p.position);
      emit(choice === 1 ? 'feather' : choice === 2 ? 'heart' : choice === 3 ? 'confetti' : 'puff', p.position, {
        count: 14,
        color: choice === 4 ? '#fff' : colours,
        up: 3.64,
        speed: 2.08,
        life: 1.36
      });
    }
    const since = (now - touched.current) * 0.001;
    const m = mesh.current;
    m.rotation.z = since < 0.8 ? 0.22 * Math.sin(16 * since) * (1 - since / 0.8) : 0;
    const scale = 1 - Math.pow(1 - age.current, 2) * Math.cos(age.current * 7);
    m.scale.x = m.scale.z = scale;
    // Compress like a plush when a child walks on top. Never block their path.
    m.scale.y += ((overlap ? 0.2 : 1) * scale - m.scale.y) * (1 - Math.exp(-14 * dt));
  });
  const [x, z] = spots[i];
  return (
    <mesh ref={mesh} position={[x, 0, z - 0.475]} rotation-y={i === 0 ? 0.37 : -0.37} geometry={model} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

// The house is streamed out on a solo trip to the fair. Keep the same
// friend mounted across neighbourhoods, just like drawings and dinosaurs.
export function HomeFriends({ anchor }: { anchor: number }) {
  const pets = useHome(s => s.pets);
  return <>{pets.map((kind, slot) => kind > 0
    ? <Pet key={slot} slot={slot} kind={kind} anchor={anchor} /> : null)}</>;
}

function Pet({ slot, kind, anchor }: { slot: number; kind: number; anchor: number }) {
  const origin = zone(anchor);
  const model = useMemo(() => art.friend(kind, slot), [kind, slot]);
  const mesh = useRef<T.Mesh>(null);
  const voice = useRef(0);
  useEffect(() => () => model.dispose(), [model]);
  useGameFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !dt) return;
    const mode = petMode(slot);
    const pos = m.position;
    const t = gameNow();
    const selected = mode !== 'follow' && selectedPet(slot)?.startsWith('home:');
    m.userData.mode = mode;
    m.userData.action = null;
    // The small basket friend can ride alongside a drawing or dinosaur.
    const seat = mode === 'follow' ? bumperSeat(slot, 1) : undefined;
    m.scale.setScalar(seat ? .62 : 1);
    if (seat) {
      pos.copy(seat);
      m.rotation.set(0, seat.yaw, 0);
      m.userData.action = 'bumper';
      return;
    }
    if (selected && mode === 'wait') {
      const pose = waitPose(slot, anchor, pos, m.rotation.y);
      pos.set(pose.x, pose.y, pose.z);
      m.rotation.set(0, pose.yaw, .036 * Math.sin(t * .003 + slot), 'XYZ');
      return;
    }
    if (selected && mode === 'daycare') {
      const pose = daycarePose(slot, gameClock.time);
      const wave = gameClock.time + slot;
      const bow = pose.action === 'eat' || pose.action === 'drink';
      const bounce = pose.action === 'play' ? .42 : pose.action === 'walk' ? .16 : 0;
      const pitch = bow ? .49 + .19 * Math.sin(wave * (pose.action === 'eat' ? 8 : 5)) : 0;
      const tilt = pose.action === 'rest' ? -.42 : bounce * .47 * Math.sin(wave * 6);
      pos.set(pose.x - origin.x, pose.y + bounce * Math.abs(Math.sin(wave * 7)), pose.z - origin.z);
      m.rotation.set(pitch, pose.yaw, tilt, 'YXZ');
      m.userData.action = pose.action;
      return;
    }
    // While a drawing or dinosaur is away, the little friend naps at home.
    const p = mode === 'follow' ? players.get(slot) : undefined;
    const active = p && !p.asleep && !p.bot && !useGame.getState().players.find((q) => q.slot === slot)?.picking ? p : null;
    if (active) {
      const dx = active.position.x - pos.x,
        dz = active.position.z - pos.z;
      const d = Math.hypot(dx, dz);
      const moving = d > 1.31;
      // Hop along behind without pushing, pinning or blocking a sibling.
      if (d > 22) pos.set(active.position.x - 1, active.position.y, active.position.z + 0.7);
      else if (moving) {
        const step = ((d - 1.28) * (1 - Math.exp(-5 * dt))) / d;
        pos.x += dx * step;
        pos.z += dz * step;
      }
      const chirped = active.noiseAt > 0 && t - active.noiseAt < 670;
      const hopped = active.jumpedAt > 0 && t - active.jumpedAt < 630;
      const bounce = chirped || hopped ? 0.713 : moving ? 0.317 : 0.036;
      const y = Math.max(0.107, active.position.y - 0.59) + bounce * Math.abs(Math.sin(t * 0.01 + slot));
      pos.y += (y - pos.y) * (1 - Math.exp(-10 * dt));
      if (chirped && active.noiseAt !== voice.current) {
        voice.current = active.noiseAt;
        emit('heart', pos, { count: 3, color: PLAYER_COLORS[slot], up: 2.5, speed: 0.7, life: 1.3 });
      }
      m.rotation.set(0, moving ? Math.atan2(dx, dz) : 0.17 * Math.sin(t * 0.004), 0.127 * Math.sin(t * 0.008), 'XYZ');
    } else {
      pos.set(BED_X[slot] - 0.84 - origin.x, 0.93 + 0.021 * Math.sin(t * 0.003), -15.31 - origin.z);
      m.rotation.set(0, 0.29, -0.6, 'XYZ');
    }
  });
  return (
    <mesh name={'Huisvriend ' + slot} position={[-10 - origin.x, 0.22, -12 - origin.z]} geometry={model} ref={mesh} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Treehouse({ stage }: { stage: number }) {
  const model = useMemo(() => art.hut(stage), [stage]);
  const mesh = useRef<T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>>(null);
  useEffect(() => () => model.dispose(), [model]);
  useGameFrame((_, dt) => {
    const m = mesh.current;
    if (!m || !dt) return;
    let hidden = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || Math.abs(p.position.x - stageX) > 3.6) continue;
      const dz = p.position.z - stageZ;
      if (dz < -1.6 || (dz < 1.95 && p.position.y < 2.66)) {
        hidden = true;
        break;
      }
    }
    const mat = m.material;
    mat.opacity = T.MathUtils.clamp(mat.opacity + dt * (hidden ? -5 : 5), 0.16, 1);
    const translucent = mat.opacity < 1;
    if (mat.transparent !== translucent) {
      mat.transparent = translucent;
      mat.depthWrite = !mat.transparent;
      mat.needsUpdate = true;
    }
  });
  return (
    <>
      <mesh ref={mesh} geometry={model} position={[stageX, 0, stageZ]} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {stage >= 2 && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider position={[stageX, 2.585, stageZ]} args={[2.505, 0.136, 1.78]} />
        </RigidBody>
      )}
    </>
  );
}

function build(p: PlayerRuntime) {
  const stage = useHome.getState().stage;
  if (stage < 3) {
    save({ stage: stage + 1 });
    playClack(p.position);
    playXylo([0, 2, 5][stage], p.position);
    emit('chunk', [stageX, 1.7 + stage, stageZ], { count: 17, color: ['#ffc96c', '#ec9366'], up: 4, spread: 1.54, speed: 2.24 });
    if (stage < 2) return;
    emit('star', [stageX, 5.2, stageZ], { count: 34, color: colours, life: 2, speed: 4, up: 5 });
    // Celebrate with every child at the workbench, even if they just watched.
    for (const kid of useGame.getState().players) {
      const other = players.get(kid.slot);
      if (other && !kid.bot && !kid.picking && !kid.asleep && Math.hypot(other.position.x - stageX, other.position.z - buttonZ) < 4.4)
        discover('treehouse', kid.slot);
    }
  } else {
    discover('treehouse', p.slot);
    p.launchTo(new T.Vector3(stageX + (p.slot % 2 ? 0.91 : -0.91), 2.72, stageZ + (p.slot < 2 ? 0.83 : -0.39)), 5.69);
  }
}

function adopt(p: PlayerRuntime, px: number, pz: number) {
  const pets = [...useHome.getState().pets];
  // Cycle through all three companions and the option to leave them at home.
  pets[p.slot] = (pets[p.slot] + 1) % 4;
  save({ pets });
  playCheep(p.position);
  if (pets[p.slot]) discover('adopt', p.slot);
  emit('heart', [px, 0.72, pz], { count: 11, color: [PLAYER_COLORS[p.slot], '#ff6890', '#fff'], up: 3, speed: 1.65 });
}

export function HomePlay() {
  const home = useHome();
  const badge = useMemo(heart, []);
  const love = useRef<T.Mesh>(null);
  const heard = useRef(new WeakMap<PlayerRuntime, number>());
  useEffect(() => {
    debugInfo.home = home;
    return () => {
      delete debugInfo.home;
    };
  }, [home]);
  useGameFrame((_, dt) => {
    if (!dt || useGame.getState().phase !== 'play') return;
    const now = gameNow();
    if (love.current) love.current.position.y = 0.69 + 0.09 * Math.sin(now * 0.004);
    for (const kid of useGame.getState().players) {
      const p = players.get(kid.slot);
      if (!p || kid.bot || kid.picking || kid.asleep || !p.noiseAt || now - p.noiseAt > 130 || p.noiseAt === heard.current.get(p))
        continue;
      heard.current.set(p, p.noiseAt);
      if (!canBoard(p)) continue;
      const { x, y, z } = p.position;
      const state = useHome.getState();
      if (state.stage === 3 && y > 2.82 && Math.abs(x - stageX) < 2.78 && Math.abs(z - stageZ) < 2) {
        emit('feather', p.position, { color: colours, count: 34, up: 6, speed: 3.34, life: 2 });
        playTwinkle(p.position);
        discover('treehouse', p.slot);
        p.launchTo(new T.Vector3(-24, 0, -8), 6.31);
        continue;
      }
      if (y > 2.53) continue;
      const nearest = nearestSpot(p);
      if (nearest < 0) continue;
      if (nearest === 3) {
        build(p);
        continue;
      }
      const [px, pz] = spots[nearest];
      if (nearest === 2) {
        adopt(p, px, pz);
      } else {
        const pieces = [...state.pieces];
        pieces[nearest] = (pieces[nearest] + 1) % 5;
        save({ pieces });
        playXylo(pieces[nearest] + nearest * 2, p.position);
        emit('star', [px, 0.88, pz], { count: 14, color: colours, up: 3.82, speed: 2.65 });
      }
    }
  });
  return (
    <>
      {spots.map((_, i) => (
        <Spot key={i} i={i} />
      ))}
      <mesh ref={love} geometry={badge} position={[-10, 0.7, -12]} scale={1.2}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {home.pieces.map((choice, i) => (choice > 0 ? <Piece key={i + '-' + choice} i={i} choice={choice} /> : null))}
      <Treehouse stage={home.stage} />
      <Bedrooms adopt={adopt} />
    </>
  );
}
