import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, Color, CylinderGeometry, SphereGeometry, IcosahedronGeometry } from 'three';
import { zone } from '../worldspace';
import { plants, type Plant } from './landscape';

const leafy = new SphereGeometry(1, 8, 5),
  round = new SphereGeometry(1, 6, 4),
  twig = new CylinderGeometry(0.7, 1, 2, 6),
  bud = new IcosahedronGeometry(1);
const palettes = [
  ['#248d69', '#63c068'],
  ['#398c56', '#a1d853'],
  ['#459a60', '#f8a6ab'],
  ['#489c43', '#8fc74d'],
  ['#378c71', '#59bb8e']
];
// Merge per grove, not across the whole park. Share the prototypes and let
// each split-screen camera discard distant batches independently.
function grove(batch: Plant[]) {
  const v: number[] = [],
    n: number[] = [],
    rgb: number[] = [],
    idx: number[] = [],
    tint = new Color();
  function piece(g: BufferGeometry, col: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const first = v.length / 3,
      p = g.attributes.position,
      a = g.attributes.normal;
    tint.set(col);
    for (let i = 0; i < p.count; i++) {
      const k = 0.86 + 0.14 * p.getY(i);
      v.push(x + w * p.getX(i), y + h * p.getY(i), z + d * p.getZ(i));
      n.push(a.getX(i), a.getY(i), a.getZ(i));
      rgb.push(k * tint.r, k * tint.g, k * tint.b);
    }
    if (g.index) for (const j of g.index.array) idx.push(j + first);
    else for (let j = 0; j < p.count; j++) idx.push(j + first);
  }
  for (const { x, z, size: r, hue, tree, snow } of batch) {
    const [shade, leaf] = palettes[hue];
    if (tree) {
      piece(twig, '#ac6542', x, 1.51 * r, z, 0.4 * r, 1.54 * r, 0.4 * r);
      piece(leafy, snow ? '#428a89' : shade, x, 3.8 * r, z, 2.1 * r, 2.4 * r, 2.08 * r);
      piece(leafy, snow ? '#e7ffff' : leaf, x + 0.25 * r, 5.1 * r, z - 0.18 * r, 1.75 * r, 1.62 * r, 1.7 * r);
      piece(round, snow ? '#a2e8eb' : leaf, x - 1.3 * r, 3.6 * r, z + 0.6 * r, 1.26 * r, 1.28 * r, 1.24 * r);
    }
    piece(round, snow ? '#c3edf6' : shade, x, 0.32 * r, z, r, 0.79 * r, r);
    piece(round, snow ? '#f4fcff' : '#a7d34e', x + 0.81 * r, 0.25 * r, z + 0.24 * r, 0.68 * r, 0.62 * r, 0.65 * r);
    for (let i = 0; i < 4; i++) {
      const u = x + (i - 0.75) * 0.59 * r,
        a = z + (i % 2 ? 0.91 : 1.2) * r;
      piece(bud, ['#ff7381', '#ffbc39', '#f9fbde', '#fff6eb', '#e6a3ff'][hue], u, 0.32 * r, a, 0.21 * r, 0.2 * r, 0.21 * r);
    }
  }
  const g = new BufferGeometry();
  for (const [a, b] of Object.entries({ position: v, normal: n, color: rgb })) g.setAttribute(a, new Float32BufferAttribute(b, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}
export function Greenways({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const groups = useMemo(() => {
    const cells = new Map<string, Plant[]>();
    for (const p of plants) {
      const id = Math.floor(p.x / 44) + ',' + Math.floor(p.z / 44);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id)!.push(p);
    }
    return Array.from(cells.values(), grove);
  }, []);
  useEffect(() => () => groups.forEach((g) => g.dispose()), [groups]);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      {groups.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}
