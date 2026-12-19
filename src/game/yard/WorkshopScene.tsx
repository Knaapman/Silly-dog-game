import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { useGameFrame, gameClock } from '../clock';
import { playXylo, playBell, playClack, playPop } from '../audio';
import { getInput, padIdOf, type SourceId } from '../input';
import { actionLabels } from '../padProfile';
import { canBoard, players } from '../runtime';
import { PLAYER_COLORS } from '../config';
import { useGame } from '../store';
import { ring, emit, burstConfetti } from '../fx';
import { bench, columnX, goals, height, hammer, station, sampleX, useTown, editTown, occupies, onRoof } from './workshop';
import type { TruckState } from './Works';
import { colors, piece, star, plan, rainbow } from './workshop-art';

export function makeCue() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  let previous = '';
  return {
    map,
    paint(source: SourceId, slot: number) {
      const text = source === 'kb1' ? 'R' : source === 'kb2' ? '/' : source === 'touch' ? '📢' : actionLabels(padIdOf(source))[3];
      if (previous === text + slot) return;
      previous = text + slot;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 128, 128);
      ctx.beginPath();
      ctx.arc(64, 64, 55, 0, Math.PI * 2);
      ctx.fillStyle = '#fffbdf';
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#253456';
      ctx.stroke();
      ctx.strokeStyle = PLAYER_COLORS[slot];
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = '#253456';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 72px system-ui';
      ctx.fillText(text, 64, 65);
      map.needsUpdate = true;
    }
  };
}

function Builder({ slot, models, fleet }: { slot: number; models: T.BufferGeometry[]; fleet: TruckState[] }) {
  const cue = useMemo(makeCue, []);
  useEffect(() => () => cue.map.dispose(), [cue]);
  const brush = useRef(slot % hammer),
    chip = useRef<T.Mesh>(null),
    preview = useRef<T.Mesh>(null),
    button = useRef<T.Sprite>(null);
  useGameFrame((_, dt) => {
    if (!dt || !chip.current || !preview.current || !button.current) return;
    const who = chip.current,
      key = button.current,
      ghost = preview.current;
    who.visible = key.visible = ghost.visible = false;
    const p = players.get(slot),
      g = useGame.getState();
    if (g.phase !== 'play' || !p || p.bot || p.asleep || !canBoard(p) || g.players.some((c) => c.slot === slot && c.picking)) return;
    const { x, y, z } = p.position;
    if (y > 1.82 || z < bench.pads - 1.42 || z > bench.paints + 1.15 || Math.abs(x - bench.x) > 7.55) return;
    const { column, brush: sample } = station(x, z);
    // The eraser sits by the entrance. A first visit should never leave a
    // child walking up to an empty row with nothing they can place.
    const empty = !useTown.getState().town.some((stack) => stack.length);
    if (empty && brush.current === hammer) brush.current = slot % hammer;
    if (sample !== -1 && brush.current !== sample && (sample !== hammer || !empty)) {
      brush.current = sample;
      ring([sampleX(sample), 0.07, bench.paints], { radius: 1.04, color: PLAYER_COLORS[slot] });
      playXylo(sample, p.position);
    }
    const kind = brush.current;
    who.visible = true;
    who.geometry = models[kind];
    who.position.set(x + (column < 0 ? 0 : -0.91), y + (column < 0 ? 1.95 : 1.55), z);
    who.rotation.y = 0.27 * Math.sin(gameClock.time * 2);
    who.scale.setScalar(kind === hammer ? 0.67 : 0.53);
    if (column === -1) return;
    const source = p.source as SourceId;
    const n = useTown.getState().town[column].length,
      remove = kind === hammer;
    const dx = columnX(column);
    const stop =
      (remove ? n === 0 : n === height) ||
      [...players.values()].some((q) => occupies(column, q.position, q.size)) ||
      fleet.some((truck) => Math.abs(truck.x - dx) < 2.33 && Math.abs(truck.z - bench.z) < 2.4);
    if (!stop) {
      key.visible = true;
      cue.paint(source, slot);
      key.position.set(x + 0.88, y + 1.84, z);
      ghost.visible = true;
      ghost.geometry = models[kind];
      ghost.position.set(dx, (n + 0.5) * bench.rise, bench.z);
    }
    if (!getInput(source).pressed.noise) return;
    if (stop || !editTown(column, kind)) {
      ring([dx, 0.08, bench.pads], { color: '#f38b38', radius: 1.05 });
      playClack(p.position);
      return;
    }
    const at = new T.Vector3(dx, (n + (remove ? -0.5 : 0.5)) * bench.rise, bench.z);
    if (remove) playPop(at);
    else playXylo(n + 1, at);
    emit(remove ? 'puff' : 'star', at, { color: remove ? '#fff5ce' : colors[kind], count: 10, speed: 2.55, up: 2.72 });
  });
  return (
    <>
      <mesh ref={chip} visible={false} geometry={models[0]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh renderOrder={2} ref={preview} visible={false} geometry={models[0]}>
        <meshBasicMaterial vertexColors transparent opacity={0.45} depthWrite={false} />
      </mesh>
      <sprite renderOrder={3} ref={button} visible={false} scale={[0.97, 0.97, 1]}>
        <spriteMaterial map={cue.map} depthWrite={false} />
      </sprite>
    </>
  );
}

function Climb() {
  const shape = useMemo(star, []),
    prize = useMemo(rainbow, []),
    arch = useRef<T.Mesh>(null);
  useEffect(() => () => prize.dispose(), [prize]);
  const group = useRef<T.Group>(null),
    score = useRef({ collected: 0, restart: 0 });
  useEffect(() => () => shape.dispose(), [shape]);
  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const s = score.current,
      t = gameClock.time;
    if (s.collected === 7 && t >= s.restart) s.collected = 0;
    for (const [i, { column, levels }] of goals.entries()) {
      const marker = group.current.children[i];
      const n = useTown.getState().town[column].length;
      marker.position.set(columnX(column), Math.max(levels, n) * bench.rise + 0.87 + 0.14 * Math.sin(t * 3 + i), bench.z);
      marker.rotation.y = 0.63 * Math.sin(t * 2 + i);
      marker.visible = !(s.collected & (1 << i));
      if (!marker.visible) continue;
      for (const p of players.values()) {
        if (!p.bot && !p.asleep && p.grounded && canBoard(p) && onRoof(i, p.position)) {
          s.collected |= 1 << i;
          marker.visible = false;
          emit('star', marker.position, { color: '#ffd65c', count: 12 });
          playBell(p.position);
          if (s.collected === 7) {
            s.restart = t + 15;
            for (const g of goals) burstConfetti([columnX(g.column), g.levels * bench.rise + 1, bench.z]);
          }
          break;
        }
      }
    }
    if (arch.current) {
      arch.current.visible = s.collected === 7;
      arch.current.scale.y = Math.max(0.001, Math.min(1, (s.restart - t) * 1.5, (15 + t - s.restart) * 1.75));
    }
    group.current.userData.stars = s.collected;
  });
  return (
    <>
      <mesh ref={arch} geometry={prize} position={[bench.x, 0, bench.z - 1.64]} visible={false}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group name="Daksterren" ref={group}>
        {goals.map(({ column }) => (
          <mesh key={column} geometry={shape}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

export function Workshop({ fleet }: { fleet: TruckState[] }) {
  const models = useMemo(() => colors.map((_, i) => piece(i)), []);
  const town = useTown((s) => s.town);
  const plans = useMemo(() => goals.map((goal) => plan(goal.levels)), []);
  useEffect(() => () => plans.forEach((m) => m.dispose()), [plans]);
  const stacks = useRef<T.Group>(null);
  useEffect(() => () => models.forEach((m) => m.dispose()), [models]);
  useGameFrame(() => {
    if (!stacks.current) return;
    for (const [i, node] of stacks.current.children.entries()) {
      if (!node.children.length) continue;
      const fade = [...players.values()].some(
        (p) =>
          !p.bot && !p.asleep && Math.abs(columnX(i) - p.position.x) < 2.1 && p.position.z < bench.z - 1 && p.position.z > bench.z - 11
      );
      for (const o of node.children) {
        const mat = (o as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>).material;
        mat.opacity = fade ? 0.21 : 1;
        mat.depthWrite = !fade;
      }
    }
  });
  return (
    <>
      <group name="Blokkenstad" ref={stacks} userData={{ town }}>
        {town.map((blocks, i) => (
          <group key={i} position={[columnX(i), 0, bench.z]}>
            {blocks.map((kind, j) => (
              <mesh key={j} position={[0, (j + 0.5) * bench.rise, 0]} geometry={models[kind]} castShadow receiveShadow>
                <meshLambertMaterial vertexColors transparent />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        {town.map((blocks, i) => {
          const h = blocks.length * bench.rise * 0.5;
          return h ? (
            <CuboidCollider key={i + ':' + blocks.length} position={[columnX(i), h, bench.z]} args={[1.015, h, 1.055]} />
          ) : null;
        })}
      </RigidBody>
      {models.map((model, i) => (
        <mesh
          key={i}
          geometry={model}
          rotation-x={-0.32}
          scale={i === hammer ? 0.78 : 0.66}
          position={[sampleX(i), 0.61, bench.paints]}
          castShadow
        >
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      {goals.map(({ column }, i) => (
        <mesh renderOrder={1} key={'goal' + column} geometry={plans[i]} position={[columnX(column), 0, bench.z - 0.69]}>
          <meshBasicMaterial vertexColors transparent opacity={0.8} depthWrite={false} />
        </mesh>
      ))}
      <Climb />
      {PLAYER_COLORS.map((_, slot) => (
        <Builder slot={slot} key={slot} fleet={fleet} models={models} />
      ))}
    </>
  );
}
