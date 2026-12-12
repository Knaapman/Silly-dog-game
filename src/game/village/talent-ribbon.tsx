import { useMemo, useRef } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { type createTalents, rainbow } from './talent-actions';

const SEGMENTS = 24;
const STRIDE = rainbow.length * 2;
const LIFE = 610; // ms

function makeRibbon() {
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Float32Array(SEGMENTS * STRIDE * 3), 3).setUsage(T.DynamicDrawUsage);
  const paint = new T.BufferAttribute(new Float32Array(SEGMENTS * STRIDE * 4), 4).setUsage(T.DynamicDrawUsage);
  const triangles: number[] = [];
  for (let i = 0; i < SEGMENTS; i++) {
    rainbow.forEach((s, j) => {
      const color = new T.Color(s);
      const n = i * STRIDE + 2 * j;
      paint.setXYZ(n, color.r, color.g, color.b);
      paint.setXYZ(n + 1, color.r, color.g, color.b);
      if (i > 0) triangles.push(n - STRIDE, n - STRIDE + 1, n, n - STRIDE + 1, n + 1, n);
    });
  }
  geo.setAttribute('position', pos);
  geo.setAttribute('color', paint);
  geo.setIndex(triangles);
  geo.setDrawRange(0, 0);
  const tail = Array.from({ length: SEGMENTS }, () => ({ at: -Infinity, point: new T.Vector3(), side: new T.Vector3(1, 0, 0) }));
  return { geo, pos, paint, tail, cursor: 0, normal: new T.Vector3() };
}

// Face the trail towards the shared camera. Re-use the strip's previous
// orientation as a child banks, dives or turns all the way back.
export function Ribbon({ game, slot }: { game: ReturnType<typeof createTalents>; slot: number }) {
  const ribbon = useMemo(makeRibbon, []);
  const mesh = useRef<T.Mesh>(null);
  useGameFrame((_, dt) => {
    const m = mesh.current;
    if (!m || dt <= 0) return;
    const t = game.tracks.get(slot);
    const { geo, pos, paint, tail, normal } = ribbon;
    const now = gameNow();
    const last = tail[ribbon.cursor];
    // A regroup or rescue can teleport the animal across the map in one frame.
    if (t && now - last.at < LIFE && last.point.distanceToSquared(t.p.position) > 16) {
      for (const sample of tail) sample.at = -Infinity;
    }
    if (!t || now - last.at > LIFE) m.visible = false;
    if (!t) {
      if (last.at !== -Infinity) for (const sample of tail) sample.at = -Infinity;
      return;
    }
    const p = t.p;
    if (t.gliding > now && now - last.at > LIFE / SEGMENTS && !p.grounded) {
      const v = p.velocity;
      normal.set(0.61 * v.z - 0.79 * v.y, 0.79 * v.x, -0.61 * v.x);
      if (normal.dot(last.side) < 0) normal.negate();
      if (normal.lengthSq() < 0.001) normal.copy(last.side);
      ribbon.cursor = (ribbon.cursor + 1) % SEGMENTS;
      const sample = tail[ribbon.cursor];
      sample.side.copy(last.side).lerp(normal.normalize(), 0.65).normalize();
      sample.point.copy(p.position);
      sample.point.y -= 0.25 * p.size;
      sample.at = now;
      m.visible = true;
    }
    if (!m.visible) return;
    let used = 0;
    for (let i = 0; i < SEGMENTS; i++) {
      const { at, point, side } = tail[(ribbon.cursor + SEGMENTS - i) % SEGMENTS];
      const size = 1 - (now - at) / LIFE;
      if (size <= 0) break;
      for (let j = 0; j < STRIDE; j++) {
        const w = (Math.ceil(j / 2) - rainbow.length / 2) * 0.174 * size;
        pos.setXYZ(used, point.x + w * side.x, point.y + w * side.y, point.z + w * side.z);
        paint.setW(used, 0.93 * size);
        used++;
      }
    }
    geo.setDrawRange(0, Math.max(0, used - STRIDE) * 3);
    pos.needsUpdate = paint.needsUpdate = true;
  }, 0.3);
  return (
    <mesh geometry={ribbon.geo} ref={mesh} frustumCulled={false} visible={false}>
      <meshBasicMaterial vertexColors transparent depthWrite={false} side={T.DoubleSide} />
    </mesh>
  );
}
