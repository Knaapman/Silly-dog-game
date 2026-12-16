import * as T from 'three';
import type { Vec3 } from '../layout';
import { Model } from '../village/market-models';
import { colours, star } from './fair-art';

const coral = '#ed385f',
  cream = '#fff5cf',
  grape = '#603696',
  blue = '#0a9db7',
  sun = '#ffbd25';
const tau = Math.PI * 2;
export const centers = { wheel: [-27, -24], coaster: [25, -9] } as const;
export const wheelRadius = 7.3;
export const gondolas = 8;

// The train starts on the flat, then climbs into the big banked hairpin.
// Sample the very same curve for both rails, the ties and the seats.
const points: Vec3[] = [
  [25, 0.36, -9],
  [31, 0.36, -9],
  [37, 1.9, -13],
  [38, 6, -23],
  [32, 9, -31],
  [25, 7, -28],
  [23, 1.6, -21],
  [18, 1.4, -20],
  [14, 4.4, -27],
  [9, 4, -28],
  [7, 1.3, -22],
  [10, 0.65, -16],
  [17, 0.36, -10]
];
export const rail = new T.CatmullRomCurve3(
  points.map((p) => new T.Vector3(...p)),
  true
);
export const railLength = rail.getLength();
export function railFrame(u: number) {
  const pos = rail.getPointAt(u);
  const dir = rail.getTangentAt(u);
  const right = new T.Vector3(dir.z, 0, -dir.x).normalize();
  return { pos, dir, right };
}

export function boardingPad() {
  const m = new Model();
  for (const [i, c] of [grape, cream, coral].entries())
    m.add(c, new T.CylinderGeometry(2.36 - i * 0.25, 2.38 - i * 0.25, 0.05, 30), [0, 0.039 + i * 0.047, 0], [0, 0, 0]);
  const path = new T.Shape();
  path.moveTo(-1.35, 0);
  path.lineTo(0, 1.05);
  path.lineTo(1.35, 0);
  path.lineTo(0.65, 0);
  path.lineTo(0.65, -0.95);
  path.lineTo(-0.65, -0.95);
  path.lineTo(-0.65, 0);
  path.closePath();
  m.add(cream, new T.ShapeGeometry(path), [0, 0.17, 0], [-Math.PI / 2, 0, 0]);
  return m.finish();
}
export const starGates = [14, 31, 51, 67];
export function gateAt(progress: number) {
  return starGates.findIndex((i) => progress >= i / 80 - 0.058 && progress <= i / 80 + 0.029);
}
export function trackBed() {
  const m = new Model();
  const rails = [-1, 1].map((side) =>
    Array.from({ length: 112 }, (_, i) => {
      const f = railFrame(i / 112);
      return f.pos.addScaledVector(f.right, 0.8 * side);
    })
  );
  for (const a of rails) m.add(coral, new T.TubeGeometry(new T.CatmullRomCurve3(a, true), 170, 0.112, 6, true), [0, 0, 0], [0, 0, 0]);
  for (let i = 0; i < 80; i++) {
    const { pos, right, dir } = railFrame(i / 80);
    const a = pos.clone().addScaledVector(right, 1.03),
      b = pos.clone().addScaledVector(right, -1.03);
    a.y -= 0.134;
    b.y -= 0.134;
    m.rod(i % 3 ? cream : sun, a.toArray(), b.toArray(), 0.096);
    if (i % 4 === 0 && pos.y > 0.94) {
      const bottom = pos.clone().setY(0.05);
      for (const k of [-1, 1]) {
        const foot = bottom.clone().addScaledVector(right, 1.27 * k);
        m.rod(
          blue,
          foot.toArray(),
          pos
            .clone()
            .addScaledVector(right, 0.63 * k)
            .toArray(),
          0.164
        );
        m.box(grape, foot.toArray(), [0.68, 0.22, 0.68]);
      }
    }
    if (starGates.includes(i)) {
      m.add(sun, new T.TorusGeometry(2.32, 0.128, 6, 36), [pos.x, pos.y + 1.53, pos.z], [0, Math.atan2(dir.x, dir.z), 0]);
      star(m, pos.x, pos.y + 3.89, pos.z, 0.56);
    }
  }
  return m.finish();
}
export function wheelFrame() {
  const m = new Model();
  for (const d of [-1, 1]) {
    m.rod(blue, [0, wheelRadius + 0.45, -1.62], [d * 4.25, 0.25, -2.4], 0.37);
    m.rod(cream, [0, wheelRadius + 0.45, -1.62], [d * 4.25, 0.25, -1.4], 0.15);
    m.box(grape, [d * 4.25, 0.36, -1.89], [1.84, 0.72, 2], 0.18);
    star(m, d * 4.25, 0.38, -0.88, 0.37);
  }
  m.rod(grape, [0, wheelRadius + 0.45, -2.24], [0, wheelRadius + 0.45, 0], 0.45);
  return m.finish();
}
export function spinner() {
  const m = new Model();
  for (const r of [wheelRadius, wheelRadius - 0.73, wheelRadius * 0.52])
    m.add(cream, new T.TorusGeometry(r, 0.115, 7, 56), [0, 0, 0], [0, 0, 0]);
  for (let i = 0; i < gondolas; i++) {
    const a = (tau * i) / gondolas;
    const x = wheelRadius * Math.sin(a),
      y = -wheelRadius * Math.cos(a);
    m.rod(colours[i % 4], [0, 0, 0], [x, y, 0], 0.162);
    m.rod(grape, [x, y, 0], [x, y, 1.49], 0.24);
    for (let k = 1; k <= 4; k++) {
      const b = a + (tau * k) / (5 * gondolas);
      m.oval(k % 2 ? sun : coral, [wheelRadius * Math.sin(b), -wheelRadius * Math.cos(b), 0.1], [0.18, 0.18, 0.18], undefined, 7);
    }
  }
  m.oval(coral, [0, 0, 0.2], [1.62, 1.62, 0.49]);
  star(m, 0, 0, 0.69, 1.21);
  return m.finish();
}
export function gondola(color: string, train = false) {
  const m = new Model();
  const w = train ? 2.36 : 3.37,
    d = train ? 2.62 : 2.73;
  m.box(color, [0, 0.2, 0], [w, 0.43, d], 0.17);
  m.box(cream, [0, 0.428, 0], [w - 0.16, 0.091, d - 0.16], 0.056);
  for (const side of [-1, 1]) {
    m.box(color, [(w - 0.16) * 0.5 * side, 0.694, 0], [0.18, 0.78, d], 0.086);
    m.box(sun, [(w - 0.16) * 0.5 * side, 1.048, 0], [0.21, 0.17, d], 0.083);
    if (train) for (const k of [-1, 1]) m.rod(grape, [side * 0.87, 0.15, k * 0.81], [side * 1.25, 0.15, k * 0.81], 0.246);
  }
  m.box(color, [0, 0.85, 0.063 - d * 0.5], [w, 1.03, 0.22], 0.102);
  m.box(color, [0, 0.556, d * 0.5 - 0.11], [w, 0.47, 0.21], 0.08);
  star(m, 0, 0.535, d * 0.5 + 0.03, 0.34);
  if (!train) {
    for (const x of [-1.47, 1.47]) m.rod(grape, [x, 0.79, -1.19], [x, 2.72, -1.19], 0.06);
    m.box(cream, [0, 2.74, -1.16], [3.3, 0.15, 0.4], 0.07);
    for (let i = -3; i <= 3; i++) m.oval(i % 2 ? color : cream, [i * 0.44, 2.66, -1.07], [0.23, 0.205, 0.172]);
  }
  return m.finish();
}
