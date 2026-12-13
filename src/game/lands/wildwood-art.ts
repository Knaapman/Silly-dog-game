import * as T from 'three';
import { Model } from '../village/market-models';

export const trees = [
  [-55, -35],
  [-50, -27],
  [-44, -38],
  [-36, -31],
  [-30, -39],
  [-20, -44],
  [-10, -37],
  [-2, -41],
  [-53, -9],
  [-45, -2],
  [-38, -8],
  [-29, -4],
  [-20, -7],
  [-18, -27],
  [-6, -26],
  [23, -40],
  [37, -42],
  [51, -39],
  [33, -31],
  [44, -27],
  [55, -19],
  [21, -21],
  [29, -13],
  [45, -12],
  [54, 2],
  [38, 3],
  [24, 1],
  [9, 0],
  [4, 12],
  [13, 21],
  [9, 33],
  [20, 42],
  [34, 40],
  [43, 32],
  [50, 41],
  [54, 25],
  [46, 17],
  [-54, 21],
  [-43, 22],
  [-47, 36],
  [-54, 44],
  [-34, 41],
  [-28, 32],
  [-22, 22],
  [-16, 39],
  [-3, 42],
  [-3, 30]
];
export const caps = [
  [-41, -19],
  [-36, -22],
  [-31, -18],
  [-26, -21],
  [-21, -17]
];
export const pitch = Math.atan2(6, 20),
  length = Math.hypot(6, 20);
const bark = '#995738',
  wood = '#db8b4c',
  cream = '#fff0c1',
  gold = '#ffd331',
  teal = '#1a9082';
export function tree(i: number) {
  const m = new Model();
  const leaf = ['#199574', '#71b640', '#319b52'][i];
  m.add(bark, new T.CylinderGeometry(0.54, 1, 7, 9), [0, 3.5, 0], [0, 0, 0]);
  for (let j = 0; j < 4; j++) {
    const a = j * 1.57 + i,
      x = Math.sin(a),
      z = Math.cos(a);
    m.rod(bark, [0, 3 + j * 0.6, 0], [x * 2.7, 6 + j * 0.6, z * 2.7], 0.34);
    m.oval(leaf, [x * 2, 7 + j * 0.55, z * 2], [2.65, 2.7, 2.65]);
    m.oval('#84be48', [x, 0.2, z], [0.9, 0.65, 0.9]);
  }
  m.oval(['#44bc79', '#a3d946', '#68c759'][i], [0, 10, 0], [3.3, 3 + i * 0.65, 3.3]);
  return m.finish();
}

export function woodland() {
  const m = new Model();
  function trail(points: number[][]) {
    const path = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
    // A very flat tube leaves a rounded edge on the sandy track.
    const geo = new T.TubeGeometry(path, 60, 2.35, 8, false);
    geo.scale(1, 0.018, 1);
    m.add('#edcd86', geo, [0, 0.004, 0], [0, 0, 0]);
  }
  trail([
    [-60, 8],
    [-39, 12],
    [-11, 7],
    [1, -9],
    [14, -30],
    [12, -51]
  ]);
  trail([
    [-40, 12],
    [-49, 1],
    [-46, -15],
    [-41, -19]
  ]);
  trail([
    [-11, 7],
    [-12, 23],
    [2, 27],
    [21, 23],
    [28, 24],
    [38, 15],
    [29, -5],
    [14, -30]
  ]);
  for (let i = 0; i < trees.length; i++) {
    const [x, z] = trees[i];
    m.oval(i % 2 ? '#76c555' : '#86ce55', [x, -0.12, z], [4 + (i % 3), 0.22, 4], [0, 0, 0], 8);
    for (let j = 0; j < 4; j++) {
      const u = x + Math.sin(j * 2.2 + i) * 3,
        v = z + Math.cos(j * 2.2 + i) * 3;
      m.oval('#50ac53', [u, 0.31, v], [0.93, 0.74, 0.9], [0, 0, 0], 6);
      m.oval([cream, '#ffb3cb', gold][(i + j) % 3], [u, 0.98, v + 0.28], [0.26, 0.21, 0.26], [0, 0, 0], 6);
    }
  }
  // Stone hearth and log seating.
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.oval('#877788', [28 + Math.sin(a) * 1.6, 0.24, 24 + Math.cos(a) * 1.6], [0.51, 0.44, 0.51]);
  }
  for (const s of [-1, 1]) {
    m.rod(bark, [28 + s * 5, 0.45, 21], [28 + s * 5, 0.45, 27], 0.51);
    m.rod(cream, [28 + s * 5, 0.45, 26.99], [28 + s * 5, 0.45, 27.04], 0.38);
    m.rod(bark, [27, 0.3, 24 - s], [29, 0.3, 24 + s], 0.28);
  }
  return m.finish();
}

export function platforms() {
  const m = new Model();
  for (const x of [-15, -7])
    for (const z of [-21, -15]) {
      m.rod(bark, [x, 0, z], [x, 6, z], 0.46);
      m.rod(bark, [x, 3, z], [-11, 5.75, z], 0.28);
    }
  for (let i = 0; i < 10; i++) m.box(i % 2 ? wood : '#edaa61', [-15.5 + i, 5.77, -18], [1, 0.46, 8], 0.07);
  for (let i = 0; i < 26; i++) {
    const t = (i + 0.5) / 26;
    m.box(i % 2 ? wood : '#edaa61', [-11, 6 * t - 0.16, 6 - 20 * t - 0.048], [5, 0.34, length / 26], 0.06, [pitch, 0, 0]);
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 5; i++) {
      const y = 1.2 * i,
        z = 6 - i * 4,
        x = -11 + 2.42 * s;
      m.rod(bark, [x, y - 0.35, z], [x, y + 0.83, z], 0.13);
      m.oval(gold, [x, y + 0.87, z], [0.19, 0.18, 0.19]);
    }
    m.rod(cream, [-11 + 2.42 * s, 0.65, 6], [-11 + 2.42 * s, 6.65, -14], 0.065);
  }
  caps.forEach(([x, z], i) => {
    m.rod(cream, [x, 0, z], [x, i + 0.7, z], 0.64);
    m.oval('#ffc78c', [x, i + 0.52, z], [1.87, 0.33, 1.87]);
    m.add(
      ['#ef5645', '#ff8a30', '#e74883', '#9560df', '#249ea6'][i],
      new T.CylinderGeometry(1.59, 2, 0.48, 18),
      [x, i + 0.76, z],
      [0, 0, 0]
    );
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      m.oval(cream, [x + 1.23 * Math.sin(a), i + 1, z + 1.23 * Math.cos(a)], [0.18, 0.03, 0.18]);
    }
  });
  return m.finish();
}

export function lookout() {
  const m = new Model();
  for (const s of [-1, 1]) {
    for (const z of [-21, -17]) m.rod(bark, [-11 + s * 3, 6, z], [-11 + s * 3, 10, z], 0.19);
    m.box(teal, [-11 + s * 1.98, 10.48, -19], [4.62, 0.38, 6.25], 0.16, [0, 0, -s * 0.45]);
    m.oval('#62b756', [-11 + s * 3, 10, -21], [3, 2, 2.8]);
  }
  m.rod(gold, [-11, 11.4, -22], [-11, 11.4, -15.86], 0.22);
  m.rod(cream, [-11, 11, -16], [-11, 9.3, -16], 0.06);
  m.add('#ffab1c', new T.CylinderGeometry(0.32, 0.68, 0.85, 16), [-11, 8.94, -16], [0, 0, 0]);
  m.oval(gold, [-11, 8.5, -16], [0.73, 0.14, 0.73]);
  m.oval(bark, [-11, 8.32, -16], [0.16, 0.19, 0.16]);
  return m.finish();
}

export function fox() {
  const m = new Model(),
    ginger = '#ed6c29';
  m.oval(ginger, [0, 0.68, 0], [0.57, 0.82, 0.59]);
  m.oval(cream, [0, 0.63, 0.24], [0.45, 0.6, 0.43]);
  m.oval(ginger, [0, 1.53, 0], [0.81, 0.68, 0.7]);
  for (const s of [-1, 1]) {
    m.add(ginger, new T.ConeGeometry(0.37, 0.84, 6), [s * 0.53, 2, 0], [0, 0, -s * 0.28]);
    m.oval('#3e2535', [s * 0.31, 1.58, 0.63], [0.095, 0.128, 0.09]);
    m.oval(cream, [s * 0.24, 1.34, 0.5], [0.42, 0.25, 0.26]);
    m.oval('#5e352e', [s * 0.33, 0.16, 0.41], [0.22, 0.17, 0.28]);
  }
  m.oval('#3e2535', [0, 1.41, 0.76], [0.13, 0.09, 0.11]);
  m.oval(ginger, [0.64, 0.55, -0.26], [0.81, 0.36, 0.33], [0, 0, 0.37]);
  m.oval(cream, [1.27, 0.82, -0.26], [0.3, 0.28, 0.26]);
  return m.finish();
}
