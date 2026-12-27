import { useMemo, useRef } from 'react';
import { Color, InstancedMesh, Object3D } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { centers, wheelRadius } from '../lands/fair-rail';
import { useSettings } from '../settings';

const colors = ['#ff89ba', '#fff579', '#67ffed'];
const centres = [-4.4, 4.4, 0];
const count = 18;

// Three coloured blooms behind the occupied gondola. Each spark trails
// two progressively smaller points. No flashes, camera cuts or global lights.
export function WheelFireworks({ ride }: { ride: { firedAt: number } }) {
  const ref = useRef<InstancedMesh>(null);
  const scratch = useMemo(() => ({ point: new Object3D(), tint: new Color() }), []);
  useGameFrame(() => {
    const batch = ref.current!, t = gameClock.time - ride.firedAt;
    batch.visible = t < 2.82 && useSettings.getState().surprises;
    if (!batch.visible) return;
    const { point, tint } = scratch;
    batch.count = 0;
    for (let b = 0; b < 3; b++) {
      const age = t - b * .55;
      if (age < 0 || age > 1.7) continue;
      for (let i = 0; i < count; i++) {
        const a = i * Math.PI * 2 / count + b;
        tint.set(i % 4 ? colors[b] : '#fffce5');
        for (let j = 0; j < 3; j++) {
          const u = age - j * .065;
          if (u < 0) continue;
          const r = (1 - Math.exp(-2.2 * u)) * (i % 2 ? 3.65 : 2.64);
          point.position.set(centres[b] + Math.cos(a) * r,
            (b === 2 ? 1.89 : 0) + Math.sin(a) * r + 1.28 * u - 1.63 * u * u, b);
          point.scale.setScalar((.19 - .052 * j) * Math.min(1, (1.7 - age) * 1.7));
          point.updateMatrix();
          batch.setMatrixAt(batch.count, point.matrix);
          batch.setColorAt(batch.count++, tint);
        }
      }
    }
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} name="Maanvuurwerk" args={[undefined, undefined, count * 9]}
    position={[centers.wheel[0], 2 * wheelRadius + 2.44, centers.wheel[1] - 6.42]} frustumCulled={false} visible={false}>
    <octahedronGeometry args={[1]} />
    <meshBasicMaterial />
  </instancedMesh>;
}
