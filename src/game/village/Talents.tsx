import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { finaleOn } from '../finale';
import { emit } from '../fx';
import { plush, satin } from '../player/sculpt';
import { isPaused, useGame } from '../store';
import { createTalents, DIG_RESET, PRINTS, updateTalents } from './talent-actions';
import { makeBone, makeMound, makePaw, makePuddle, makeWool } from './talent-art';
import { Ribbon } from './talent-ribbon';
import { PUDDLE } from './talent-ground';

type Game = ReturnType<typeof createTalents>;

export function Biscuit({ spot }: { spot: Game['spots'][number] }) {
  const bone = useRef<T.Mesh>(null);
  const mound = useRef<T.Mesh>(null);
  const sparkle = useRef(0);
  const dirt = useMemo(makeMound, []);
  const treat = useMemo(() => makeBone(spot.treat === 'giant' ? '#f05456' : '#259a64'), [spot.treat]);
  useGameFrame((_, dt) => {
    const b = bone.current;
    const m = mound.current;
    if (!b || !m || dt <= 0) return;
    const now = gameNow();
    const age = now - spot.at;
    const ready = age >= DIG_RESET;
    const t = now * 0.003 + spot.x;
    const lift = Math.min(1, age / 900);
    m.scale.y = ready ? 1 : Math.max(0.15, 1 - lift * 4, 1 - (DIG_RESET - age) / 550);
    b.visible = ready || lift < 1;
    b.position.y = 0.43 + (ready ? 0.055 * Math.sin(t) : Math.sin(lift * Math.PI) * 2.65);
    b.rotation.set(-0.35, ready ? 0.24 * Math.sin(t * 0.8) : 2 * Math.PI * lift, 0.6 + 0.08 * Math.sin(t));
    b.scale.setScalar(ready ? 1 : Math.min(1.42, 5 * (1 - lift)));
    if (ready && now > sparkle.current) {
      sparkle.current = now + 1250;
      emit('star', [spot.x, 0.68, spot.z], {
        color: ['#ffdd55', '#fffaa8'],
        count: 2,
        speed: 0.45,
        up: 1.13,
        gravity: 0.9,
        life: 1.08,
        size: 0.14
      });
    }
  });
  return (
    <group position={[spot.x, 0, spot.z]}>
      <mesh geometry={dirt} material={plush} ref={mound} receiveShadow />
      <mesh geometry={treat} material={satin} ref={bone} castShadow />
    </group>
  );
}

export function Tracks({ game }: { game: Game }) {
  const prints = useRef<T.InstancedMesh>(null);
  const paw = useMemo(makePaw, []);
  const dummy = useMemo(() => new T.Object3D(), []);
  const color = useMemo(() => new T.Color(), []);
  useGameFrame(() => {
    const mesh = prints.current;
    if (!mesh) return;
    const now = gameNow();
    let used = 0;
    for (const f of game.prints) {
      const age = now - f.at;
      if (age <= 0 || age >= f.span) continue;
      dummy.position.set(f.x, 0.033, f.z);
      dummy.rotation.y = f.yaw;
      dummy.scale.setScalar(f.scale * Math.min(1, age / 90, (f.span - age) / 850));
      dummy.updateMatrix();
      mesh.setMatrixAt(used, dummy.matrix);
      mesh.setColorAt(used, color.set(f.color));
      used++;
    }
    mesh.count = used;
    if (used) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  });
  return (
    <instancedMesh ref={prints} args={[paw, undefined, PRINTS]} frustumCulled={false}>
      <meshBasicMaterial />
    </instancedMesh>
  );
}

// A woolly swimming ring grows around a wet sheep until it shakes itself dry.
function Wool({ game, slot }: { game: Game; slot: number }) {
  const wool = useMemo(makeWool, []);
  const mesh = useRef<T.Mesh>(null);
  const material = useRef<T.MeshLambertMaterial>(null);
  useGameFrame(() => {
    const m = mesh.current;
    const mat = material.current;
    const now = gameNow();
    if (!m || !mat) return;
    const track = game.tracks.get(slot);
    m.visible = !!track && (track.wet > now || track.wool > now);
    if (!track || !m.visible) return;
    m.position.copy(track.p.position);
    m.rotation.y = now * 0.003;
    const wet = track.wet > now;
    const r = wet ? 1.06 : 1.25;
    m.scale.setScalar(track.p.size * r * (1 + 0.056 * Math.sin(now * 0.016)));
    mat.color.set(wet ? '#9ae6ff' : '#ffffff');
  });
  return (
    <mesh ref={mesh} geometry={wool} visible={false}>
      <meshLambertMaterial ref={material} vertexColors />
    </mesh>
  );
}

export function Talents() {
  const game = useMemo(createTalents, []);
  const puddle = useMemo(makePuddle, []);
  const players = useGame((s) => s.players);
  // R3F's normal callbacks (player and ride movement) use priority zero.
  // Read their final noise timestamps once, before the game draws at priority 1.
  useGameFrame((_, dt) => {
    const state = useGame.getState();
    if (dt > 0 && state.phase === 'play' && !isPaused(state) && !finaleOn()) updateTalents(game);
  }, 0.25);
  return (
    <>
      {game.spots.map((s) => (
        <Biscuit key={s.x} spot={s} />
      ))}
      <mesh geometry={puddle} position={[PUDDLE.x, 0, PUDDLE.z]} material={satin} receiveShadow />
      <Tracks game={game} />
      {players.map((p) => !p.bot && <Ribbon key={p.slot} game={game} slot={p.slot} />)}
      {players.map(
        (p) => !p.bot && (p.species === 'sheep' || p.species === 'unisheep') && <Wool key={p.slot} game={game} slot={p.slot} />
      )}
    </>
  );
}
