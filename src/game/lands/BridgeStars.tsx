import { useEffect, useMemo, useRef } from 'react';
import { Group } from 'three';
import { lanes } from './park-plan';
import { crossings, zone } from '../worldspace';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard } from '../runtime';
import { playXylo, playCheer } from '../audio';
import { burstConfetti, emit } from '../fx';
import { shootingStar } from './fair-art';
import { canEnter, useCampaign } from '../campaign/state';

// Short bridges introduce jumping. Longer bridges ask for steering between
// jumps. Both directions count, and a friend can finish a missing note.
export function bridgeStars(c: (typeof crossings)[number]) {
  const count = c.len < 12 ? 1 : c.len < 24 ? 2 : c.len < 39 ? 3 : 5;
  const dx = (c.bx - c.ax) / c.len,
    dz = (c.bz - c.az) / c.len;
  const path = lanes[crossings.indexOf(c)];
  return Array.from({ length: count }, (_, i) => {
    const offset = count === 1 ? 0 : (i % 2 ? -1 : 1) * (count === 5 ? 2.45 : 1.55);
    const d = (c.len * (i + 0.5)) / count;
    const x = c.ax + dx * d,
      z = c.az + dz * d;
    // Follow the bend rather than the chord between the two districts.
    const center = path.reduce((a, b) => (Math.hypot(b[0] - x, b[1] - z) < Math.hypot(a[0] - x, a[1] - z) ? b : a));
    const shift = (center[0] - x) * dz - (center[1] - z) * dx;
    const across = shift + offset * 0.82;
    return { x: x + dz * across, z: z - dx * across };
  });
}
export function BridgeStars({ anchor }: { anchor: number }) {
  useCampaign(s => s.chapter);
  const art = useMemo(shootingStar, []);
  useEffect(() => () => art.dispose(), [art]);
  const trails = useMemo(() => crossings.map((c) => ({ points: bridgeStars(c), found: 0, restart: 0 })), []);
  const group = useRef<Group>(null);
  const origin = zone(anchor);
  useGameFrame((_, dt) => {
    if (!group.current || !dt) return;
    for (const [i, t] of trails.entries()) {
      const row = group.current.children[i];
      if (!row.visible) continue;
      if (t.restart > 0) {
        t.restart -= dt;
        if (t.restart <= 0) t.found = 0;
      }
      for (const [j, point] of t.points.entries()) {
        const star = row.children[j],
          bit = 1 << j;
        star.visible = !(t.found & bit);
        if (!star.visible) continue;
        star.position.y = 2.38 + 0.12 * Math.sin(gameClock.time * 3 + j);
        star.rotation.y = 0.55 * Math.sin(gameClock.time * 2 + j);
        for (const p of players.values()) {
          const { x, y, z } = p.position;
          if (
            p.asleep ||
            p.bot ||
            y < 1.6 ||
            y > 3.64 ||
            !canBoard(p) ||
            Math.hypot(x + origin.x - point.x, z + origin.z - point.z) > 1.02
          )
            continue;
          t.found |= bit;
          star.visible = false;
          playXylo(j + 1, p.position);
          emit('star', p.position, { color: '#ffd336', count: 9, up: 3 });
          if (t.found === (1 << t.points.length) - 1) {
            burstConfetti(p.position, 36, 4);
            playCheer();
            t.restart = 10;
          }
          break;
        }
      }
    }
  });
  return (
    <group ref={group} name="Brugsterren">
      {trails.map((t, i) => (
        <group key={i} visible={canEnter(crossings[i].a.id) && canEnter(crossings[i].b.id)}>
          {t.points.map(({ x, z }, j) => (
            <mesh key={j} position={[x, 2.4, z]} geometry={art} scale={1.22}>
              <meshBasicMaterial vertexColors />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}
