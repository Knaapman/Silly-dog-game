import { BridgeStars } from './BridgeStars';
import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { Model } from '../village/market-models';
import { crossings, zones, zone, type Zone, type Crossing } from '../worldspace';
import { useBook, DREAM_COST } from '../village/book';

const timber = '#a65839',
  cream = '#fff0c3';
const icons = ['', '🏡', '🌙', '🚜', '🦕', '🐮', '⛄', '🏝️', '🎡'];
function signArt(b: Zone, lock: boolean, dir: number) {
  const tile = document.createElement('canvas');
  tile.width = 480;
  tile.height = 176;
  const c = tile.getContext('2d')!;
  c.fillStyle = '#65343c';
  c.beginPath();
  c.roundRect(6, 13, 468, 159, 38);
  c.fill();
  c.fillStyle = '#fffbdf';
  c.beginPath();
  c.roundRect(6, 5, 468, 155, 38);
  c.fill();
  c.fillStyle = b.hue;
  c.beginPath();
  c.roundRect(17, 16, 446, 133, 30);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '76px "Noto Color Emoji","Segoe UI Emoji",sans-serif';
  c.fillText(lock ? '🔒' : icons[-b.id], 75, 84, 102);
  c.font = 'bold 44px system-ui';
  c.fillStyle = '#613e35';
  c.fillText(lock ? '6 foto’s' : b.name, 255, 90, 246);
  c.fillStyle = 'white';
  c.fillText(lock ? '6 foto’s' : b.name, 255, 86, 246);
  c.translate(419, 83);
  c.rotate(dir);
  c.beginPath();
  c.moveTo(0, -40);
  c.lineTo(35, 0);
  c.lineTo(12, 0);
  c.lineTo(12, 33);
  c.lineTo(-12, 33);
  c.lineTo(-12, 0);
  c.lineTo(-35, 0);
  c.closePath();
  c.fill();
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function Sign({ to, x, z, dir, lock }: { to: Zone; x: number; z: number; dir: number; lock: boolean }) {
  const map = useMemo(() => signArt(to, lock, dir), [to, dir, lock]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.3}>
        <cylinderGeometry args={[0.13, 0.19, 2.6, 7]} />
        <meshLambertMaterial color={timber} />
      </mesh>
      <sprite position-y={2.68} scale={[4.45, 1.63, 1]}>
        <spriteMaterial map={map} toneMapped={false} />
      </sprite>
    </group>
  );
}
function crossingArt(c: Crossing) {
  const m = new Model(),
    n = Math.ceil(c.len / 0.9),
    step = c.len / n;
  for (let k = 0; k < n; k++) {
    const z = (k + 0.5) * step - c.len / 2;
    m.box(['#efb575', '#ffce8b', '#f2bb78', '#f9c886'][k % 4], [0, -0.08, z], [9.6, 0.19, step - 0.015]);
    if (k % 3 === 1)
      for (const d of [-1, 1]) {
        m.box(timber, [4.47 * d, 0.54, z], [0.31, 1.23, 0.31]);
        m.box(k < n / 2 ? c.b.hue : c.a.hue, [4.47 * d, 1.19, z], [0.42, 0.22, 0.42]);
        m.box(cream, [4.47 * d, 1.36, z], [0.26, 0.14, 0.26]);
      }
  }
  for (const d of [-1, 1]) {
    m.box(timber, [d * 4.48, 0.57, 0], [0.18, 0.18, c.len]);
    m.box(cream, [d * 4.48, 0.91, 0], [0.13, 0.12, c.len]);
    for (let i = 0; i < 3; i++) {
      const z = d * (c.len * 0.5 - 1.6 - i * 1.1);
      for (const s of [-1, 1]) m.box('#fff7d2', [s * 0.44, 0.027, z], [1.09, 0.025, 0.27], 0, [0, -d * s * 0.52, 0]);
    }
  }
  return m.finish();
}
function Bridge({ c, open }: { c: Crossing; open: boolean }) {
  const geo = useMemo(() => crossingArt(c), [c]);
  useEffect(() => () => geo.dispose(), [geo]);
  const lock = c.a.id === -2 && !open;
  const turn = c.east ? Math.PI / 2 : Math.PI;
  return (
    <>
      <group position={[(c.ax + c.bx) / 2, 0, (c.az + c.bz) / 2]} rotation-y={c.yaw}>
        <mesh geometry={geo} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider position={[0, -0.41, 0]} args={[4.8, 0.41, c.len / 2 + 1.25]} />
          {[-1, 1].map((s) => (
            <CuboidCollider key={s} position={[s * 4.62, 10, 0]} args={[0.23, 18, c.len / 2 + 0.1]} />
          ))}
          {lock && <CuboidCollider position={[0, 10, c.len / 2 - 2]} args={[5, 18, 0.28]} />}
        </RigidBody>
        {lock && (
          <mesh position={[0, 1.17, c.len / 2 - 2]}>
            <boxGeometry args={[9.1, 2.35, 0.55]} />
            <meshLambertMaterial color="#9361d4" />
          </mesh>
        )}
      </group>
      <Sign x={c.ax + (c.east ? -1 : 4)} z={c.az + (c.east ? -4 : -1)} dir={turn} lock={false} to={c.b} />
      <Sign x={c.bx + (c.east ? 1 : 4)} z={c.bz + (c.east ? -4 : 1)} dir={turn - Math.PI} lock={lock} to={c.a} />
    </>
  );
}
function outline(b: Zone) {
  const spans: { x: number; z: number; w: number; h: number }[] = [];
  const m = new Model();
  for (const horizontal of [true, false])
    for (const s of [-1, 1]) {
      const length = horizontal ? b.w : b.h,
        edge = (horizontal ? b.h : b.w) * 0.5 * s;
      const gate = crossings.find((c) => c.east !== horizontal && (s === 1 ? c.a === b : c.b === b));
      const mid = gate ? (horizontal ? (s === 1 ? gate.ax : gate.bx) - b.x : (s === 1 ? gate.az : gate.bz) - b.z) : 0;
      const pieces = gate
        ? [
            [-length / 2, mid - 4.9],
            [mid + 4.9, length / 2]
          ]
        : [[-length / 2, length / 2]];
      for (const [lo, hi] of pieces) {
        const center = (hi + lo) / 2;
        spans.push({
          x: horizontal ? center : edge,
          z: horizontal ? edge : center,
          w: horizontal ? (hi - lo) / 2 : 0.32,
          h: horizontal ? 0.32 : (hi - lo) / 2
        });
        if (b.id === -1) continue;
        for (let i = lo + 1.1; i < hi; i += 2.95) {
          const t = Math.sin(i * 72.4),
            color =
              b.id === -6
                ? '#ffffff'
                : b.id === -2
                  ? '#f8cbff'
                  : b.id === -7
                    ? '#efb664'
                    : b.id === -3
                      ? '#d79b5e'
                      : t > 0
                        ? '#64bc78'
                        : '#4ea878';
          const x = horizontal ? i : edge + s * 0.55,
            z = horizontal ? edge + s * 0.55 : i;
          m.oval(color, [x, -0.12, z], [1.94, 0.99 + 0.32 * t, 1.85], [0, 0, 0], 7);
        }
      }
      if (gate && b.id !== -1) {
        for (let i = 0; i < 7; i++) {
          const a = mid + (i % 2 ? 0.28 : -0.28),
            q = edge - s * (2 + i * 1.29);
          m.oval('#fff5cc', [horizontal ? a : q, 0.021, horizontal ? q : a], [0.16, 0.024, 0.18], [0, 0, 0], 6);
        }
      }
    }
  return { spans, geo: b.id === -1 ? null : m.finish() };
}
function Floor({ b }: { b: Zone }) {
  const { spans, geo } = useMemo(() => outline(b), [b]);
  useEffect(() => () => geo?.dispose(), [geo]);
  return (
    <group position={[b.x, 0, b.z]}>
      {b.id !== -1 && (
        <mesh position-y={-0.045} rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[b.w + 1, b.h + 1]} />
          <meshLambertMaterial color={b.floor} />
        </mesh>
      )}
      {geo && (
        <mesh geometry={geo} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, -0.55, 0]} args={[b.w / 2, 0.55, b.h / 2]} />
        {spans.map(({ x, z, w, h }, i) => (
          <CuboidCollider key={i} position={[x, 10, z]} args={[w, 22, h]} />
        ))}
      </RigidBody>
    </group>
  );
}
export function Footpaths({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const open = useBook((s) => s.found.length >= DREAM_COST);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      <mesh rotation-x={-Math.PI / 2} position-y={-1.15}>
        <planeGeometry args={[980, 980]} />
        <meshBasicMaterial color="#55c9d5" />
      </mesh>
      <BridgeStars anchor={anchor} open={open}/>
      {zones.map((b) => (
        <Floor key={b.id} b={b} />
      ))}
      {crossings.map((c) => (
        <Bridge key={c.a.id + ':' + c.b.id} c={c} open={open} />
      ))}
    </group>
  );
}
