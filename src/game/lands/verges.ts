import { BufferGeometry, Color, Float32BufferAttribute } from 'three';
import { lanes, riverZ } from './park-plan';
import { clearOfSigns } from './signposts';
import { seededRandom } from '../clock';
import { crossings } from '../worldspace';

// Insets, flowers and the little rails on the approaches need sharper edges
// than the grass painting. Build them in one pass, without individual meshes.
export function verges() {
  const v: number[] = [],
    rgb: number[] = [],
    n: number[] = [],
    idx: number[] = [],
    color = new Color(),
    rand = seededRandom(867);
  function pt(x: number, y: number, z: number, shade: number) {
    v.push(x, y, z);
    n.push(0, 1, 0);
    rgb.push(color.r * shade, color.g * shade, color.b * shade);
  }
  function leaf(x: number, y: number, z: number, w: number, h: number, d: number, c: string, count = 6) {
    const k = v.length / 3;
    color.set(c);
    pt(x, y + h, z, 1.04);
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * i) / count;
      pt(x + w * Math.sin(a), y, z + d * Math.cos(a), h ? 0.74 : 1);
      idx.push(k, k + 1 + i, k + 1 + ((i + 1) % count));
    }
  }
  function beam(x: number, z: number, a: number, y: number, w: number, h: number, d: number, c: string) {
    const k = v.length / 3,
      t = Math.cos(a),
      s = Math.sin(a);
    color.set(c);
    for (const height of [-1, 1])
      for (const [u, b] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1]
      ]) {
        pt(x + (w * u * t + d * b * s) / 2, y + (h * height) / 2, z + (d * b * t - w * u * s) / 2, height > 0 ? 1 : 0.64);
      }
    idx.push(k + 4, k + 5, k + 6, k + 6, k + 7, k + 4);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      idx.push(k + i, k + j, k + j + 4, k + i, k + j + 4, k + i + 4);
    }
  }
  lanes.forEach((lane, i) => {
    const c = crossings[i];
    const snow = i < 2 || i === 7,
      flower = ['#fff7dd', '#ffd339', '#ff7481', '#fffdf8'][i % 4];
    for (let j = 1; j < lane.length; j++) {
      const [x, z] = lane[j],
        dx = x - lane[j - 1][0],
        dz = z - lane[j - 1][1],
        d = Math.hypot(dx, dz);
      if (Math.abs(z - riverZ(x)) < 6 || d < 0.01) continue;
      const u = ((x - c.ax) * (c.bx - c.ax) + (z - c.az) * (c.bz - c.az)) / c.len ** 2;
      if (u < 0 || u > 1) continue;
      const at = (s: number, l = 0) => [x + (s * dz + l * dx) / d, z + (l * dz - s * dx) / d];
      for (const side of [-1, 1]) {
        const [a, b] = at(side * (2.15 + rand() * 0.16));
        // Broken cream cobbles, set into the shoulder.
        if (rand() > 0.16) beam(a, b, Math.atan2(dx, dz), -0.012, 0.16, 0.05, 0.38 + rand() * 0.55, '#fff2bf');
        const [fx, fz] = at(side * (3.25 + rand() * 0.66));
        if (rand() > 0.71 && clearOfSigns(fx, fz, .82)) {
          leaf(fx, -0.026, fz, 0.81, 0.04, 0.65, snow && fz < -55 ? '#c2e6ee' : '#67bb56', 9);
          for (let p = 0; p < 3; p++) {
            const angle = p * 2.1,
              h = 0.17 + rand() * 0.13,
              px = fx + 0.39 * Math.cos(angle),
              pz = fz + 0.28 * Math.sin(angle);
            leaf(px, 0, pz, 0.235, h, 0.19, '#479344');
            for (let q = 0; q < 5; q++)
              leaf(
                px + 0.11 * Math.cos(q * 1.257),
                h - 0.015,
                pz + 0.11 * Math.sin(q * 1.257),
                0.115,
                0.048,
                0.118,
                p === 1 ? '#fffbe6' : flower,
                5
              );
            leaf(px, h + 0.03, pz, 0.083, 0.045, 0.089, '#ffb531');
          }
        }
      }
      const offset = Math.min(u, 1 - u) * c.len;
      if (offset < 6.5 || offset > 12 || c.len < 30) continue;
      const sign = u < 0.5 ? -1 : 1,
        ang = Math.atan2(dx, dz);
      const [a, b] = at(sign * 4.25);
      if (!clearOfSigns(a, b, d / 2)) continue;
      for (const y of [0.35, 0.72]) beam(a, b, ang, y, 0.14, 0.18, d + 0.065, '#eeaa61');
      if (j % 2 === 0 || offset < 7.8 || offset > 10.7) {
        beam(a, b, ang, 0.47, 0.29, 1.05, 0.29, '#c27b47');
        beam(a, b, ang, 1.04, 0.34, 0.15, 0.34, '#fff1c8');
      }
    }
  });
  const g = new BufferGeometry();
  for (const [attr, list] of Object.entries({ position: v, normal: n, color: rgb }))
    g.setAttribute(attr, new Float32BufferAttribute(list, 3));
  g.setIndex(idx);
  return g;
}
