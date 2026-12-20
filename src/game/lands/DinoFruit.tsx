import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { canBoard, players } from '../runtime';
import { useGame } from '../store';
import { hungryNear, meals, pets, type Pet } from '../world/dino-care';
import { localPoint } from '../worldspace';
import { nestX, nestZ } from './dino-art';
import { apple } from './farm-country';
import { emit, ring } from '../fx';
import { playCheep, playTwinkle, playXylo } from '../audio';
import { PLAYER_COLORS } from '../config';

const grove = [
  [-10, -5],
  [-14, -5],
  [-18, -5],
  [-18, -10],
  [-14, -10],
  [-10, -10]
];

// Fruit flies to the actual mouth, also when a sibling picked it up.
export function DinoFruit() {
  const model = useMemo(apple, []);
  const root = useRef<T.Group>(null);
  const snacks = useMemo(() => grove.map(() => ({ ready: 0, at: 0, hint: 0, pet: null as Pet | null })), []);
  useGameFrame((_, dt) => {
    if (!root.current || !dt) return;
    const t = gameClock.time;
    root.current.children.forEach((mesh, i) => {
      const [x, z] = grove[i],
        s = snacks[i];
      mesh.visible = t >= s.ready;
      if (!mesh.visible) return;
      mesh.position.set(x, 0.87 + 0.16 * Math.sin(3 * t + i), z);
      mesh.rotation.y = t;
      mesh.scale.setScalar(1.38);
      if (!s.pet) {
        for (const p of players.values()) {
          if (
            p.bot ||
            p.asleep ||
            !canBoard(p) ||
            p.position.y > 2.65 ||
            Math.hypot(p.position.x - x, p.position.z - z) > 1.65 ||
            useGame.getState().players.some((child) => child.slot === p.slot && child.picking)
          )
            continue;
          const pet = hungryNear(p.slot, p.position, t);
          if (!pet) {
            if (t > s.hint && !Array.from(pets).some((other) => other.slot === p.slot && other.friend.fed === meals)) {
              s.hint = t + 2.7;
              for (const u of [0.25, 0.5, 0.75])
                emit('star', [x + (nestX - x) * u, 0.75, z + (nestZ - z) * u], {
                  color: '#fff6a4',
                  count: 1,
                  up: 0.28,
                  speed: 0,
                  gravity: 0,
                  life: 1.55
                });
              ring([nestX, 0.27, nestZ], { color: '#fff6a4', radius: 3 });
            }
            continue;
          }
          s.pet = pet;
          s.at = t;
          pet.eating = t + 0.38;
          ring(mesh.position, { color: PLAYER_COLORS[pet.slot], radius: 1.55 });
          break;
        }
      }
      const pet = s.pet;
      if (!pet) return;
      const dest = pets.has(pet) && pet.entry.getBody()?.translation();
      if (!dest) {
        s.pet = null;
        return;
      }
      const end = localPoint(dest);
      const u = Math.min(1, (t - s.at) / 0.36);
      mesh.position.set(
        x + (end.x - x) * u,
        1 + u * (end.y - 0.25 + pet.friend.fed * 0.18) + 2 * Math.sin(Math.PI * u),
        z + (end.z - z) * u
      );
      mesh.scale.setScalar(1.38 - u * 0.58);
      if (u < 1) return;
      pet.friend.fed++;
      s.pet = null;
      s.ready = t + 6;
      mesh.visible = false;
      emit('heart', mesh.position, { count: 6, up: 3, speed: 1.2 });
      playCheep(mesh.position);
      playXylo(pet.friend.fed * 2, mesh.position);
      if (pet.friend.fed === meals) {
        playTwinkle(mesh.position);
        emit('star', mesh.position, { count: 22, color: PLAYER_COLORS[pet.slot], speed: 3, up: 5 });
      }
    });
  });
  return (
    <group name="Dinoappels" ref={root}>
      {grove.map(([x, z]) => (
        <mesh key={x + ':' + z} position={[x, 1, z]} geometry={model} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}
