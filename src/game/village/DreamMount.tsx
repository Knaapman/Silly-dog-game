import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { canBoard, players, rider, vehicleOf, vehicleMotion, type PlayerRuntime } from '../runtime';
import { getInput, padIdOf, setInputFrame, type SourceId } from '../input';
import { actionLabels } from '../padProfile';
import { PLAYER_COLORS } from '../config';
import { useTouchFlight } from '../assist';
import { useGame } from '../store';
import { LEASH_RADIUS, SPEED_FACTOR, settings } from '../settings';
import { emit, ring } from '../fx';
import { playWhaleSong, playWhoosh } from '../audio';
import { hintLayer } from '../views';
import { lerpAngle } from '../player/physics';
import { discover } from './book';
import { islands, towers } from './dream-gardens';
import { drift, nests } from './dream-flight';
import { crown } from './dream-flight-art';
import { rainbow } from './dream-sculpt';

type Kind = 'whale' | 'hare';
const seats = {
  whale: [
    [-0.6, 1.98, 0.54],
    [0.6, 1.98, 0.54],
    [-1.87, 1.52, -0.31],
    [1.87, 1.52, -0.31]
  ],
  hare: [
    [-0.62, 1.63, 0.32],
    [0.62, 1.63, 0.32],
    [-0.62, 1.54, -0.88],
    [0.62, 1.54, -0.88]
  ]
};
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);
const playing = (p: PlayerRuntime) =>
  rider(p.slot) === p && !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);

// Clearance for the whole animal, including the outer passengers. Descend
// gently when the cloud slides away. Releasing a seat leaves normal gravity.
export function dreamFloor(x: number, z: number, t: number) {
  let h = 0;
  if (Math.abs(x + 34) < 5 && z < -5 && z > -29) h = T.MathUtils.clamp(((-5 - z) * 6) / 19, 0, 6);
  for (const [a, y, b, r] of islands) if (Math.hypot(x - a, z - b) < r + 2.2) h = Math.max(h, y);
  for (const [a, b, y] of towers) if (Math.hypot(x - a, z - b) < 3.9) h = Math.max(h, y + 6);
  for (const n of nests) if (Math.hypot(x - drift(n, t), z - n.z) < n.r + 2.2) h = Math.max(h, n.y);
  return h;
}

function cue() {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 100;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const ctx = c.getContext('2d')!;
  let last = '';
  function draw(p: PlayerRuntime, kind: Kind, role: 'board' | 'pilot' | 'passenger', showTrick: boolean) {
    const src = p.source as SourceId;
    const [jump, out, , sound] =
      src === 'kb1'
        ? ['Spatie', 'E', '', 'R']
        : src === 'kb2'
          ? ['Enter', 'Shift', '', '/']
          : src === 'touch'
            ? ['↑', '', '', '♫']
            : actionLabels(padIdOf(src));
    const action = kind === 'whale' ? (role === 'passenger' ? '↔ Spuit' : 'Fontein') : 'Zoef';
    const text =
      role === 'board'
        ? jump + '  ↑  Opstappen'
        : (role === 'pilot' ? '♛  ' : '') +
          (role === 'pilot' && !showTrick ? jump + '  ↑' : sound + '  ' + action) +
          '     ' +
          out +
          '  ↓ Af';
    if (last === text) return;
    last = text;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.beginPath();
    ctx.roundRect(6, 6, 628, 88, 44);
    ctx.lineWidth = 10;
    ctx.strokeStyle = PLAYER_COLORS[p.slot];
    ctx.stroke();
    ctx.fillStyle = '#322451';
    ctx.fill();
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px system-ui';
    ctx.fillText(text, 320, 51, 565);
    map.needsUpdate = true;
  }
  return { map, draw };
}

// The constellation reads the actual jet, not an arbitrary player near a star.
export const fountain = { x: 0, z: 0, until: -Infinity };

export function DreamMount({ kind, children }: { kind: Kind; children: ReactNode }) {
  const whale = kind === 'whale';
  const home = useMemo(() => (whale ? new T.Vector3(0, 1.71, -6) : new T.Vector3(-30, 1.55, 20)), [whale]);
  const animal = useRef<T.Group>(null),
    pilot = useRef<T.Mesh>(null),
    spray = useRef<T.Group>(null),
    signs = useRef<T.Group>(null),
    shadow = useRef<T.Mesh>(null);
  const cues = useMemo(() => PLAYER_COLORS.map(cue), []);
  const hat = useMemo(crown, []);
  const state = useMemo(
    () => ({
      riders: new Map<PlayerRuntime, number>(),
      off: new WeakMap<PlayerRuntime, number>(),
      point: new T.Vector3(),
      velocity: new T.Vector3(),
      jet: new T.Vector3(),
      color: 0,
      trail: 0,
      trick: 0,
      boarding: 0,
      empty: 0,
      height: home.y
    }),
    [home]
  );
  useEffect(
    () => () => {
      for (const p of state.riders.keys()) if (vehicleOf.get(p) === state) p.hold(null);
      state.riders.clear();
      if (useTouchFlight.getState() === kind) useTouchFlight.setState(null);
      if (whale) fountain.until = -Infinity;
      cues.forEach((c) => c.map.dispose());
      hat.dispose();
    },
    [state, cues, hat, whale, kind]
  );

  useGameFrame((_, dt) => {
    if (!dt || !animal.current || !pilot.current || !signs.current || !shadow.current) return;
    const g = animal.current,
      pos = g.position,
      t = gameClock.time,
      s = state;
    const crew = s.riders;
    const labels = signs.current.children;
    for (const label of labels) label.visible = false;
    for (const p of crew.keys()) {
      if (playing(p) && vehicleOf.get(p) === s) {
        const f = input(p);
        if (!f.pressed.bonk) continue;
        // Consume dismount before the on-foot controller can dash into a sibling.
        setInputFrame(p.source as SourceId, { ...f, pressed: { ...f.pressed, bonk: false } });
      }
      if (vehicleOf.get(p) === s) p.hold(null);
      crew.delete(p);
      s.off.set(p, t);
      if (!crew.size) {
        s.empty = t;
        s.velocity.setScalar(0);
        s.trick = 0;
      }
    }
    let nearby = false,
      waiting = 0;
    for (const p of players.values()) {
      if (!playing(p) || !canBoard(p)) continue;
      const d = Math.hypot(p.position.x - pos.x, p.position.z - pos.z);
      if (d > 5.6 || Math.abs(p.position.y - pos.y) > 4.4) continue;
      nearby = true;
      const buttons = input(p);
      const off = s.off.get(p);
      if (off !== undefined) {
        if (t - off < 0.3 || (buttons.held.jump && !buttons.pressed.jump && p.jumpedAt <= off * 1000)) continue;
        if (!buttons.held.jump && p.grounded) s.off.delete(p);
      }
      const jumping =
        buttons.held.jump || buttons.pressed.jump || (!p.grounded && p.jumpedAt > (off ?? 0) * 1000 && t * 1000 - p.jumpedAt < 1600);
      if (d > (whale ? 3.05 : 2.85) || !jumping || p.position.y < pos.y - 2.15) {
        const label = labels[p.slot];
        label.layers.set(hintLayer(p.slot));
        label.visible = true;
        label.position.copy(p.position).y += 2.05 + waiting++ * 0.93;
        cues[p.slot].draw(p, kind, 'board', false);
        continue;
      }
      const seat = seats[kind].findIndex((_, i) => ![...crew.values()].includes(i));
      if (seat < 0) continue;
      if (!crew.size) {
        s.boarding = t + 0.34;
        (whale ? playWhaleSong : playWhoosh)(pos);
      }
      crew.set(p, seat);
      vehicleMotion.set(s, s.velocity);
      if (whale) discover('whale', p.slot);
      emit('puff', p.position, { count: 9, up: 3 });
    }
    const touch = useTouchFlight.getState();
    if ([...crew.keys()].some((p) => p.source === 'touch')) {
      if (touch !== kind) useTouchFlight.setState(kind);
    } else if (touch === kind) useTouchFlight.setState(null);
    const driver = crew.keys().next().value as PlayerRuntime | undefined;
    pilot.current.visible = shadow.current.visible = !!driver;
    g.userData.driver = driver?.slot ?? -1;
    g.userData.riders = crew.size;
    if (driver) {
      const stick = input(driver);
      for (const p of crew.keys())
        if (input(p).pressed.noise && t >= s.trick) {
          // A passenger can point the shower independently of the helm.
          // Latch the shot so a tap works even when the stick springs back.
          const aim = input(p);
          s.jet
            .set(aim.x, 0, aim.z)
            .clampLength(0, 1)
            .multiplyScalar(driver === p ? 0 : 8);
          s.color = p.slot;
          s.trick = t + (whale ? 1.15 : 0.55);
          (whale ? playWhaleSong : playWhoosh)(pos);
          ring(pos, { color: PLAYER_COLORS[p.slot], radius: 4 });
        }
      const speed = (whale ? 9.6 : t < s.trick ? 20 : 12) * SPEED_FACTOR[settings().speed];
      const moving = t >= s.boarding && Math.hypot(stick.x, stick.z) > 0.12;
      if (moving) g.rotation.y = lerpAngle(g.rotation.y, Math.atan2(stick.x, stick.z), 1 - Math.exp(-7 * dt));
      s.point.set(moving ? stick.x * speed : 0, 0, moving ? stick.z * speed : 0);
      s.velocity.lerp(s.point, 1 - Math.exp(-(moving ? 7 : 13) * dt));
      // With the single-camera preference a pilot can otherwise tow a
      // stationary sibling all the way across the district.
      const prefs = settings();
      if (!prefs.split)
        for (const child of players.values()) {
          if (child.bot || child.asleep || crew.has(child)) continue;
          s.point.subVectors(pos, child.position).setY(0);
          const limit = LEASH_RADIUS[prefs.together];
          const span = s.point.length();
          if (span > limit - 3) {
            s.point.normalize();
            const outward = Math.max(0, s.velocity.dot(s.point));
            s.velocity.addScaledVector(s.point, -outward * T.MathUtils.smoothstep(span, limit - 3, limit));
          }
        }
      pos.addScaledVector(s.velocity, dt);
      pos.x = T.MathUtils.clamp(pos.x, -55, 55);
      pos.z = T.MathUtils.clamp(pos.z, -55, 55);
      if (stick.held.jump && t >= s.boarding) s.height = Math.min(17, s.height + dt * (whale ? 6 : 8));
      else s.height -= dt * (whale ? 3.6 : 4.7);
      if (t < s.trick && whale) {
        fountain.x = pos.x + s.jet.x;
        fountain.z = pos.z + s.jet.z;
        fountain.until = t + 0.1;
      }
    } else {
      if (!nearby && t > s.empty + 4) {
        const d = Math.hypot(home.x - pos.x, home.z - pos.z);
        const f = Math.min(1, (dt * 14) / Math.max(0.01, d));
        pos.x += (home.x - pos.x) * f;
        pos.z += (home.z - pos.z) * f;
        g.rotation.y = lerpAngle(g.rotation.y, 0, 1 - Math.exp(-4 * dt));
      }
      s.height -= dt * 5;
    }
    const floor = dreamFloor(pos.x, pos.z, t);
    s.height = Math.max(s.height, floor + home.y);
    pos.y = s.height + 0.09 * Math.sin(t * 3);
    shadow.current.position.set(pos.x, floor + 0.07, pos.z);
    g.userData.landed = s.height <= floor + home.y + 0.01;
    if (spray.current) {
      spray.current.visible = !!driver && t < s.trick;
      if (spray.current.visible) {
        const y = dreamFloor(fountain.x, fountain.z, t) + 0.18;
        spray.current.children.forEach((obj, i) => {
          const u = (i / 14 + t * 1.7) % 1;
          obj.position.set(pos.x + s.jet.x * u, T.MathUtils.lerp(pos.y + 1.4, y, u) + Math.sin(Math.PI * u) * 4, pos.z + s.jet.z * u);
          obj.scale.setScalar(0.18 + u * 0.16);
        });
      }
    }
    if (driver && t > s.trail) {
      s.trail = t + 0.09;
      const jet = whale && t < s.trick;
      emit(jet ? 'drop' : 'star', pos, {
        color: jet ? ['#6eeaff', '#fffaff'] : rainbow,
        count: jet ? 16 : t < s.trick ? 8 : 2,
        up: jet ? 14 : 1,
        speed: jet ? 4 : 1,
        gravity: jet ? 14 : 1,
        life: 1.55
      });
      if (jet) ring([fountain.x, dreamFloor(fountain.x, fountain.z, t) + 0.1, fountain.z], { radius: 4, color: PLAYER_COLORS[s.color] });
    }
    let row = 0;
    for (const [p, index] of crew) {
      const [x, y, z] = seats[kind][index];
      s.point.set(x, y, z).applyQuaternion(g.quaternion).add(pos);
      p.hold(s.point, false, g.rotation.y, s);
      if (p === driver) pilot.current.position.copy(s.point).y += 0.74;
      const label = labels[p.slot];
      label.layers.set(hintLayer(p.slot));
      label.visible = true;
      // Two columns for a full family, keeping the top row in frame.
      const col = crew.size > 2 ? row % 2 : 0;
      const line = crew.size > 2 ? Math.floor(row / 2) : row;
      label.position.set(pos.x + (crew.size > 2 ? (col ? 2.45 : -2.45) : 0), pos.y + 4.7 + line * 0.93, pos.z);
      row++;
      cues[p.slot].draw(p, kind, p === driver ? 'pilot' : 'passenger', s.height > home.y + 2 && t % 6 > 3.5);
    }
  }, -1);
  return (
    <>
      <group name={whale ? 'Droomwalvis' : 'Droomhaas'} position={home} ref={animal}>
        {children}
      </group>
      {whale && (
        <group name="Waterstraal" ref={spray} visible={false}>
          {Array.from({ length: 14 }, (_, i) => (
            <mesh key={i}>
              <icosahedronGeometry args={[1, 1]} />
              <meshBasicMaterial color={i % 3 ? '#49e9ff' : '#eaffff'} />
            </mesh>
          ))}
        </group>
      )}
      <mesh ref={pilot} geometry={hat} visible={false} renderOrder={12}>
        <meshBasicMaterial vertexColors depthTest={false} transparent />
      </mesh>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} visible={false}>
        <circleGeometry args={[1.8, 24]} />
        <meshBasicMaterial color="#44356e" transparent opacity={0.32} depthWrite={false} />
      </mesh>
      <group ref={signs}>
        {cues.map(({ map }, i) => (
          <LabelSprite key={i} visible={false} scale={[4.92, 0.77, 1]} renderOrder={31}>
            <spriteMaterial map={map} depthTest={false} depthWrite={false} toneMapped={false} />
          </LabelSprite>
        ))}
      </group>
    </>
  );
}
