import { useEffect, useMemo, useRef } from 'react';
import { Group } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { Parts, ink, milk } from '../yard/toys';
import { useParkEvent } from './ParkEvents';

// A short trail in the helper's own view. It never points into another district.
function arrow() {
  const m = new Parts();
  for (const z of [0, 0.63]) for (const d of [-1, 1]) {
    m.rod(ink, [0.46 * d, 0, z], [0, 0, z + 0.32], 0.14);
    m.rod(milk, [0.46 * d, 0.085, z], [0, 0.085, z + 0.32], 0.11);
  }
  return m.merge();
}

export function DeliveryGuide({ name, goal }: {
  name: 'bridge' | 'bear';
  goal: (p: PlayerRuntime) => { x: number; z: number } | undefined;
}) {
  const e = useParkEvent(name);
  const root = useRef<Group>(null);
  const geo = useMemo(arrow, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useGameFrame(() => {
    if (!root.current) return;
    root.current.visible = e.phase === 'active';
    if (!root.current.visible) return;
    root.current.children.forEach((m, slot) => {
      m.visible = false;
      const p = players.get(slot);
      if (!p || (!e.helpers.has(slot) && e.trailFor !== slot) || !e.can(p)) return;
      const next = goal(p);
      if (!next) return;
      const dx = next.x - p.position.x, dz = next.z - p.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 3.2 || (distance > 36 && e.trailFor !== slot)) return;
      const f = (2.1 + 0.32 * Math.sin(gameClock.time * 4)) / distance;
      m.visible = true;
      m.layers.set(hintLayer(slot));
      m.position.set(p.position.x + f * dx, 0.32, p.position.z + f * dz);
      m.rotation.y = Math.atan2(dx, dz);
    });
  });
  return (
    <group ref={root} visible={false}>
      {[0, 1, 2, 3].map((slot) => (
        <mesh key={slot} geometry={geo}><meshBasicMaterial vertexColors /></mesh>
      ))}
    </group>
  );
}
