import { CanvasTexture, SRGBColorSpace } from 'three';
import { seededRandom } from '../clock';
import type { Vec2 } from '../layout';
import { zones } from '../worldspace';
import { club } from '../play/club-rewards';
import { clearOfAttractions } from '../festival/clearings';
import { clearOfRail } from '../festival/rail';
import { clearOfSigns } from './signposts';
import { lanes, branches, sidePaths as side, creek, riverZ } from './park-plan';

// One continuous painting. All borders are drawn before the sand so that
// intersecting trails meet cleanly without depth fighting or cut ends.
export const width = 400,
  depth = 370;
type Brush = CanvasRenderingContext2D;
function stroke(c: Brush, points: Vec2[], w: number, col: string) {
  c.beginPath();
  c.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) c.lineTo(...points[i]);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}
function oval(c: Brush, x: number, z: number, r: number, h: number, col: string | CanvasGradient) {
  c.beginPath();
  c.ellipse(x, z, r, h, 0, 0, Math.PI * 2);
  c.fillStyle = col;
  c.fill();
}
function bloom(c: Brush, x: number, z: number, r: number, h: number, col: string) {
  c.save();
  c.translate(x, z);
  c.scale(r, h);
  const g = c.createRadialGradient(0, 0, 0.42, 0, 0, 1);
  g.addColorStop(0, col);
  g.addColorStop(1, col + '00');
  oval(c, 0, 0, 1, 1, g);
  c.restore();
}
const random = () => seededRandom(2715);
export type Plant = { x: number; z: number; size: number; tree: boolean; snow: boolean; hue: number };
function groves() {
  const rand = random(),
    plants: Plant[] = [];
  // Stagger clearings, leaving open views of each landmark, bridge & entry.
  const paths = [...lanes, ...branches].flat();
  for (let i = 0; i < 1150; i++) {
    const x = rand() * 378 - 189,
      z = rand() * 345 - 187;
    if (Math.abs(riverZ(x) - z) < 5.4) continue;
    const gap = Math.min(...zones.map((b) => Math.max(Math.abs(x - b.x) - b.w / 2, Math.abs(z - b.z) - b.h / 2)));
    if (gap < 1.6 && Math.abs(x) < 185 && z < 156 && z > -184) continue;
    const size = 0.68 + rand() * 0.78,
      tree = rand() < 0.42;
    const clearance = tree ? 7 + size : 4.7 + size;
    if (paths.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < clearance ** 2)) continue;
    if (plants.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (tree ? 6.8 : 4) ** 2)) continue;
    plants.push({ x, z, size, tree, snow: z < -55 && Math.abs(x) < 58, hue: Math.floor(rand() * 5) });
  }
  // Filter after seeding, so moving one sign never reshuffles the forest.
  return plants.filter(({ x, z, tree, size }) => {
    const r = (tree ? 2.8 : 1.4) * size;
    return clearOfSigns(x,z,r) && clearOfRail(x,z,r) && clearOfAttractions(x,z,r) &&
      !(x > -16 && x < 24 && z > -64 && z < -43) && !(Math.abs(x) < 32 && z > -46 && z < -22) &&
      !(Math.abs(x) < 30 && z > 26 && z < 45) &&
      !(x > -43 && x < -25 && z > 10 && z < 24) &&
      !(x > -55 && x < -41 && z > 4 && z < 24) &&
      !(Math.abs(x - club.x) < 8 && Math.abs(z - club.z) < 7);
  });
}
export const plants = groves();
let painting: HTMLCanvasElement | undefined;
function paint() {
  const canvas = document.createElement('canvas'),
    ppm = 7;
  canvas.width = width * ppm;
  canvas.height = depth * ppm;
  const c = canvas.getContext('2d', { alpha: false })!,
    rand = random();
  c.scale(ppm, ppm);
  c.translate(width / 2, depth / 2 + 15);
  c.fillStyle = '#92d667';
  c.fillRect(-200, -200, 400, 370);
  for (const b of zones) {
    bloom(c, b.x, b.z, b.w * 0.84, b.h * 0.83, b.floor);
    for (let i = 0; i < 26; i++) {
      const a = rand() * Math.PI * 2;
      bloom(c, b.x + Math.sin(a) * b.w * 0.42, b.z + Math.cos(a) * b.h * 0.44, 11 + rand() * 13, 10 + rand() * 15, b.floor);
    }
  }
  for (let i = 0; i < 4500; i++) {
    const x = rand() * 400 - 200,
      z = rand() * 370 - 200;
    oval(c, x, z, 1 + rand() * 4, 0.5 + rand() * 2.6, i % 2 ? '#fffccd16' : '#3087520b');
    for (let k = 0; k < 4; k++) oval(c, x + rand() * 3, z + rand(), 0.13 + rand() * 0.15, 0.12, k % 2 ? '#fff8a455' : '#17655224');
  }
  for (const p of plants) {
    const r = p.size * (p.tree ? 3.5 : 1.9);
    bloom(c, p.x - 0.36, p.z - 0.4, r, r * 0.79, p.snow ? '#9ed0df' : '#64b65b');
  }
  c.lineCap = c.lineJoin = 'round';
  for (const [extra, color] of [
    [0.68, '#77af595e'],
    [0.38, '#b48950'],
    [0.21, '#fac073'],
    [0, '#ffde99']
  ] as const) {
    for (const path of side) stroke(c, path, 3.8 + extra, color);
    for (const path of lanes) stroke(c, path, 4.95 + extra, color);
  }
  // Footprints follow bends in the sand.
  for (const path of [...lanes, ...side]) {
    const w = lanes.includes(path) ? 2.475 : 1.9;
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i],
        dx = x - path[i - 1][0],
        dz = z - path[i - 1][1],
        d = Math.hypot(dx, dz) || 1;
      for (const s of [-1, 1]) {
        const r = (w - 0.08 - rand() * 0.52) * s;
        oval(c, x + (dz * r) / d, z - (dx * r) / d, 0.07 + rand() * 0.22, 0.08 + rand() * 0.07, rand() < 0.6 ? '#fff1c8' : '#eab16d');
        if (rand() > 0.36) oval(c, x + (dz * (r + s * 1.25)) / d, z - (dx * (r + s * 1.25)) / d, 0.14, 0.12, '#fffde6c9');
      }
      if (i % 3 === 0) {
        c.save();
        c.translate(x, z);
        c.rotate(Math.atan2(-dx, dz));
        const r = i % 2 ? 0.34 : -0.34;
        oval(c, r, 0, 0.19, 0.16, '#da9c526f');
        for (let k = -1; k <= 1; k++) oval(c, r + k * 0.16, 0.23 - 0.05 * Math.abs(k), 0.073, 0.089, '#da9c526f');
        c.restore();
      }
    }
  }
  for (const [w, col] of [
    [8.9, '#73bc63'],
    [8.3, '#f1c97e'],
    [7.7, '#fff4bf'],
    [7, '#aeefe0'],
    [6.15, '#58d8d5'],
    [4.9, '#3ac7d3']
  ] as const)
    stroke(c, creek, w, col);
  for (let i = 0; i < 590; i++) {
    const x = rand() * 399 - 199;
    oval(c, x, riverZ(x) + (rand() - 0.5) * 5, 0.12 + rand() * 0.45, 0.055 + rand() * 0.045, i % 2 ? '#cbfffbd9' : '#5ee1d9');
  }
  return canvas;
}
export function makeParkTexture() {
  const map = new CanvasTexture((painting ??= paint()));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
