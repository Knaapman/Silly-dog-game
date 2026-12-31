import { LabelSprite } from '../nameplates';
import { CylinderCollider, RigidBody, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playBell, playWhoosh, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, padIdOf, type SourceId } from '../input';
import { actionLabels } from '../padProfile';
import { useProgress } from '../progress';
import { canBoard, players, type PlayerRuntime, type Surface } from '../runtime';
import { useGame } from '../store';
import { hintLayer, views } from '../views';
import { useSurface } from '../world/surface';
import { worldPoint } from '../worldspace';
import {
  atCastle,
  drift,
  driftSpeed,
  inCurrent,
  meadow,
  nests,
  newFlight,
  nextNest,
  roost,
  touchDown,
  windSpeed,
  type Flight,
  type Nest
} from './dream-flight';
import * as art from './dream-flight-art';
import { rainbow } from './dream-sculpt';

// The physical deck and its drawing move together. Moving it through the
// physics engine lets both feet ride along even when the child stops walking.
function DriftingCloud({ nest: n }: { nest: Nest }) {
  const start = useMemo<[number, number, number]>(() => [drift(n, gameClock.time), n.y, n.z], [n]);
  const body = useRef<RapierRigidBody>(null);
  const floor = useRef<RapierCollider>(null);
  const mat = useRef<T.MeshLambertMaterial>(null);
  const cloud = useMemo(() => art.nestModel(n), [n]);
  const surface = useMemo<Surface>(() => ({ velocityAt: (_, out) => out.set(driftSpeed(n, gameClock.time), 0, 0) }), [n]);
  useSurface(floor, surface);
  useGameFrame((_, dt) => {
    if (!dt || !body.current || !mat.current) return;
    const x = drift(n, gameClock.time);
    body.current.setNextKinematicTranslation(worldPoint({ x, y: n.y, z: n.z }));
    let fade = false;
    for (const p of players.values()) {
      const dy = n.y - p.position.y,
        dz = n.z - p.position.z;
      if (!p.bot && !p.asleep && dy > 0 && Math.abs(x - p.position.x) < n.r + 1 && dz > -n.r && dz < dy * 1.65 + n.r) fade = true;
    }
    mat.current.opacity = T.MathUtils.damp(mat.current.opacity, fade ? 0.14 : 1, 15, dt);
    mat.current.depthWrite = !fade;
  });
  return (
    <RigidBody ref={body} type="kinematicPosition" colliders={false} position={start}>
      <CylinderCollider ref={floor} args={[0.21, n.r]} position={[0, -0.21, 0]} />
      <mesh geometry={cloud} receiveShadow>
        <meshLambertMaterial ref={mat} vertexColors transparent />
      </mesh>
    </RigidBody>
  );
}

function flightCue() {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 112;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const c = canvas.getContext('2d')!;
  let last = '';
  function show(source: SourceId, color: string, release = false) {
    const key = source === 'kb1' ? 'Spatie' : source === 'kb2' ? 'Enter' : source === 'touch' ? '↑' : actionLabels(padIdOf(source))[0];
    const message = release ? 'Loslaten' : 'Vasthouden';
    if (last === key + message) return;
    last = key + message;
    c.clearRect(0, 0, 384, 112);
    c.fillStyle = '#fffbec';
    c.beginPath();
    c.roundRect(0, 0, 384, 112, 54);
    c.fill();
    c.fillStyle = '#38275f';
    c.beginPath();
    c.roundRect(7, 7, 370, 98, 48);
    c.fill();
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(14, 14, 127, 84, 42);
    c.fill();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#211537';
    c.font = '900 47px sans-serif';
    c.fillText(key, 78, 59, 103);
    c.fillStyle = '#fffbec';
    c.font = 'bold 40px sans-serif';
    c.fillText(message, 252, 58, 197);
    map.needsUpdate = true;
  }
  return { map, show };
}

// Each child keeps control of the stick and jump button. The shared rescue
// only needs one landing on each nest. A second child can improve a landing.
function Flyer({ slot, state, wing, arrow }: { slot: number; state: Flight; wing: T.BufferGeometry; arrow: T.BufferGeometry }) {
  const wings = useRef<T.Group>(null),
    pointer = useRef<T.Mesh>(null),
    sign = useRef<T.Sprite>(null);
  const cue = useMemo(flightCue, []);
  useEffect(() => () => cue.map.dispose(), [cue]);
  const data = useRef({ active: false, held: 0, trail: 0, grounded: false, owner: null as PlayerRuntime | null });
  useGameFrame((_, dt) => {
    if (!dt || !wings.current || !pointer.current || !sign.current) return;
    const s = data.current,
      p = players.get(slot),
      t = gameClock.time;
    wings.current.visible = pointer.current.visible = sign.current.visible = false;
    if (
      !p ||
      s.owner !== p ||
      p.bot ||
      p.asleep ||
      !canBoard(p) ||
      !useGame.getState().players.some((child) => child.slot === slot && !child.picking)
    ) {
      s.active = false;
      s.held = 0;
      s.grounded = false;
      s.owner = p ?? null;
      return;
    }
    const pos = p.position,
      { x, y, z } = pos,
      source = p.source as SourceId;
    const here = inCurrent(x, z);
    if (!here && !atCastle(pos)) {
      s.active = false;
      s.held = 0;
      s.grounded = false;
      return;
    }
    const wasGrounded = s.grounded;
    s.grounded = p.grounded;
    if (p.grounded) {
      s.active = false;
      if (!wasGrounded || atCastle(pos)) {
        const result = touchDown(state, slot, pos, t, assistance(slot));
        if (result === 'home' || result === 'crown') {
          playBell(pos);
          burstConfetti(pos, 70);
          useProgress.getState().addStar();
          if (result === 'crown') useProgress.getState().addStar();
        } else if (result) {
          playXylo(result === 'bullseye' ? 7 : 4, pos);
          ring(pos, { radius: 3, color: result === 'bullseye' ? '#ffcd37' : '#96ffff', duration: 0.72 });
          emit(result === 'bullseye' ? 'star' : 'heart', pos, { color: rainbow, count: 14, up: 5, speed: 2.6, gravity: 5 });
        }
      }
    }
    if (!here) return;
    const jump = getInput(source).held.jump;
    s.held = jump && !p.grounded ? s.held + dt : 0;
    if (s.held > 0.16) {
      if (!s.active) playWhoosh(pos);
      s.active = true;
      const body = p.getBody();
      if (body) {
        const vel = body.linvel();
        body.setLinvel({ x: vel.x, y: windSpeed(y, vel.y, dt), z: vel.z }, true);
      }
      if (t > s.trail) {
        s.trail = t + 0.095;
        emit('feather', pos, {
          color: [PLAYER_COLORS[slot], '#fff4c4'],
          count: 1,
          size: 0.34,
          speed: 1,
          up: 0.3,
          life: 0.84,
          gravity: 1
        });
      }
    }
    if (s.active) {
      const g = wings.current;
      g.visible = true;
      g.position.set(x, y + 0.22, z);
      g.rotation.y = p.facing;
      g.children.forEach((v, i) => (v.rotation.z = (i ? 1 : -1) * (0.18 + (jump ? 0.48 : 0.12) * Math.sin(t * 11))));
    }
    if (Number.isFinite(state.finished)) return;
    const layer = views.split ? hintLayer(slot) : 0;
    pointer.current.layers.set(layer);
    sign.current.layers.set(layer);
    const ready = Math.hypot(x - meadow.x, z - meadow.z) < 4.4 || nests.some((n) => Math.hypot(x - drift(n, t), z - n.z) < n.r + 2);
    const showCue = (release: boolean) => {
      // Stack cues over nearby animals so siblings can read both buttons.
      let above = 0;
      for (const q of players.values()) {
        if (
          q.slot < slot &&
          !q.bot &&
          !q.asleep &&
          Math.abs(q.position.x - x) < 3.8 &&
          Math.abs(q.position.z - z) < 2.1 &&
          Math.abs(q.position.y - y) < 1.5
        )
          above++;
      }
      cue.show(source, PLAYER_COLORS[slot], release);
      sign.current!.visible = true;
      sign.current!.position.set(x, y + 2.32 + above * 1.38 + 0.09 * Math.sin(t * 4), z);
    };
    if (p.grounded && ready && y < 1.6) showCue(false);
    if (!s.active && !(p.grounded && ready && y > 2)) return;
    const aim = nextNest(state, x, z, t),
      dx = aim.x - x,
      dz = aim.z - z,
      dist = Math.hypot(dx, dz);
    const marker = pointer.current;
    marker.visible = true;
    if (dist < 2.1) {
      marker.position.set(x + 1.54, y + 0.59, z);
      if (jump && y > aim.y + 1) showCue(true);
      marker.rotation.set(Math.PI / 2, 0, 0);
    } else {
      marker.position.set(x + (dx / dist) * 2, y + 0.68, z + (dz / dist) * 2);
      marker.rotation.set(0, Math.atan2(dx, dz), 0);
    }
  });
  return (
    <>
      <group ref={wings} visible={false} name={'Droomvleugels ' + slot}>
        {[-1, 1].map((k) => (
          <mesh key={k} geometry={wing} scale={[k, 1, 1]} position={[k * 0.47, 0, -0.1]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh ref={pointer} geometry={arrow} visible={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <LabelSprite ref={sign} visible={false} scale={[3.55, 1.04, 1]}>
        <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
      </LabelSprite>
    </>
  );
}

export function DreamFlight() {
  const state = useMemo(newFlight, []);
  const artSet = useMemo(
    () => ({
      landing: art.meadowModel(),
      chicks: nests.map((n) => art.chick(n.color)),
      mother: art.chick('#ffbd56'),
      crown: art.crown(),
      wing: art.plume(),
      arrow: art.direction()
    }),
    []
  );
  const flock = useRef<T.Group>(null),
    mother = useRef<T.Group>(null),
    crown = useRef<T.Mesh>(null);
  const breeze = useRef(0);
  useGameFrame((_, dt) => {
    if (!dt || !flock.current || !mother.current || !crown.current) return;
    const t = gameClock.time;
    if (Number.isFinite(state.finished) && t - state.finished > 18) Object.assign(state, newFlight());
    const celebrating = Number.isFinite(state.finished);
    const lift = celebrating ? 1.5 + Math.cos((t - state.finished) * 3.3) * 0.65 : 0;
    if (t > breeze.current) {
      breeze.current = t + 0.21;
      if ([...players.values()].some((p) => Math.hypot(p.position.x - meadow.x, p.position.z - meadow.z) < 16)) {
        emit('feather', [meadow.x + Math.sin(4 * t) * 2.1, 0.2, meadow.z + Math.cos(4 * t) * 2.1], {
          speed: 0.37,
          count: 2,
          size: 0.55,
          color: rainbow,
          up: 3.64,
          gravity: 1.55,
          life: 1.69
        });
      }
    }
    const mama = mother.current;
    mama.position.set(roost.x, roost.y + 1.24 + lift + 0.13 * Math.cos(t * 3), roost.z - 3.1);
    mama.rotation.z = Math.sin(t * 2) * (celebrating ? 0.22 : 0.1);
    crown.current.visible = celebrating && state.gold.every(Boolean);
    flock.current.children.forEach((bird, i) => {
      const n = nests[i],
        slot = state.owners[i];
      const p = slot < 0 ? undefined : players.get(slot);
      let tx = drift(n, t),
        ty = n.y + 1.26,
        tz = n.z - 0.94;
      if (slot >= 0) {
        if (!celebrating && p && !p.asleep) {
          const a = p.facing + Math.PI + (i - 1) * 0.92;
          tx = p.position.x + Math.sin(a) * 1.84;
          ty = p.position.y + 1.26;
          tz = p.position.z + Math.cos(a) * 1.84;
        } else {
          tx = roost.x + Math.sin(t * 1.9 + i * 2.094) * 2.65;
          ty = mama.position.y + 0.49;
          tz = mama.position.z + Math.cos(t * 1.9 + i * 2.094) * 2.65;
        }
      }
      const f = slot < 0 ? 1 : 1 - Math.exp(-dt * 5);
      bird.position.x += (tx - bird.position.x) * f;
      bird.position.y += (ty + 0.29 * Math.sin(t * 3 + i) - bird.position.y) * f;
      bird.position.z += (tz - bird.position.z) * f;
      bird.rotation.z = 0.21 * Math.sin(t * 5 + i);
      bird.scale.setScalar(slot < 0 || celebrating ? 0.95 : 0.64);
      bird.children[1].visible = state.gold[i];
    });
  });
  return (
    <>
      <mesh position={[meadow.x, 0, meadow.z]} geometry={artSet.landing}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {nests.map((n) => (
        <DriftingCloud key={n.x} nest={n} />
      ))}
      <group ref={flock} name="Sterrenkuikens" userData={state}>
        {artSet.chicks.map((geometry, i) => (
          <group key={i}>
            <mesh geometry={geometry}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={artSet.crown} visible={false}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={mother} scale={1.65}>
        <mesh geometry={artSet.mother}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={artSet.crown} ref={crown} visible={false}>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
      {PLAYER_COLORS.map((_, slot) => (
        <Flyer key={slot} slot={slot} state={state} wing={artSet.wing} arrow={artSet.arrow} />
      ))}
    </>
  );
}
