import { LabelSprite } from '../nameplates';
import { stunt } from '../play/Stunts';
import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { playXylo, playBoing, playClack, playGiggle } from '../audio';
import { getInput, type SourceId } from '../input';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import { makeCue } from '../noiseCue';
import { pieceArt, shelfX, shelfZ, MovingDeck, pieceLevel } from './PlayPieces';
import { special, plots, lotTarget, changeLot, paintX, paintZ, useLot } from './lot';
import { bench, hammer, height } from './workshop';
import { colors } from './workshop-art';
import type { TruckState } from './Works';
import { Parts } from './toys';

function mat() {
  const m = new Parts();
  for (const [i, p] of plots.entries()) {
    m.box('#194f62', [p.x, 0.025, p.z], [2.075, 0.05, 2.075]);
    m.box(i % 2 ? '#66ceb9' : '#8de1c7', [p.x, 0.06, p.z], [1.99, 0.04, 1.99], 0.022);
    for (const x of [-0.47, 0.47]) m.disc('#b4f8d4', [p.x + x, 0.09, p.z], 0.3, 0.04);
  }
  for (let i = 0; i <= hammer; i++) m.disc(colors[i], [paintX(i), 0.06, paintZ], 1.11, 0.12);
  return m.merge();
}

type Chip = { x: number; y: number; z: number; at: number; kind: number; angle: number; speed: number };
const rise = bench.rise;
const buttons = (p: PlayerRuntime) => getInput(p.source as SourceId);

export function FreeBuild({ fleet, models: bricks }: { fleet: TruckState[]; models: T.BufferGeometry[] }) {
  const pieces = useMemo(() => Array.from({ length: 8 }, (_, k) => pieceArt(k)), []);
  useEffect(() => () => pieces.forEach((g) => g.dispose()), [pieces]);
  const models = [...bricks.slice(0, hammer + 1), ...pieces];
  const cells = useLot((s) => s.cells);
  const pad = useMemo(mat, []);
  const tools = useMemo(
    () =>
      PLAYER_COLORS.map((_, i) => ({
        cue: makeCue(),
        kind: i % hammer,
        selected: -1,
        from: -1,
        until: 0,
        combo: 0,
        owner: null as PlayerRuntime | null
      })),
    []
  );
  const hints = useRef<T.Group>(null),
    debris = useRef<T.Group>(null),
    stacks = useRef<T.Group>(null);
  const state = useMemo(() => ({ bounced: new WeakMap<PlayerRuntime, number>(), chips: [] as Chip[] }), []);
  useEffect(
    () => () => {
      pad.dispose();
      tools.forEach((t) => t.cue.map.dispose());
    },
    [tools, pad]
  );
  useGameFrame((_, dt) => {
    if (!hints.current || !debris.current || !stacks.current || !dt) return;
    const t = gameClock.time;
    const people = Array.from(players.values());
    const current = useLot.getState().cells;
    // Keep the walkable back side visible under a tall roof.
    stacks.current.children.forEach((column, i) => {
      const tile = plots[i];
      const fade = people.some(
        (p) =>
          !p.bot &&
          !p.asleep &&
          Math.abs(p.position.x - tile.x) < 2 &&
          p.position.z < tile.z - 1 &&
          p.position.z > tile.z - 10 &&
          p.position.y < current[i].length * rise + 1
      );
      for (const [j, mesh] of column.children.entries()) {
        const k = cells[i][j] - hammer - 1;
        if (k === 2) mesh.rotation.x = 0.36 * Math.sin(3 * t);
        if (k === 7) mesh.position.y = j * rise + 0.54 + 0.64 * (1 + Math.sin(2.4 * t));
        const material = (mesh as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>).material;
        material.opacity = fade ? 0.21 : 1;
        material.depthWrite = !fade;
      }
    });
    for (const group of hints.current.children) group.visible = false;
    for (const p of people) {
      if (p.bot || p.asleep || useGame.getState().players.some((child) => child.slot === p.slot && child.picking)) continue;
      const { x, y, z } = p.position;
      if (x > -24 || z < -0.45 || z > 17.45) continue;
      const truck = fleet.find((c) => c.riders.includes(p));
      const tool = tools[p.slot];
      if (tool.owner !== p) {
        tool.owner = p;
        tool.kind = p.slot % hammer;
        tool.from = -1;
        tool.combo = 0;
      }
      if (!truck) {
        if (!canBoard(p)) continue;
        if (y < 1.6 && Math.abs(z - shelfZ) < 1)
          for (let k = 0; k < 8; k++) {
            if (Math.abs(x - shelfX(k)) < 1 && tool.kind !== k + hammer + 1) {
              tool.kind = k + hammer + 1;
              tool.selected = t;
              playXylo(k, p.position);
              ring(p.position, { radius: 1, color: '#ffe531' });
            }
          }
        if (y < 1.6 && (t - tool.selected > 1.25 || buttons(p).pressed.noise) && Math.abs(z - paintZ) < 1.17)
          for (let k = 0; k <= hammer; k++) {
            if (Math.hypot(x - paintX(k), z - paintZ) > 1.16 || k === tool.kind) continue;
            tool.kind = k;
            ring([paintX(k), 0.2, paintZ], { color: colors[k], radius: 1.28 });
            playXylo(k, p.position);
          }
        // Any yellow smile block becomes a reusable spring. Walk onto it or
        // land on it from another tower. A held button isn't required.
        if ((state.bounced.get(p) ?? 0) <= t && p.velocity.y <= 0.1) {
          const floor = plots.findIndex((point) => Math.abs(point.x - x) < 1 && Math.abs(point.z - z) < 1);
          const stack = current[floor];
          if (p.grounded && !stack?.length) tool.from = -1;
          if (stack?.length && special(stack.at(-1)) && y > (stack.length - 1) * rise && y < stack.length * rise + 1.9 && p.grounded) {
            const k = stack.at(-1)! - hammer - 1;
            if (k === 1 || k === 2) {
              p.hop(k === 1 ? 15 : 11);
              playBoing(p.position);
              state.bounced.set(p, t + 0.62);
            }
            if ((k === 3 || k === 6) && Math.hypot(buttons(p).x, buttons(p).z) > 0.2) {
              const d = k === 6 ? 5.4 : 3.2;
              const to = p.position.clone();
              to.x += d * buttons(p).x;
              to.z += d * buttons(p).z;
              p.launchTo(to, y + 0.52);
              state.bounced.set(p, t + 0.62);
              ring(p.position, { radius: 1.75, color: '#fff74b' });
            }
          }
          if (stack?.length && y > stack.length * rise && y < stack.length * rise + 1.05) {
            // Bounce across the roofs you designed. Repeating the same spring is
            // safe, while steering to a new one makes the next leap higher.
            const transfer = tool.from >= 0 && tool.from !== floor && t < tool.until;
            if (transfer) {
              stunt(p, 'bounce');
              tool.combo = Math.min(3, tool.combo + 1);
              burstConfetti(p.position, 12 * tool.combo, 4);
              playXylo(3 + tool.combo, p.position);
            } else tool.combo = 0;
            tool.from = -1;
            if (stack.at(-1) === 2) {
              tool.from = floor;
              tool.until = t + 2;

              state.bounced.set(p, t + 0.52);
              p.hop(12.5 + tool.combo * 1.25);
              playBoing(p.position, 1.23);
              emit('star', p.position, { count: 12, color: colors[2] });
            }
          }
        }
      }
      const i = truck ? lotTarget(truck.x, truck.z, truck.yaw, true) : lotTarget(x, z, p.facing);
      const kind = truck ? (truck.cargo < 0 ? hammer : truck.cargo % hammer) : tool.kind;
      const group = hints.current.children[p.slot];
      const [chip, preview, cue] = group.children as [T.Mesh, T.Mesh, T.Sprite];
      group.visible = true;
      for (const o of group.children) o.layers.set(hintLayer(p.slot));
      chip.geometry = models[kind];
      chip.position.set(x - 0.73, y + 1.66, z);
      preview.visible = cue.visible = i !== -1;
      if (i < 0) continue;
      const tile = plots[i],
        stack = useLot.getState().cells[i],
        remove = kind === hammer;
      const stop =
        (remove ? !stack.length : stack.length >= height || special(stack.at(-1))) ||
        people.some(
          (q) => Math.abs(tile.x - q.position.x) < 1.09 + 0.54 * q.size && Math.abs(tile.z - q.position.z) < 1.09 + 0.54 * q.size
        ) ||
        fleet.some((c) => Math.abs(c.x - tile.x) < 2.4 && Math.abs(c.z - tile.z) < 2.4);
      preview.geometry = models[kind];
      preview.position.set(tile.x, (stack.length + 0.5) * rise + 0.13 * Math.sin(t * 5), tile.z);
      const mat = preview.material as T.MeshBasicMaterial;
      mat.color.set(stop ? '#f44045' : '#ffffff');
      mat.opacity = stop ? 0.28 : 0.65;
      cue.visible = !stop;
      cue.position.set(x + 0.8, y + 1.86, z);
      tool.cue.paint(p.source as SourceId, p.slot);
      if (!buttons(p).pressed.noise || (truck && t - truck.tip < 0.7)) continue;
      if (stop || !changeLot(i, kind)) {
        playClack(p.position);
        ring([tile.x, 0.14, tile.z], { color: '#ff6e36', radius: 1.25 });
        continue;
      }
      if (truck) {
        truck.tip = t;
        truck.cargo = remove && !special(stack.at(-1)) ? stack[stack.length - 1] : -1;
      }
      const point = new T.Vector3(tile.x, stack.length * rise + 0.55, tile.z);
      if (remove) {
        stack.forEach((block, j) =>
          state.chips.push({ x: tile.x, y: (j + 0.5) * rise, z: tile.z, at: t, kind: block, angle: 2.4 * j + t, speed: 2.6 + j * 0.76 })
        );
        playGiggle(point);
        emit('puff', point, { count: 20, up: 3, speed: 4 });
      } else {
        playXylo(stack.length + 2, point);
        emit('star', point, { count: 9, color: colors[kind] });
      }
    }
    // Bounded ballistics. Reuse a fallen piece by running through it or
    // catching it with an empty lorry before it shrinks away.
    const chips = state.chips;
    if (chips.length > 24) chips.splice(0, chips.length - 24);
    debris.current.children.forEach((o, i) => {
      const item = chips[i];
      o.visible = !!item;
      if (!item) return;
      const age = t - item.at;
      const impact = (5 + Math.sqrt(25 + 34 * item.y)) / 17;
      const travel = Math.min(age, impact + 0.35) * item.speed;
      const h = age < impact ? item.y + 5 * age - 8.5 * age * age : Math.max(0, 3 * (age - impact) - 8.5 * (age - impact) ** 2);
      o.position.set(item.x + travel * Math.sin(item.angle), 0.3 + h, item.z + travel * Math.cos(item.angle));
      o.rotation.set(travel, travel * 0.7, 0);
      o.scale.setScalar(0.43 * Math.max(0, Math.min(1, 5 - age)));
      (o as T.Mesh).geometry = models[item.kind];
      if (age < impact) return;
      const truck = fleet.find((c) => c.riders.length && c.cargo < 0 && Math.hypot(c.x - o.position.x, c.z - o.position.z) < 2.35);
      const child = people.find((p) => !p.bot && !p.asleep && canBoard(p) && p.position.distanceTo(o.position) < 1.25);
      if (truck && !special(item.kind)) truck.cargo = item.kind;
      else if (child) tools[child.slot].kind = item.kind;
      if (truck || child) {
        item.at = -Infinity;
        playClack(o.position);
        o.visible = false;
      }
    });
    for (let i = chips.length - 1; i >= 0; i--) if (t - chips[i].at > 5) chips.splice(i, 1);
  });
  return (
    <>
      <mesh geometry={pad} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={stacks} name="Bouwveld" userData={{ cells }}>
        {cells.map((stack, i) => (
          <group key={i} position={[plots[i].x, 0, plots[i].z]}>
            {stack.map((kind, j) => (
              <mesh key={j} position={[0, j * rise + pieceLevel(kind - hammer - 1), 0]} geometry={models[kind]} castShadow receiveShadow>
                <meshLambertMaterial vertexColors transparent />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {cells.map((stack, i) => {
        if (!stack.length) return null;
        const { x, z } = plots[i],
          k = stack.at(-1)! - hammer - 1;
        const base = (stack.length - (k >= 0 ? 1 : 0)) * rise;
        return (
          <group key={i + ':' + stack.join('-')}>
            <RigidBody type="fixed" colliders={false}>
              {base > 0 && <CuboidCollider position={[x, base / 2, z]} args={[1.015, base / 2, 1.025]} />}
              {(k === 0 || k === 3) && (
                <CuboidCollider position={[x, base + 0.54, z]} rotation={[k === 0 ? 0.45 : -0.45, 0, 0]} args={[0.99, 0.084, 1.1]} />
              )}
              {(k === 1 || k === 6) && (
                <CuboidCollider position={[x, base + (k === 1 ? 0.07 : 0.09), z]} args={[1, k === 1 ? 0.07 : 0.09, 1]} />
              )}
              {(k === 4 || k === 5) && (
                <>
                  <CuboidCollider position={[x, base + 1.66, z]} args={[1, 0.08, 1]} />
                  {[-1, 1].map((d) => (
                    <CuboidCollider key={d} position={[x + d * 0.92, base + 0.82, z]} args={[0.09, 0.82, 0.98]} />
                  ))}
                </>
              )}
            </RigidBody>
            {(k === 2 || k === 7) && <MovingDeck index={i} k={k} y={base + 0.54} />}
          </group>
        );
      })}
      {pieces.map((g, k) => (
        <mesh key={'s' + k} position={[shelfX(k), 0.37, shelfZ]} scale={0.65} geometry={g}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      {bricks.map((m, i) => (
        <mesh key={i} position={[paintX(i), 0.68, paintZ]} geometry={m} scale={0.65} rotation-x={-0.32}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
      <group ref={hints}>
        {tools.map(({ cue }, i) => (
          <group key={i} visible={false}>
            <mesh geometry={models[0]} scale={0.47}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={models[0]}>
              <meshBasicMaterial vertexColors transparent depthWrite={false} />
            </mesh>
            <LabelSprite scale={1.04}>
              <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} toneMapped={false} />
            </LabelSprite>
          </group>
        ))}
      </group>
      <group name="Brokstukken" ref={debris}>
        {Array.from({ length: 24 }, (_, i) => (
          <mesh key={i} visible={false} geometry={models[0]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}
