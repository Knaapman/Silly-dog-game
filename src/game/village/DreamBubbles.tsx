import { useRef, useMemo } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players } from '../runtime';
import { playXylo } from '../audio';
import { ring, emit } from '../fx';
import { getStarGeometry } from '../world/Stars';
import { rainbow } from './dream-sculpt';
import { fountain } from './DreamMount';

// Draw a different constellation with each flight. Anyone can continue the
// drawing, even on foot with wings. The lines follow the order of the pops.
const sky = [
  [8, 7, -7],
  [2, 12, -23],
  [-14, 16, -14],
  [-20, 10, 1],
  [-29, 7, 10],
  [-5, 13, 9]
];
export function DreamBubbles() {
  const stars = useRef<T.Group>(null),
    lines = useRef<T.Group>(null);
  const s = useMemo(() => ({ order: [] as number[], reset: Infinity }), []);
  useGameFrame((_, dt) => {
    if (!stars.current || !lines.current || !dt) return;
    const t = gameClock.time,
      group = stars.current;
    if (t > s.reset) {
      s.order.length = 0;
      s.reset = Infinity;
      for (const line of lines.current.children) line.visible = false;
    }
    for (const [i, obj] of group.children.entries()) {
      const [x, y, z] = sky[i];
      const point = obj.position;
      point.set(x, y + 0.5 * Math.sin(t + i), z);
      obj.rotation.y = 0.35 * Math.sin(1.7 * t + i);
      const wet = t < fountain.until && Math.hypot(fountain.x - x, fountain.z - z) < 3.4;
      if (
        !s.order.includes(i) &&
        (wet || Array.from(players.values()).some((p) => !p.bot && !p.asleep && p.position.distanceToSquared(point) < 12))
      ) {
        s.order.push(i);
        const complete = s.order.length === sky.length;
        emit('star', point, { color: complete ? rainbow : rainbow[i], count: complete ? 55 : 16, speed: complete ? 8 : 4, up: 5 });
        ring(point, { color: rainbow[i], radius: 5 });
        playXylo(s.order.length + 1, point);
        if (complete) {
          s.reset = t + 16;
          for (const star of group.children) emit('star', star.position, { color: rainbow, count: 17, up: 6, speed: 5 });
        }
      }
      const popped = s.order.includes(i);
      obj.children[0].visible = !popped;
      obj.children[1].scale.setScalar(popped ? 1.95 : 1.26);
      obj.children[1].rotation.z = t * (popped ? 1.8 : 0.35);
    }
    group.userData.burst = s.order.length;
    s.order.forEach((index, i) => {
      if (i === s.order.length - 1 && s.order.length !== sky.length) return;
      const line = lines.current!.children[i],
        a = group.children[index].position,
        b = group.children[s.order[(i + 1) % s.order.length]].position;
      line.visible = true;
      line.position.copy(a).lerp(b, 0.5);
      line.lookAt(b);
      line.scale.set(1, 1, a.distanceTo(b));
    });
  });
  return (
    <>
      <group name="Bellenlucht" ref={stars}>
        {sky.map(([x, y, z], i) => (
          <group position={[x, y, z]} key={i}>
            <group>
              <mesh>
                <sphereGeometry args={[2, 20, 14]} />
                <meshPhongMaterial color={rainbow[i]} transparent opacity={0.32} depthWrite={false} shininess={95} />
              </mesh>
              <mesh position={[-0.73, 1.04, 1.46]} rotation-z={0.53} scale={[0.52, 0.19, 0.12]}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshBasicMaterial color="white" />
              </mesh>
            </group>
            <mesh geometry={getStarGeometry()}>
              <meshBasicMaterial color={rainbow[i]} toneMapped={false} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={lines} name="Bellentekening">
        {sky.map((_, i) => (
          <mesh visible={false} key={i}>
            <boxGeometry args={[0.15, 0.15, 1]} />
            <meshBasicMaterial color={rainbow[i]} />
          </mesh>
        ))}
      </group>
    </>
  );
}
