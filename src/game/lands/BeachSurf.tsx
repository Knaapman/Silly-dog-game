import { hintLayer } from '../views';
import { LabelSprite } from '../nameplates';
import { recordPlay } from '../playStats';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance, practice, simpleControls } from '../assist';
import { playBell, playSplash, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS, PARTY_POINTS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, padIdOf, type SourceId } from '../input';
import { actionLabels } from '../padProfile';
import { useProgress } from '../progress';
import { canBoard, rider, vehicleOf, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { advance } from '../campaign/state';
import { channel, gates, pier, startSurf, surfStep, type Surfer } from './beach-surf';
import { fish, shells, surfBoard, surfShore, surfWaves } from './beach-surf-art';

const spray = ['#e1ffff', '#9ff1ff', '#fffaeb'];
function icon() {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 192;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function prompt(map: T.CanvasTexture, key: string, color: string, count: number, jumping: boolean) {
  const ctx = map.image.getContext('2d')!;
  ctx.clearRect(0, 0, 192, 192);
  ctx.beginPath();
  ctx.arc(96, 81, 69, 0, Math.PI * 2);
  ctx.fillStyle = jumping ? '#ffdb4f' : '#9ffff8';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 16;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = '#253352';
  ctx.font = '900 83px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(key, 96, 84, 108);
  if (count >= 0)
    for (let j = 0; j < gates.length; j++) {
      ctx.beginPath();
      ctx.arc(26 + j * 28, 172, 11, 0, Math.PI * 2);
      ctx.fillStyle = j < count ? '#ffe956' : '#346282';
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  map.needsUpdate = true;
}

function button(source: SourceId, jump: boolean) {
  if (source === 'kb1') return jump ? 'K' : 'R';
  if (source === 'kb2') return jump ? '↵' : '/';
  if (source === 'touch') return jump ? '↑' : '📢';
  return actionLabels(padIdOf(source))[jump ? 0 : 3];
}

// Each child can ride in either direction and leave independently. Gate
// models are shared, so the first rider never removes a sibling's treasure.
function SurfRider({ slot, color }: { slot: number; color: string }) {
  const board = useRef<T.Mesh>(null),
    cue = useRef<T.Sprite>(null);
  const s = useMemo(
    () => ({
      model: surfBoard(color),
      map: icon(),
      key: '',
      nextSpray: 0,
      at: new T.Vector3(),
      run: null as Surfer | null,
      owner: null as PlayerRuntime | null
    }),
    [color]
  );
  useEffect(
    () => () => {
      s.model.dispose();
      s.map.dispose();
      if (s.run) recordPlay('Surfen', 'leave');
      if (s.owner && vehicleOf.get(s.owner) === s) s.owner.hold(null);
    },
    [s]
  );
  useGameFrame((_, dt) => {
    if (!dt || !board.current || !cue.current) return;
    const t = gameClock.time;
    const p = rider(slot);
    const show = (source: SourceId, jump: boolean, x: number, y: number, z: number, count: number, ready: boolean) => {
      const key = button(source, jump);
      const id = key + count;
      if (s.key !== id) {
        prompt(s.map, key, color, count, jump);
        s.key = id;
      }
      cue.current.visible = true;
      cue.current.position.set(x, y + 0.13 * Math.sin(t * 4), z);
      cue.current.scale.setScalar(ready ? 2.16 : 1.55);
    };
    board.current.visible = false;
    cue.current.visible = false;
    if (
      !p ||
      p.bot ||
      p.asleep ||
      !useGame.getState().players.some((child) => child.slot === slot && !child.picking) ||
      (s.owner && (s.owner !== p || vehicleOf.get(s.owner) !== s))
    ) {
      if (s.run) recordPlay('Surfen', 'leave');
      if (s.owner && vehicleOf.get(s.owner) === s) s.owner.hold(null);
      s.owner = null;
      s.run = null;
      return;
    }
    const source = p.source as SourceId;
    const input = getInput(source);
    const { x, y, z } = p.position;
    if (!s.run) {
      const side = z < 0 ? -1 : 1;
      if (y > 1.8 || Math.hypot(x - channel, z - side * pier) > 2.58 || !canBoard(p)) return;
      if (!input.pressed.noise) {
        show(source, false, x, y + 1.93, z, -1, true);
        return;
      }
      recordPlay('Surfen', 'start');
      s.run = startSurf(side, x, simpleControls(slot) ? 1 : assistance(slot));
      s.owner = p;
      playBell(p.position);
    } else {
      const surf = s.run;
      // Count a trick only when the board accepts the button press.
      if (surf.timer <= 0 && (input.pressed.jump || input.pressed.noise)) recordPlay('Surfen', 'attempt');
      const hit = surfStep(surf, { x: input.x, z: input.z, jump: input.pressed.jump, dive: input.pressed.noise }, dt);
      if (hit) {
        recordPlay('Surfen', 'success');
        playXylo(surf.tricks, p.position);
        ring([surf.x, 0.16, surf.z], { radius: 2.26, color: '#fff787' });
        emit('star', [surf.x, 1.08, surf.z], { color: ['#ffd735', '#fffad1'], count: 12, up: 3.71, size: 0.17 });
      }
      if (surf.finished || input.pressed.bonk) {
        p.hold(null);
        s.owner = null;
        s.run = null;
        recordPlay('Surfen', surf.finished ? 'finish' : 'leave');
        if (!surf.finished) return;
        advance(slot,'surf',1);
        practice(slot, surf.tricks >= 3 ? 'success' : 'retry');
        playTwinkle(p.position);
        if (surf.tricks) {
          burstConfetti(p.position, surf.tricks * 9);
          useGame.getState().addParty(PARTY_POINTS.bounce * surf.tricks);
        }
        if (surf.tricks === gates.length) {
          recordPlay('Surfen', 'goal');
          playBell(p.position);
          useProgress.getState().addStar();
          emit('star', p.position, { color: ['#ffda27', '#ffec9d'], count: 15, size: 0.3, up: 5.7 });
        }
        return;
      }
    }
    const surf = s.run;
    const { direction, action, height } = surf;
    const gate = gates[surf.next];
    if (gate) {
      const gap = Math.abs(gate.z - surf.z);
      // Place controls side by side for siblings tackling the same gate.
      let offset = 0;
      for (const child of useGame.getState().players) {
        const other = rider(child.slot);
        if (!other || child.slot === slot) continue;
        const vehicle = vehicleOf.get(other);
        if (vehicle && 'run' in vehicle && (vehicle.run as Surfer | null)?.next === surf.next)
          offset += slot < child.slot ? -1.02 : 1.02;
      }
      show(source, gate.action === 'jump', gate.x + offset, gate.action === 'jump' ? 4.6 : 2.43, gate.z, surf.tricks, gap < 3.51);
    }
    const mesh = board.current;
    const yaw = (direction < 0 ? Math.PI : 0) + direction * input.x * 0.36;
    mesh.visible = true;
    mesh.position.set(surf.x, 0.226 + height + 0.046 * Math.sin(t * 4), surf.z);
    mesh.rotation.set(height * 0.153, yaw + Math.PI, input.x * direction * 0.194, 'YXZ');
    // Submerge the board while the animal's head stays visible in the spray.
    s.at.copy(mesh.position);
    s.at.y += 0.16 + 0.5 * p.size;
    p.hold(s.at, false, yaw, s);
    if (t > s.nextSpray && height < 0.27) {
      const diving = action === 'dive';
      if (diving) ring([surf.x, 0.143, surf.z], { radius: 1.23, color: '#ddffff', duration: 0.53 });
      if (diving && surf.timer > 0.85) playSplash(mesh.position);
      emit('drop', [surf.x, 0.153, surf.z - direction * 0.89], {
        color: spray,
        count: diving ? 7 : 3,
        up: diving ? 3.5 : 1.58,
        speed: 1.85,
        size: 0.125
      });
      s.nextSpray = t + 0.144;
    }
  });
  return (
    <>
      <mesh ref={board} name={'Surfplank ' + slot} visible={false} geometry={s.model} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <LabelSprite layers-mask={1 << hintLayer(slot)} ref={cue} visible={false}>
        <spriteMaterial map={s.map} transparent depthWrite={false} />
      </LabelSprite>
    </>
  );
}

const shoals = [
  [-28, 17],
  [-31, -29],
  [30, 11],
  [29, -13]
];
export function BeachSurf() {
  const art = useMemo(
    () => ({ shore: surfShore(), waves: surfWaves(), shells: shells(), fish: fish(), board: surfBoard('#fa5944') }),
    []
  );
  useEffect(
    () => () => {
      for (const g of Object.values(art)) g.dispose();
    },
    [art]
  );
  const schools = useRef<T.Group>(null),
    waves = useRef<T.Mesh>(null),
    clams = useRef<T.Mesh>(null);
  useGameFrame((_, dt) => {
    if (!dt || !schools.current || !waves.current || !clams.current) return;
    const t = gameClock.time;
    waves.current.position.y = 0.095 * Math.sin(t * 3);
    clams.current.position.y = 0.056 * Math.sin(2.4 * t);
    schools.current.children.forEach((g, i) => {
      const u = (t * 0.23 + i * 0.37) % 1;
      g.visible = u < 0.41;
      if (!g.visible) return;
      const a = u / 0.41;
      g.position.set(shoals[i][0] + (a - 0.5) * 8, -0.52 + 2.35 * 4 * a * (1 - a), shoals[i][1]);
      g.rotation.z = Math.atan(1.175 * (1 - 2 * a));
    });
  });
  return (
    <>
      <mesh geometry={art.shore} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={waves} geometry={art.waves}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={clams} geometry={art.shells}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={schools}>
        {shoals.map(([x]) => (
          <mesh key={x} geometry={art.fish}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={art.board} position={[channel, 0.24, side * pier]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      {PLAYER_COLORS.map((color, slot) => (
        <SurfRider slot={slot} key={slot} color={color} />
      ))}
    </>
  );
}
