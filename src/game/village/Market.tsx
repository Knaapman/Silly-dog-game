import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as T from 'three';
import { playChomp, playPoof, playSneeze, playSplat } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { emit, poof, ring } from '../fx';
import type { Vec3 } from '../layout';
import { melonTexture } from '../materials';
import { paintAnimal, SNOW_PAINT } from '../paint';
import { allocPropId, canBoard, players, registerFood, registerStatic, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { Prop } from '../world/Prop';
import { useSeeThrough } from '../world/seeThrough';
import { discover } from './book';
import { ShoppingCart } from './market-cart';
import { marketStall } from './market-models';

const active = (p: PlayerRuntime) => {
  const game = useGame.getState();
  return game.phase === 'play' && !p.bot && !p.asleep && !game.players.find((info) => info.slot === p.slot)?.picking;
};

const MELONS = new T.Vector3(12, 1, -8);
const FRIDGE = new T.Vector3(17.8, 1.3, -12.1);
const ICE = ['#7fdeff', '#bbf7ff', '#f4faff'];
const JUICE = ['#ff4a57', '#ffa683', '#8bbb34'];

const pile: { position: Vec3; velocity: Vec3 }[] = [];
for (let row = 0; row < 4; row++)
  for (let i = 0; i < 4 - row; i++) {
    const side = i - (3 - row) / 2;
    pile.push({
      position: [MELONS.x + side, 0.61 + 0.83 * row, MELONS.z],
      velocity: [side * 4, 4 + row * 2.7 + i, (i + row) % 2 === 0 ? -3.2 - row : 4.5 + row]
    });
  }

// Keep the balancing act intact until disturbed. Then every fruit becomes a real,
// edible physics prop that can roll, burst, or get batted at another player.
function Melons() {
  const [falling, setFalling] = useState(false);
  const [eaten, setEaten] = useState<number[]>([]);
  const restock = useRef(0);

  const knock = (slot: number, licked = false) => {
    const p = players.get(slot);
    if (!p || !active(p) || restock.current) return;
    restock.current = gameNow() + 15000;
    setFalling(true);
    setEaten(licked ? [0] : []);
    if (licked) {
      p.feed();
      playChomp(p.position);
    }
    emit('chunk', MELONS, { color: JUICE, count: 22, up: 10, speed: 5 });
    emit('drop', MELONS, { color: JUICE, count: 24, up: 6, speed: 6 });
    playSplat(MELONS);
    discover('crash', slot);
  };

  useEffect(() => {
    const off = registerStatic({ id: allocPropId(), position: MELONS, radius: 1.55, onBonk: (slot) => knock(slot) });
    const food = registerFood({ position: MELONS, radius: 1.25, enabled: !falling, eat: (slot) => knock(slot, true) });
    return () => {
      off();
      food.unregister();
    };
  }, [falling]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    let close = false;
    for (const p of players.values()) {
      if (!active(p)) continue;
      if (Math.abs(p.position.x - MELONS.x) > 2.43 || Math.abs(p.position.z - MELONS.z) > 1.16 || p.position.y > 3.74) continue;
      close = true;
      knock(p.slot);
    }
    if (!close && restock.current && gameNow() >= restock.current) {
      poof(MELONS, '#d7f684');
      playPoof(MELONS);
      restock.current = 0;
      setFalling(false);
    }
  });

  if (!falling) return <Tower />;
  return (
    <>
      {pile.map(
        ({ position, velocity }, i) =>
          !eaten.includes(i) && (
            <Prop
              key={i}
              kind="melon"
              position={position}
              velocity={velocity}
              edible
              splatty
              onEaten={() => setEaten((xs) => [...xs, i])}
            />
          )
      )}
    </>
  );
}

function Tower() {
  const tower = useRef<T.Group>(null);
  useSeeThrough(tower, MELONS.x, MELONS.z, 1.65, 0.25);
  return (
    <group ref={tower}>
      {pile.map(({ position }, i) => (
        <mesh key={i} castShadow position={position} scale={[1, 0.88, 1.2]} rotation={[Math.PI / 2, i * 0.7, (-1) ** i * 0.19]}>
          <sphereGeometry args={[0.46, 18, 14]} />
          <meshLambertMaterial map={melonTexture()} />
        </mesh>
      ))}
    </group>
  );
}

// Get a free scoop, then sneeze straight into the watermelon tower.
function Freezer() {
  const next = useRef(0);
  const puff = useRef(0);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const now = gameNow();
    if (now < next.current) return;
    if (now > puff.current) {
      puff.current = now + 380;
      emit('puff', [FRIDGE.x, 0.34, FRIDGE.z + 0.26], {
        color: ICE,
        count: 2,
        size: 0.18,
        speed: 0.7,
        up: 0.6,
        spread: 0.88,
        life: 1.12
      });
    }
    for (const p of players.values()) {
      if (!active(p) || !canBoard(p) || p.position.y > 2.66 || p.position.z < FRIDGE.z - 0.22) continue;
      if (Math.hypot(p.position.x - FRIDGE.x, p.position.z - FRIDGE.z) > 1.8) continue;
      next.current = now + 2400;
      paintAnimal(p.slot, SNOW_PAINT);
      p.feed();
      emit('puff', p.position, { color: ICE, count: 28, speed: 4, size: 0.42, up: 2 });
      emit('star', p.position, { color: ICE, count: 20, up: 5 });
      ring(p.position, { color: '#ccffff', radius: 2.8 });
      playSneeze(p.position);
      p.launchTo(new T.Vector3(MELONS.x, 0, MELONS.z), 4.8);
      discover('freeze', p.slot);
      break;
    }
  });
  return null;
}

function Bakery() {
  const refill = useRef(0);
  useEffect(() => {
    const { unregister } = registerFood({
      position: new T.Vector3(9.2, 1.68, -12),
      enabled: true,
      radius: 0.52,
      eat: (slot) => {
        const p = players.get(slot);
        if (!p || !active(p) || gameNow() < refill.current) return;
        p.feed();
        refill.current = gameNow() + 550;
        emit('chunk', [9.2, 1.84, -12], { color: ['#ffd434', '#ffc890', '#aa5921'], count: 12, up: 3, size: 0.1, speed: 1.7 });
        playChomp(p.position);
      }
    });
    return unregister;
  }, []);
  return null;
}

export function Market() {
  const stand = useMemo(marketStall, []);
  const shop = useRef<T.Mesh>(null);
  useSeeThrough(shop, 12.5, -15, 9, 0.11);
  return (
    <>
      <mesh ref={shop} geometry={stand} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[12.5, 2.14, -15.86]} args={[7.25, 2.14, 1.94]} />
        <CuboidCollider position={[17.8, 1.325, -13.21]} args={[1.25, 1.325, 1.13]} />
        <CuboidCollider position={[7.85, 0.64, -12.68]} args={[1.925, 0.64, 1.21]} />
        {[5.45, 19.55].map((x) => (
          <CuboidCollider key={x} position={[x, 1.7, -12.58]} args={[0.18, 1.7, 0.18]} />
        ))}
      </RigidBody>
      <Melons />
      <Freezer />
      <Bakery />
      <ShoppingCart />
    </>
  );
}
