import * as T from 'three';
import { Model } from './market-models';
import { gem } from './dream-gardens';
import { meadow, type Nest } from './dream-flight';

const cream = '#ffffec',
  sun = '#ffc740',
  ink = '#403465',
  milk = '#d6efff';
const tau = 2 * Math.PI;
function halo(m: Model, color: string, r: number, y: number, d: number) {
  m.add(color, new T.TorusGeometry(r, d, 6, 36), [0, y, 0], [Math.PI / 2, 0, 0]);
}
export function nestModel(n: Nest) {
  const m = new Model(),
    r = n.r;
  m.add('#9783df', new T.CylinderGeometry(r, r - 0.15, 0.42, 32), [0, -0.24, 0], [0, 0, 0]);
  m.add(cream, new T.CylinderGeometry(r - 0.08, r, 0.12, 32), [0, -0.059, 0], [0, 0, 0]);
  halo(m, n.color, r - 0.16, 0.015, 0.089);
  halo(m, sun, 1.05, 0.021, 0.068);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12,
      x = Math.sin(a),
      z = Math.cos(a);
    m.oval(i % 2 ? milk : '#f3d9ff', [x * r * 0.86, -0.57, z * r * 0.86], [0.93, 0.62, 0.94], undefined, 8);
    m.oval(n.color, [x * 1.52, 0.012, z * 1.52], [0.081, 0.039, 0.081], undefined, 6);
    if (i % 3 === 0) gem(m, sun, [x * r * 0.86, -1.23, z * r * 0.86], 0.33);
  }
  return m.finish();
}
export function chick(color: string) {
  const m = new Model();
  m.oval(color, [0, 0, 0], [0.67, 0.66, 0.58], undefined, 14);
  m.oval(cream, [0, -0.096, 0.274], [0.59, 0.5, 0.36], undefined, 14);
  m.oval(color, [0, 0.615, 0], [0.16, 0.31, 0.14], [0.24, 0, -0.33]);
  m.oval(color, [-0.14, 0.582, 0], [0.112, 0.21, 0.115], [0, 0, 0.6]);
  for (const k of [-1, 1]) {
    m.oval(ink, [k * 0.224, 0.035, 0.61], [0.076, 0.103, 0.057]);
    m.oval(cream, [k * 0.224 - 0.017, 0.076, 0.658], [0.024, 0.029, 0.017]);
    m.oval('#ff94ac', [k * 0.34, -0.096, 0.567], [0.084, 0.055, 0.032], [0, k * 0.3, 0]);
    m.oval(color, [k * 0.679, -0.014, 0.05], [0.23, 0.38, 0.16], [0, 0, -0.84 * k]);
    m.oval(sun, [k * 0.24, -0.574, 0.11], [0.125, 0.094, 0.17]);
  }
  m.oval('#ffac33', [0, -0.068, 0.66], [0.115, 0.067, 0.135]);
  return m.finish();
}
export function crown() {
  const m = new Model();
  halo(m, sun, 0.392, 0.55, 0.067);
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    const x = 0.39 * Math.sin(a),
      z = 0.39 * Math.cos(a);
    m.add(sun, new T.ConeGeometry(0.16, 0.42, 5), [x, 0.69, z], [0, 0, 0]);
    m.oval(cream, [x, 0.9, z], [0.065, 0.065, 0.065]);
  }
  return m.finish();
}

export function plume() {
  const m = new Model();
  for (let i = 0; i < 4; i++)
    m.oval(
      i % 2 ? milk : cream,
      [0.5 - i * 0.057, 0.21 - i * 0.112, 0.12 - i * 0.18],
      [0.77 - 0.095 * i, 0.114, 0.166],
      [0, 0, 0.41 - i * 0.16]
    );
  gem(m, sun, [0.38, 0.29, 0.26], 0.18);
  return m.finish();
}
export function meadowModel() {
  const m = new Model();
  m.add(ink, new T.CylinderGeometry(3.2, 3.2, 0.09, 32), [0, 0.01, 0], [0, 0, 0]);
  halo(m, sun, 3, 0.08, 0.102);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    m.oval(i % 2 ? cream : sun, [Math.sin(a) * 2.67, 0.072, Math.cos(a) * 2.67], [0.088, 0.058, 0.088]);
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++) m.oval(cream, [k * 1.15, 0.087, -0.73 + i * 0.69], [1.04 - i * 0.24, 0.08, 0.34], [0, k * 0.51, 0]);
    m.rod(sun, [0, 0.117, -2.14], [k * 0.45, 0.117, -1.64], 0.084);
  }
  gem(m, sun, [0, 0.54, 0], 0.49);
  // Runway lights from the east footpath.
  for (let i = 0; i < 7; i++) {
    const z = -meadow.z - 3 - i * 0.64;
    m.oval(i % 2 ? cream : '#ffb14f', [0, 0.024, z], [0.27, 0.063, 0.17]);
  }
  return m.finish();
}
export function direction() {
  const m = new Model();
  for (const k of [-1, 1]) {
    m.rod(ink, [0, 0, 0.42], [k * 0.46, 0, -0.19], 0.17);
    m.rod(sun, [0, 0.1, 0.42], [k * 0.46, 0.1, -0.19], 0.13);
  }
  return m.finish();
}
