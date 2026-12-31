import { LabelSprite } from '../nameplates';
import {recordPlay} from '../playStats';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import * as T from 'three';
import { playClack, playBoing, playSlideWhistle, playBell, playXylo } from '../audio';
import { useGameFrame, gameClock } from '../clock';
import { emit, burstConfetti, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, debugInfo, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import { Prop } from '../world/Prop';
import { useSeeThrough } from '../world/seeThrough';
import { makeMat } from './mat';
import * as toys from './toys';
import { Truck } from './Truck';
import { makeCue, Workshop } from './WorkshopScene';
import { assistance, practice } from '../assist';
import { Works, type TruckState } from './Works';

const top = new T.Vector3(-1, 0.245, -4);
const pedestal = new T.Vector3(-11, 0.941, -4);
const switchCentre = new T.Vector3(-6, 0.29, -2);
const launch = new T.Vector3(1.7, 0, -1);
const smooth = T.MathUtils.smoothstep;
const level = 0.973;
const active = (p: PlayerRuntime) => !p.bot && !p.asleep && !useGame.getState().players.find((info) => info.slot === p.slot)?.picking;
const free = (p: PlayerRuntime) => active(p) && canBoard(p);
const at = (p: PlayerRuntime, x: number, z: number, r: number) => p.position.y < 2.1 && Math.hypot(p.position.x - x, p.position.z - z) < r;

function Site() {
  const mat = useMemo(makeMat, []);
  const art = useMemo(
    () => ({
      gate: toys.gate(),
      pad: toys.pad(),
      mast: toys.base(),
      supply: toys.supply(),
      foundation: toys.towerBase()
    }),
    []
  );
  useEffect(
    () => () => {
      mat.dispose();
      for (const mesh of Object.values(art)) mesh.dispose();
    },
    [mat, art]
  );
  const mast = useRef<T.Mesh>(null);
  useSeeThrough(mast, -6, -7, 1.3);
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-6, 3, -7]} args={[1.18, 3, 1.17]} />
        <mesh position-y={0.012} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[90, 90]} />
          <meshLambertMaterial map={mat} transparent depthWrite={false} />
        </mesh>
        <mesh ref={mast} geometry={art.mast} position={[-6, 0, -7]} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.pad} position={[-6, 0, -2]} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.supply} position={[-11, 0, -4]} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.foundation} position={[-1, 0, -4]} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </RigidBody>
      {[-16, 16].map((x) => (
        <Gate key={x} x={x} geo={art.gate} />
      ))}
      {[-12, -10, -8, 8, 10, 12].map((x) => (
        <Prop key={x} kind="cone" position={[x, 0.43, 12.266]} />
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Prop kind="barrel" position={[12 * s, 0.6, -11.21]} />
          <Prop kind="crate" position={[10.814 * s, 0.69, -11.27]} />
          <Prop kind="crate" position={[9.52 * s, 0.65, -11.32]} />
          <Prop kind="crate" position={[10.112 * s, 1.9, -11.39]} />
          <Prop kind="ball" color={s < 0 ? toys.cherry : toys.sea} position={[11.3 * s, 0.33, 1.335]} />
        </group>
      ))}
    </>
  );
}

function Gate({ x, geo }: { x: number; geo: T.BufferGeometry }) {
  const node = useRef<T.Mesh>(null);
  useSeeThrough(node, x, 0, 3.54, 0.18);
  return (
    <mesh ref={node} geometry={geo} position={[x, 0, 0]} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

type Brick = { color: number; slots: number[]; from: T.Vector3; elapsed: number; duration: number; placed: boolean };
function createGame() {
  return {
    bricks: [] as Brick[],
    fleet: [] as TruckState[],
    launches: 0,
    lift: -1,
    angle: -toys.sweepAngle,
    cycle: -1,
    color: 0,
    returning: -1,
    lastAngle: 0,
    missedUntil: 0,
    aligned: false,
    helper: null as PlayerRuntime | null,
    passenger: null as PlayerRuntime | null,
    add(color: number, slots: number[], from: T.Vector3, duration: number) {
      if (this.bricks.length >= 5 || this.lift >= 0) return false;
      this.bricks.push({ color, slots: [...slots], from: from.clone(), elapsed: 0, duration, placed: false });
      return true;
    }
  };
}
export type BuildGame = ReturnType<typeof createGame>;

function Tower({ game, blocks }: { game: BuildGame; blocks: T.BufferGeometry[] }) {
  const rocket = useMemo(toys.rocket, []);
  const preview = useRef<T.Group>(null);
  const stacks = useRef<T.Group>(null);
  useSeeThrough(stacks, -1, -4, 0.993);
  useGameFrame((_, dt) => {
    const node = stacks.current;
    if (!node || !dt) return;
    const bricks = game.bricks;
    for (let i = 0; i < 5; i++) {
      const brick = bricks[i],
        mesh = node.children[i] as T.Mesh;
      mesh.visible = !!brick;
      if (!brick) continue;
      brick.elapsed += dt;
      const t = Math.min(1, brick.elapsed / brick.duration);
      mesh.geometry = blocks[brick.color];
      mesh.position.copy(brick.from).lerp(top, t);
      mesh.position.y += t * (0.465 + level * i) + Math.sin(Math.PI * t) * Math.min(5, brick.duration * 2.15);
      mesh.rotation.y = (1 - t) * Math.PI * 2;
      if (t === 1 && !brick.placed) {
        brick.placed = true;
        emit('star', mesh.position, { count: 7, color: toys.shades[brick.color], up: 3, speed: 2.33 });
        playXylo(i + 2, mesh.position);
      }
    }
    const ready = bricks.length >= 3 && bricks.every((b) => b.placed) && bricks.some((b) => b.slots.length);
    if (ready) {
      // A shared tower counts for every child who worked on it.
      for (const b of bricks) for (const slot of b.slots) if (players.has(slot)) discover('tower', slot);
      for (const b of bricks) b.slots.length = 0;
      if (bricks.length === 5 && game.lift < 0) {
        game.lift = 0;
        recordPlay('Kraan', 'goal');
        game.launches++;
        playSlideWhistle('up', top);
        burstConfetti([-1, 4.7, -4]);
      }
    }
    if (preview.current) {
      const plan = preview.current;
      plan.visible = bricks[2]?.placed === true;
      for (let i = 0; i < 2; i++) {
        const ghost = plan.children[i] as T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>;
        ghost.visible = !bricks[i + 3] && !(game.cycle >= 0 && game.returning < 0 && bricks.length === i + 3);
        ghost.material.opacity = 0.29 + 0.13 * Math.cos(gameClock.time * 3.2 - i);
      }
      plan.children[2].position.y = 6.55 + 0.088 * Math.sin(gameClock.time * 4);
      plan.children[2].rotation.z = 0.15 * Math.cos(gameClock.time * 3);
      plan.position.y = node.position.y;
    }
    if (game.lift < 0) return;
    game.lift += dt;
    const t = game.lift;
    node.rotation.z = 0.034 * Math.sin(t * 46) * Math.max(0, 1 - t);
    node.position.y = Math.pow(Math.max(0, t - 0.65), 2) * 13;
    if (t < 1.6)
      emit('puff', [-1, node.position.y + 0.1, -4], {
        color: ['#fff1c8', '#fcb554'],
        count: 2,
        up: 1,
        gravity: 1,
        spread: 1.04,
        speed: 3
      });
    if (t >= 1.8) {
      game.lift = -1;
      bricks.length = 0;
      node.position.y = 0;
      node.children.forEach((m) => {
        m.visible = false;
      });
    }
  });
  return (
    <>
      <group ref={preview} name="Rocket preview" visible={false}>
        {[3, 4].map((i) => (
          <mesh key={i} position={[-1, top.y + 0.465 + level * i, -4]} geometry={blocks[0]}>
            <meshBasicMaterial transparent depthWrite={false} color="#ecffff" />
          </mesh>
        ))}
        <mesh position={[-1, 6.55, -4]} geometry={rocket}>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
      <group ref={stacks}>
        {Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} visible={false} geometry={blocks[0]} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Crane({ game, blocks }: { game: BuildGame; blocks: T.BufferGeometry[] }) {
  const art = useMemo(() => ({ arm: toys.arm(), magnet: toys.magnet(), button: toys.stepButton() }), []);
  const boom = useRef<T.Mesh>(null),
    magnet = useRef<T.Mesh>(null),
    rope = useRef<T.Mesh>(null),
    block = useRef<T.Mesh>(null),
    button = useRef<T.Mesh>(null);
  const position = useMemo(() => new T.Vector3(), []);
  const cues = useMemo(() => Array.from({ length: 4 }, makeCue), []);
  const buttons = useRef<T.Group>(null);
  const target = useRef<T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>(null);
  const guide = useRef<T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>(null);
  const shadow = useRef<T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>>(null);
  useSeeThrough(boom, -6, -4, 5.75, 0.215);
  useEffect(
    () => () => {
      game.passenger?.hold(null);
      for (const cue of cues) cue.map.dispose();
      for (const g of Object.values(art)) g.dispose();
    },
    [game, art, cues]
  );

  useGameFrame((_, dt) => {
    if (!dt || !boom.current || !magnet.current || !rope.current || !block.current || !button.current) return;
    const t = gameClock.time;
    const operators = [...players.values()].filter((p) => free(p) && at(p, -6, -2, 1.72));
    button.current.position.y = operators.length ? -0.096 : 0.068 + 0.042 * Math.sin(5 * t);
    const s = game;
    if (s.cycle < 0 && s.lift < 0 && operators.length && s.bricks.length < 5) {
      s.cycle = 0;
      s.helper = null;
      s.missedUntil = 0;
      playBell(switchCentre);
      ring(switchCentre, { radius: 2.6, color: toys.gold });
      // Keep the conveyor ride available while another child aims the crane.
      for (const p of players.values()) {
        if (!free(p) || !at(p, -11, -4, 1.48)) continue;
        s.passenger = s.helper = p;
        boarded(p);
        break;
      }
    }
    if (s.cycle >= 0) s.cycle += dt;
    const u = s.cycle;
    const idle = u < 0;
    const carrying = !idle && s.returning < 0;
    // The operator watches the magnet itself. Its first pass is slow, then
    // each new block swings a little faster. No deadline or dropped progress.
    const n = s.bricks.length;
    const beat = 1.21 + 0.21 * n;
    const sweep = toys.sweepAngle;
    const delta = u - 1.73;
    const overshoot = 0.51;
    if (carrying) {
      // Approach the stack at the same angular speed as the first crossing.
      const k = Math.max(0, Math.min(1, (u - 0.32) / 1.41));
      s.angle =
        delta < 0
          ? sweep * (smooth(k, 0, 1) * 2 - 1) + overshoot * beat * 1.41 * k * k * (k - 1)
          : sweep + overshoot * Math.sin(delta * beat);
    } else if (s.returning >= 0) {
      s.returning += dt;
      s.angle = T.MathUtils.lerp(s.lastAngle, -sweep, smooth(s.returning, 0, 0.86));
    } else s.angle = -sweep;
    boom.current.rotation.y = s.angle;
    position.set(-6 + Math.sin(s.angle) * toys.reach, 0, -7 + Math.cos(s.angle) * toys.reach);
    const pickY = pedestal.y + 0.785;
    const peak = 5.857;
    position.y = idle
      ? pickY + 0.43 + 0.142 * Math.sin(2 * t)
      : pickY + (peak - pickY) * smooth(u, 0.046, 0.654) - (peak - pickY - 0.43) * smooth(s.returning, 0.53, 1);
    rope.current.position.copy(position);
    rope.current.position.y = (position.y + 6.46) * 0.5;
    rope.current.scale.y = 6.46 - position.y;
    magnet.current.position.copy(position);
    magnet.current.rotation.y = s.angle;
    block.current.visible = idle || carrying;
    block.current.geometry = blocks[s.color];
    block.current.position.copy(idle ? pedestal : position);
    if (!idle) block.current.position.y -= 0.785;
    block.current.rotation.z = idle ? 0 : 0.038 * Math.sin(5 * u);

    const waiting = carrying && !operators.length && u < 1.25;
    const aiming = carrying && operators.length > 0 && n < 5 && s.lift < 0;
    const offset = Math.hypot(position.x - top.x, position.z - top.z);
    const help = operators.reduce((best, p) => Math.max(best, assistance(p.slot)), 0);
    const aligned = aiming && offset <= 1.1 + 0.64 * help;
    if (aligned && !s.aligned) playXylo(4 + n, top);
    s.aligned = aligned;
    const missed = t < s.missedUntil && !aligned;
    const hue = aligned ? '#19ff8c' : missed ? '#ff7555' : '#ffd353';
    const y = top.y + level * n;
    // A landing silhouette shows where the brick belongs. Its moving shadow
    // tracks the magnet, including when a tall stack hides the floor.
    const rim = target.current,
      next = guide.current,
      dot = shadow.current;
    rim.visible = next.visible = dot.visible = aiming;
    if (aiming) {
      rim.position.set(top.x, y + 0.07, top.z);
      rim.material.color.set(hue);
      rim.scale.setScalar(aligned ? 1.06 + 0.05 * Math.sin(t * 18) : 1);
      next.position.set(top.x, y + 0.465, top.z);
      next.material.color.set(aligned ? '#60ffc9' : '#fff8ce');
      next.material.opacity = aligned ? 0.58 : 0.24 + 0.07 * Math.sin(t * 5);
      dot.position.set(position.x, y + 0.11, position.z);
      dot.material.color.set(hue);
    }
    for (const child of buttons.current.children) child.visible = false;
    if (aiming) {
      for (const [i, p] of operators.entries()) {
        const cue = buttons.current.children[p.slot] as T.Sprite;
        cues[p.slot].paint(p.source as SourceId, p.slot);
        cue.visible = true;
        cue.position.set(-6 + (i - (operators.length - 1) / 2) * 1.48, 2.52 + (aligned ? 0.08 * Math.sin(16 * t) : 0), -1.6);
        cue.scale.setScalar(aligned ? 1.46 : 1.02);
        cue.material.opacity = aligned ? 1 : 0.68;
        cue.material.color.set(aligned ? '#82ffba' : '#ffffff');
      }
    }
    const driver = aiming && operators.find((p) => getInput(p.source as SourceId).pressed.noise);
    let release = !waiting && carrying && !aiming;
    if (driver && (aligned || !missed)) recordPlay('Kraan','attempt');
    if (driver && aligned) {
      const crew = [driver];
      if (s.helper && players.get(s.helper.slot) === s.helper && active(s.helper)) crew.push(s.helper);
      if (
        s.add(
          s.color,
          crew.map((p) => p.slot),
          block.current.position,
          0.44
        )
      ) {
        for (const p of crew) discover('crane', p.slot);
        recordPlay('Kraan','success');
        practice(driver.slot, 'success');
        ring([top.x, y + 0.2, top.z], { radius: 2.2, color: '#5bffab' });
        s.color = (s.color + 1) % blocks.length;
        release = true;
      }
    } else if (driver && !missed) {
      playClack(position);
      practice(driver.slot, 'retry');
      emit('puff', block.current.position, { color: '#ffd690', count: 6, speed: 1.55, up: 0.8 });
      s.missedUntil = t + 0.42;
    }
    if (release) {
      s.returning = 0;
      s.lastAngle = s.angle;
      block.current.visible = false;
      s.aligned = false;
    }
    if (s.passenger) {
      const p = s.passenger;
      const aboard = rider(p.slot) === p && active(p);
      if (!aboard || (readyToHopOff(p) && getInput(p.source as SourceId).pressed.jump) || u > 1.18) {
        p.hold(null);
        if (aboard) {
          p.launchTo(launch, Math.max(7, p.position.y + 2.32));
          playBoing(p.position);
        }
        s.passenger = null;
      } else {
        position.x += 1.02;
        position.y -= 0.036;
        p.hold(position, false, 0.066);
      }
    }
    if (s.returning > 1) {
      s.returning = -1;
      s.cycle = -1;
      playClack(pedestal);
    }
  });
  return (
    <>
      <group ref={buttons}>
        {cues.map((cue, i) => (
          <LabelSprite key={i} name={'Crane cue ' + i} visible={false} renderOrder={4}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} transparent />
          </LabelSprite>
        ))}
      </group>
      <mesh ref={target} visible={false} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.16, 1.43, 36]} />
        <meshBasicMaterial />
      </mesh>
      <mesh ref={guide} visible={false} geometry={blocks[0]}>
        <meshBasicMaterial transparent depthWrite={false} />
      </mesh>
      <mesh ref={shadow} visible={false} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.53, 16]} />
        <meshBasicMaterial transparent opacity={0.88} depthWrite={false} />
      </mesh>
      <mesh ref={boom} geometry={art.arm} position={[-6, 6.244, -7]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={button} geometry={art.button} position={[-6, 0, -2]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={rope}>
        <cylinderGeometry args={[0.041, 0.041, 1, 7]} />
        <meshLambertMaterial color={toys.ink} />
      </mesh>
      <mesh ref={magnet} geometry={art.magnet} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={block} geometry={blocks[0]} position={pedestal} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

export function Yard() {
  const game = useMemo(createGame, []);
  const blocks = useMemo(() => toys.shades.map(toys.brick), []);
  useEffect(() => {
    debugInfo.yard = game;
    return () => {
      delete debugInfo.yard;
      blocks.forEach((b) => b.dispose());
    };
  }, [game, blocks]);
  return (
    <>
      <Site />
      <Workshop fleet={game.fleet} />
      <Tower game={game} blocks={blocks} />
      <Crane game={game} blocks={blocks} />
      <Works blocks={blocks} fleet={game.fleet} />
      <Truck game={game} blocks={blocks} />
      <Truck game={game} blocks={blocks} quarry />
    </>
  );
}
