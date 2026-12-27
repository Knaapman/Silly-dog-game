import {newTrip,takingGrandpa} from './grandpa-ride';
import { WindowLights } from '../night/Decorations';
import { nearestSpot } from './home-spots';
import { freshLaundry } from '../player/foam';
import { HomePlay } from './home-play';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as T from 'three';
import { playGiggle, playSnore, playSpin, playSplash, playTwinkle, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { emit, ring } from '../fx';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { loadJson, saveJson } from '../storage';
import { useGame } from '../store';
import { Prop } from '../world/Prop';
import { discover, finds, useBook } from './book';
import * as art from './house-art';

const BED_KEY = 'quilt:v1';
const landing = new T.Vector3(-10, 3.35, -6.03);
const grandpa = new T.Vector3(-16, 1.52, -10);

function readThemes() {
  const saved = loadJson<unknown>(BED_KEY);
  return art.BED_X.map((_, slot) => {
    const choice = Array.isArray(saved) ? saved[slot] : undefined;
    return Number.isInteger(choice) && choice >= 0 && choice < art.THEMES.length ? choice : slot;
  });
}

function Bed({ slot, theme }: { slot: number; theme: number }) {
  const geometry = useMemo(() => art.bed(slot, theme), [slot, theme]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh position={[art.BED_X[slot], 0, -15.5]} geometry={geometry} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Shelf({ slot, theme }: { slot: number; theme: number }) {
  const finds = useBook((s) => s.personal[slot]);
  const geometry = useMemo(() => art.nook(theme, art.displayToys(finds, theme)), [finds, theme]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh name={'Speelgoed ' + slot} position-x={art.BED_X[slot]} geometry={geometry} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Trophies() {
  const n = useBook((s) => s.found.length);
  const geometry = useMemo(() => art.trophyShelf(n, finds.length), [n]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function fade(mat: T.Material, alpha: number) {
  const transparent = alpha < 1;
  if (mat.transparent !== transparent) {
    mat.transparent = transparent;
    mat.depthWrite = !transparent;
    mat.needsUpdate = true;
  }
  mat.opacity = alpha;
}

/** Let children see their animal behind tall objects, especially the two outside beds. */
function Furniture({ model, x, z, children }: { model: () => T.BufferGeometry; x: number; z: number; children: ReactNode }) {
  const root = useRef<T.Group>(null);
  const geometry = useMemo(model, [model]);
  const alpha = useRef(1);
  useGameFrame((_, dt) => {
    if (!dt || !root.current) return;
    let obscuring = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep) continue;
      if (p.position.z < z - 0.65 && p.position.z > z - 9 && p.position.y < 3 && Math.abs(x - p.position.x) < 2.06) obscuring = true;
    }
    const next = T.MathUtils.clamp(alpha.current + dt * (obscuring ? -6 : 6), 0.105, 1);
    if (next === alpha.current) return;
    alpha.current = next;
    root.current.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      fade(o.material, next);
    });
  });
  return (
    <group ref={root}>
      <mesh geometry={geometry} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      {children}
    </group>
  );
}

function Grandpa() {
  const model = useMemo(art.bear, []);
  const zzz = useMemo(art.napLetters, []);
  const arm = useMemo(art.bearArm, []);
  const heart = useMemo(art.heart, []);
  const paws = useRef<T.Group>(null);
  const kiss = useRef<T.Mesh>(null);
  const visits = useRef(new WeakMap<PlayerRuntime, { hugged: boolean }>());
  const hug = useRef(-Infinity);
  const trip=useMemo(newTrip,[]);
  const bear = useRef<T.Group>(null);
  const eyes = useRef<T.Group>(null);
  const snore = useRef<T.Mesh>(null);
  const alarm = useRef(-Infinity);
  const nextSnore = useRef(0);
  const stroll=useRef(-100);

  useGameFrame((_, dt) => {
    if (!dt || !bear.current || !snore.current || !eyes.current || !paws.current || !kiss.current) return;
    const game = useGame.getState();
    const t = gameClock.time;
    if(takingGrandpa(trip,bear.current,grandpa)){
      eyes.current.scale.y=1;
      kiss.current.visible=snore.current.visible=false;
      for (const arm of paws.current.children) {
        arm.rotation.x = -0.42;
        arm.rotation.z = Math.sign(arm.position.x) * (trip.phase === 'home' && arm.position.x > 0 ? 1.7 + 0.56 * Math.sin(10 * t) : 1.02);
      }
      alarm.current=t;
      return;
    }
    // A little walk outside the chair, only between visits and cart rides.
    if(t-stroll.current>42&&t-alarm.current>12&&t-trip.start>12&&t>23&&game.phase==='play'&&
      ![...players.values()].some(p=>p.position.distanceTo(grandpa)<6))stroll.current=t;
    const walking=Math.min(1,(t-stroll.current)/9);
    const step=Math.sin(Math.PI*walking);
    bear.current.position.x=grandpa.x-2.4*step*step;
    bear.current.position.z=grandpa.z+3*step;
    const age = t - alarm.current;
    const elapsed = t - hug.current;
    const awake = walking<1 || age < 6 || elapsed < 1.85;
    const squeeze = elapsed < 1.85 ? Math.sin((Math.PI * elapsed) / 1.85) : 0;
    for (const paw of paws.current.children) {
      paw.rotation.x = -0.5 - (awake ? 0.53 : 0) - 0.48 * squeeze;
      paw.rotation.z = Math.sign(paw.position.x) * (awake ? 0.68 - 1.38 * squeeze : 0.04);
    }
    const love = kiss.current;
    love.visible = squeeze > 0;
    if (love.visible) {
      love.position.y = 2.22 + 1.53 * elapsed;
      love.rotation.z = Math.sin(elapsed * 6) * 0.16;
      love.scale.setScalar(1.59 * Math.min(1, squeeze * 2.35));
    }
    const wobble = Math.sin(t * 2.35);
    const jump = awake ? Math.abs(Math.sin(age * 7.9)) * Math.exp(-2.2 * age) : 0;
    bear.current.position.y = grandpa.y - step*(.9+.08*Math.sin(10*t)) + (awake ? 0.11 + 1.35 * jump : 0.043 * wobble);
    bear.current.rotation.z = awake ? 0.07 * Math.sin(age * 6) : -0.14 - 0.035 * wobble;
    bear.current.rotation.x = 0.19 * squeeze;
    eyes.current.scale.y = awake && squeeze < 0.82 ? 1 : 0.155;
    snore.current.visible = !awake;
    snore.current.position.y = 3.12 + 0.18 * wobble;
    snore.current.rotation.z = 0.115 * wobble;
    if (game.phase !== 'play') return;
    // Each child gets the same chance to make friends with Grandpa, even if
    // someone else woke him first. The hug never freezes or grabs an animal.
    for (const p of players.values()) {
      const d = Math.hypot(p.position.x - bear.current.position.x, p.position.z - bear.current.position.z);
      if (!acting(p) || p.position.y > 3 || p.position.z > -5.3 || d > 6.2) {
        visits.current.delete(p);
        continue;
      }
      const bark = p.noiseAt > 0 && gameNow() - p.noiseAt < 120;
      const close = d < 2.78;
      const wake = close || (bark && d < 4.3 && nearestSpot(p) < 0);
      if (!wake && !awake && t > nextSnore.current) {
        nextSnore.current = t + 3.75;
        playSnore(grandpa);
      }
      if (!close) visits.current.delete(p);
      if (!wake) continue;
      let visitor = visits.current.get(p);
      if (!visitor || bark) {
        if (t - alarm.current >= 6 && elapsed >= 1.85) {
          alarm.current = t;
          playGiggle(grandpa, 0.72);
          emit('heart', [-16, 2.1, -9.6], { count: 9, color: ['#ff648b', '#ffd254'], up: 3, life: 1.9 });
        }
        discover('wake', p.slot);
      }
      if (!close) continue;
      if (!visitor) {
        visitor = { hugged: false };
        visits.current.set(p, visitor);
      }
      if (visitor.hugged || !bark) continue;
      visitor.hugged = true;
      if (t - hug.current > 0.85) {
        hug.current = t;
        playTwinkle(grandpa, 0.85);
      }
      emit('heart', p.position, {
        count: 12,
        spread: 0.85,
        size: 0.22,
        color: [PLAYER_COLORS[p.slot], '#ff7584', '#fff3d4'],
        speed: 1.55,
        gravity: 0.5,
        up: 2.85,
        life: 1.9
      });
      discover('cuddle', p.slot);
    }
  });
  return (
    <>
      <group name="Opa" ref={bear} position={grandpa}>
        <mesh geometry={model} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <group ref={paws}>
          {[-1, 1].map((side) => (
            <mesh key={side} geometry={arm} position={[side * 0.738, 0.508, 0.207]} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
        </group>
        <group ref={eyes} position={[0, 1.28, 0.884]}>
          {[-1, 1].map((k) => (
            <group key={k} position={[k * 0.416, 0, 0]}>
              <mesh scale={[0.116, 0.143, 0.075]}>
                <sphereGeometry args={[1, 12, 8]} />
                <meshLambertMaterial color="#311e25" />
              </mesh>
              <mesh scale={0.041} position={[-0.022, 0.056, 0.06]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshBasicMaterial color="#fff" />
              </mesh>
            </group>
          ))}
        </group>
      </group>
      <mesh ref={kiss} geometry={heart} visible={false} position={[-16, 2.24, -8.65]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={snore} geometry={zzz} position={[-14.99, 3.14, -9.61]}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

/** Filter the actual input owner, including the frame that a child exits their picker. */
function acting(p: PlayerRuntime) {
  const info = useGame.getState().players.find((x) => x.slot === p.slot);
  return !!info && !p.bot && !p.asleep && !info.asleep && !info.picking;
}

function Laundry() {
  const drum = useMemo(art.washerDrum, []);
  const rotor = useRef<T.Mesh>(null);
  const state = useRef({ guest: null as PlayerRuntime | null, start: 0, next: 0, bubbles: 0 });
  const center = useMemo(() => new T.Vector3(-4, 1.13, -7.14), []);
  // A reset or change of scene can interrupt a spin.
  useEffect(
    () => () => {
      const s = state.current;
      s.guest?.hold(null);
      s.guest = null;
    },
    []
  );
  useGameFrame((_, dt) => {
    if (!dt || !rotor.current || useGame.getState().phase !== 'play') return;
    const s = state.current;
    const t = gameClock.time;
    rotor.current.rotation.z += dt * (s.guest ? 12.3 : 0.87);
    if (!s.guest && t > s.next) {
      for (const p of players.values()) {
        const { x, y, z } = p.position;
        // Enter through the porthole, never through an outside wall or behind the washer.
        if (Math.abs(x + 4) > 2.06 || z < -9.34 || z > -6.31 || y > 2.12 || !acting(p) || !canBoard(p)) continue;
        s.guest = p;
        s.start = t;
        playSpin(p.position);
        discover('wash', p.slot);
        break;
      }
    }
    const p = s.guest;
    if (!p) return;
    const age = t - s.start;
    const missed = players.get(p.slot) !== p || !acting(p) || p.rescuedAt >= s.start * 1000;
    if (missed || age >= 1.37) {
      p.hold(null);
      s.guest = null;
      s.next = t + 1.37;
      if (!missed) {
        useGame.getState().cycleCoat(p.slot);
        freshLaundry(p);
        p.launchTo(landing, 7.23);
        playSplash(p.position);
        emit('puff', p.position, { count: 27, color: ['#b9efff', '#fff', '#cdfdf0'], size: 0.44, speed: 5, up: 3 });
      }
      return;
    }
    const a = age * 9.15;
    center.set(-4 + 0.21 * Math.sin(a), 1.12 + 0.22 * Math.cos(a), -7.07);
    p.hold(center, false, a);
    if (t > s.bubbles) {
      s.bubbles = t + 0.083;
      emit('puff', center, {
        count: 3,
        spread: 1.18,
        color: ['#f2ffff', '#b3dcff', '#ffdbed'],
        size: 0.23,
        speed: 1,
        up: 2,
        life: 0.95
      });
    }
  });
  return (
    <mesh ref={rotor} position={[-4, 1.18, -7.639]} geometry={drum}>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

function Bunks({ themes, setThemes }: { themes: number[]; setThemes: (value: number[]) => void }) {
  const lastNote = useRef(new WeakMap<PlayerRuntime, number>());
  const choices = useRef(themes);
  const lastChange = useRef([-Infinity, -Infinity, -Infinity, -Infinity]);
  const onBed = useRef([false, false, false, false]);
  useGameFrame((_, dt) => {
    if (!dt || useGame.getState().phase !== 'play') return;
    const now = gameNow();
    for (const p of players.values()) {
      if (!acting(p)) continue;
      const slot = p.slot;
      const x = art.BED_X[slot];
      const dx = Math.abs(p.position.x - x),
        dz = Math.abs(p.position.z + 15.5);
      const touch = dx < 1.69 && dz < 1.83 && p.position.y > 1.0 && p.position.y < 2.15 && p.grounded;
      const bark = dx < 2.2 && dz < 2.95 && p.position.y < 2.5 && p.noiseAt > 0 && now - p.noiseAt < 115 && nearestSpot(p) < 0;
      const landed = touch && !onBed.current[slot];
      onBed.current[slot] = touch;
      // All beds play notes, but nobody can overwrite a sibling's decor.
      const note = art.BED_X.findIndex((bed) => Math.abs(p.position.x - bed) < 1.69);
      const played = dz < 1.83 && p.position.y > 1 && p.position.y < 2.15 && p.grounded ? note : -1;
      if (played >= 0 && played !== lastNote.current.get(p)) {
        playXylo([0, 2, 4, 7][played], p.position, 0.8);
        emit('feather', p.position, { count: 9, color: ['#fff', art.THEMES[choices.current[played]][2]], speed: 2, up: 3, life: 1.7 });
        if (played !== slot) ring([art.BED_X[played], 0.85, -15.5], { color: PLAYER_COLORS[played], radius: 1.75, duration: 0.56 });
      }
      lastNote.current.set(p, played);
      if ((!landed && !bark) || now - lastChange.current[slot] < 540) continue;
      lastChange.current[slot] = now;
      const next = [...choices.current];
      next[slot] = (next[slot] + 1) % art.THEMES.length;
      choices.current = next;
      setThemes(next);
      saveJson(BED_KEY, next);
      playTwinkle(p.position, 1 + slot * 0.14);
      emit('star', [x, 0.92, -15.5], { count: 14, color: [PLAYER_COLORS[slot], '#fcfc88', '#fff'], up: 4, spread: 1.4 });
      ring([x, 0.85, -15.5], { color: PLAYER_COLORS[slot], radius: 2.27, duration: 0.7 });
      discover('decor', slot);
    }
  });
  return (
    <>
      {art.BED_X.map((_, i) => (
        <Bed key={i} slot={i} theme={themes[i]} />
      ))}
    </>
  );
}

export function House() {
  const [themes, setThemes] = useState(readThemes);
  const shell = useMemo(art.shell, []);
  const back = useMemo(art.backWall, []);
  const room = useMemo(art.room, []);
  const awning = useMemo(art.awning, []);
  const lid = useRef<T.Mesh>(null);
  const deck = useRef<T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>>(null);
  const rear = useRef<T.Group>(null);
  const open = useRef(false);
  useGameFrame((_, dt) => {
    if (!dt || !lid.current || !rear.current || !deck.current) return;
    let inside = false;
    let behind = false;
    let high = false;
    let under = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep) continue;
      const { x, y, z } = p.position;
      if (Math.abs(x + 10) > 10.14 || z > (open.current ? -1.53 : -2.3)) continue;
      inside = true;
      if (z < -17.32) behind = true;
      if (Math.abs(x + 10) < 5.35 && Math.abs(z + 6.03) < 3.35) {
        if (y > 3.32) high = true;
        else if (y > 1.1 && Math.abs(x + 10) < 3.02 && Math.abs(z + 6.03) < 2.06) under = true;
      }
      if (p.grounded && y > 3.53 && y < 4.96 && Math.abs(x + 10) < 2.57 && Math.abs(z + 6.03) < 1.53 && acting(p)) {
        discover('roof', p.slot);
      }
    }
    open.current = inside;
    // Lift the lid as the first child enters. Keep the scene stable for co-op.
    lid.current.position.y = T.MathUtils.clamp(lid.current.position.y + dt * (inside ? 32 : -32), 0, 8.5);
    lid.current.visible = lid.current.position.y < 8.5;
    rear.current.visible = !behind;
    deck.current.visible = !inside || high || under;
    fade(deck.current.material, under ? 0.22 : 1);
  });
  return (
    <group name="Thuis">
      <mesh ref={lid} geometry={shell} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
        <WindowLights />
      </mesh>
      <mesh ref={deck} geometry={awning} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={room} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={rear}>
        <mesh geometry={back} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <Trophies />
        {art.BED_X.map((_, slot) => (
          <Shelf key={slot} slot={slot} theme={themes[slot]} />
        ))}
      </group>
      <Furniture model={art.chair} x={-16} z={-10}>
        <Grandpa />
      </Furniture>
      <Bunks themes={themes} setThemes={setThemes} />
      <HomePlay />
      <Prop kind="ball" color="#62cbea" position={[-18.02, 1.04, -6.29]} />
      <Prop kind="duck" color="#ffba40" position={[-17.18, 1.05, -6.29]} />
      <Furniture model={art.washer} x={-4} z={-9}>
        <Laundry />
      </Furniture>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-17.63, 0.34, -6.29]} args={[0.91, 0.34, 0.52]} />
        <CuboidCollider position={[-10, 1.98, -17.85]} args={[8.99, 2, 0.185]} />
        <CuboidCollider position={[-10, 3.25, -6.03]} args={[2.47, 0.1, 1.44]} />
        <CuboidCollider position={[-16, 0.84, -10.04]} args={[1.39, 0.84, 1.1]} />
        <CuboidCollider position={[-4, 1.44, -9]} args={[1.45, 1.44, 1.02]} />
        {[-1, 1].map((d) => (
          <CuboidCollider key={'side' + d} position={[-10 + d * 8.8, 0.045, -11.54]} args={[0.21, 0.05, 6.45]} />
        ))}
        {[-1, 1].map((d) => (
          <CuboidCollider key={'front' + d} position={[-10 + 5.33 * d, 0.03, -5.27]} args={[3.56, 0.034, 0.21]} />
        ))}
        {art.BED_X.map((x) => (
          <CuboidCollider key={x} position={[x, 0.36, -15.5]} args={[1.56, 0.36, 1.66]} />
        ))}
      </RigidBody>
    </group>
  );
}
