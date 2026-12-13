import { useMemo } from 'react';
import { IcosahedronGeometry } from 'three';
import { Model } from '../village/market-models';
import { crossings, zone, type Crossing } from '../worldspace';

const pebble = new IcosahedronGeometry(1);
function mound(m: Model, color: string, x: number, y: number, z: number, r: number, h: number, angle = 0) {
  m.add(color, pebble.clone().scale(r, h, r * 0.87), [x, y, z], [0, angle, 0]);
}

function picnic(m: Model, x: number, z: number, hue: string) {
  m.box('#fff4d4', [x, 0.04, z], [3.3, 0.065, 2.4]);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 6; j++) {
      if ((i + j) % 2 === 0) m.box(hue, [x + (i - 3.5) * 0.39, 0.076, z + (j - 2.5) * 0.37], [0.39, 0.012, 0.37]);
    }
  m.box('#b56d33', [x - 0.8, 0.29, z - 0.4], [0.88, 0.43, 0.63], 0.06);
  m.box('#ffc45b', [x - 0.8, 0.49, z - 0.4], [0.94, 0.09, 0.69], 0.04);
  for (const s of [-1, 1]) m.box('#874e30', [x - 0.8, 0.68, z - 0.4 + s * 0.24], [0.08, 0.38, 0.08]);
  m.box('#874e30', [x - 0.8, 0.87, z - 0.4], [0.08, 0.08, 0.56]);
  for (const s of [-1, 1]) {
    const a = x + 0.68 + s * 0.24,
      b = z + s * 0.24;
    mound(m, s === 1 ? '#ed4249' : '#ffb330', a, 0.29, b, 0.24, 0.25);
    mound(m, '#539f39', a + 0.08, 0.51, b, 0.13, 0.06);
  }
}

// One independently culled mesh per walk. Interleave the trails on opposite banks.
function roadside(c: Crossing) {
  const m = new Model();
  const dx = (c.bx - c.ax) / c.len,
    dz = (c.bz - c.az) / c.len;
  let stones = 0;
  for (const side of [-1, 1]) {
    let i = 0;
    for (let d = 2 + (side === 1 ? 0.9 : 0); d < c.len - 1.3; d += 2.05, i++) {
      const along = c.ax + dx * d,
        across = c.az + dz * d;
      const phase = i * 1.23 + c.a.id + side;
      const off = side * (7 + Math.sin(phase) * 0.55);
      const sx = along + dz * off,
        sz = across - dx * off;
      if (Math.abs(sz - 53) < 8) continue;
      const near = d < c.len / 2 ? c.a : c.b;
      const snowy = near.id === -6;
      mound(m, snowy ? '#efffff' : i % 3 ? '#ffe5ae' : '#ffca91', sx, 0.022, sz, 0.79, 0.087, phase);
      stones++;
      if (i % 2 !== 0) continue;
      const bank = side * (10.3 + Math.cos(phase) * 1.15);
      const x = along + dz * bank,
        z = across - dx * bank;
      if (Math.abs(z - 53) < 9) continue;
      if (side === 1 && i === 6 && c.len > 30 && !snowy) {
        picnic(m, x, z, near.hue);
        continue;
      }
      const rocks = (i + side + c.a.id) % 5 === 0;
      const leaf = snowy ? '#60bca9' : near.id === -2 ? '#a785d8' : '#50aa58';
      mound(m, rocks ? '#988c90' : leaf, x, 0.1, z, 1.35, 1.05, phase);
      mound(m, rocks ? '#ccbfb1' : snowy ? '#a2dbd2' : '#82c952', x + 0.94, 0.06, z + 0.33, 0.85, 0.67);
      if (snowy) mound(m, '#f1ffff', x, 0.83, z, 0.93, 0.39, phase);
      if (rocks) continue;
      for (let f = 0; f < 5; f++) {
        const a = phase + f * 2.4;
        const u = x + Math.sin(a) * 1.65,
          v = z + Math.cos(a) * 1.4;
        const h = 0.28 + 0.13 * Math.cos(a * 3);
        m.box('#478e43', [u, h / 2, v], [0.055, h, 0.055]);
        mound(m, f % 2 ? near.hue : '#fff8e4', u, h, v, 0.245, 0.125, a);
        mound(m, '#ffb729', u, h + 0.102, v, 0.102, 0.08);
      }
    }
  }
  return stones ? [m.finish()] : [];
}

export function Greenways({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const paths = useMemo(() => crossings.flatMap(roadside), []);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      {paths.map((geometry, index) => (
        <mesh key={index} geometry={geometry} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}
