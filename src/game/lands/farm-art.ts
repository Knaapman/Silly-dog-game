import { Toys } from '../village/house-art';

const cream = '#fff5d6',
  white = '#fffdfa',
  yolk = '#ffcf37',
  rose = '#ff8d8a',
  red = '#ef4440',
  brown = '#a75b31',
  peach = '#ffb97a',
  bark = '#734335',
  coal = '#383047',
  dark = '#2e2740',
  leaf = '#188755',
  lime = '#8ace36',
  sky = '#6adbf5',
  sea = '#078795';
const up: [number, number, number] = [0, 0, 0];
export const roots = [
  [7, -10],
  [11, -10],
  [15, -10],
  [7, -5],
  [11, -5],
  [15, -5]
];
export const chicks = [
  [-3, 1],
  [-13, -1],
  [3, 8]
];
export const hay = [
  [-15, 7],
  [-12.6, 8.7],
  [10, 10],
  [13, 11.8]
];

function barn(t: Toys) {
  // A classic Dutch red barn, with a round chicken sign and a nest for each chick.
  t.block('#a33134', [-10, 2.1, -16.2], [9.2, 4.2, 5.1], 0.13);
  for (let i = 0; i < 18; i++) t.block(i % 2 ? red : '#fb5952', [-14.28 + i * 0.503, 2.1, -13.6], [0.476, 4.2, 0.22], 0.075);
  for (let i = 0; i < 8; i++) t.block(i % 2 ? red : '#ee4b47', [-10, 4.28 + i * 0.295, -16.2], [9.13 - i * 1.135, 0.32, 5.18]);
  for (const d of [-1, 1]) {
    t.block(cream, [-10 + d * 4.44, 2.1, -13.48], [0.33, 4.2, 0.32]);
    t.block('#0d6671', [-10 + d * 2.52, 5.31, -16.2], [5.87, 0.34, 6.35], 0.1, [0, 0, -0.493 * d]);
    t.block('#2199a3', [-10 + d * 2.49, 5.47, -16.2], [5.85, 0.18, 6.32], 0.07, [0, 0, -0.493 * d]);
    t.block(cream, [-10 + d * 2.5, 5.35, -13], [5.88, 0.4, 0.35], 0.11, [0, 0, -0.493 * d]);
    t.block(cream, [-10 + d * 1.84, 1.61, -13.36], [0.21, 3.2, 0.28], 0.05);
    const x = -10 + d * 3.2;
    t.block(cream, [x, 2.33, -13.42], [1.75, 1.75, 0.26], 0.12);
    t.block(sky, [x, 2.33, -13.29], [1.51, 1.51, 0.135]);
    t.block(cream, [x, 2.33, -13.21], [1.52, 0.1, 0.13]);
    t.block(cream, [x, 2.33, -13.21], [0.1, 1.52, 0.13]);
    t.block(cream, [x, 1.49, -13.22], [2.03, 0.16, 0.56], 0.05);
    for (let i = -1; i <= 1; i++) {
      t.egg(leaf, [x + i * 0.47, 1.72, -13.03], [0.36, 0.21, 0.28]);
      t.egg(i ? yolk : rose, [x + i * 0.47, 1.81, -12.81], [0.21, 0.21, 0.102]);
    }
  }
  t.block('#5c3035', [-10, 1.64, -13.4], [3.52, 3.26, 0.3]);
  t.block(cream, [-10, 3.33, -13.35], [4.3, 0.32, 0.49], 0.07);
  t.disc(cream, [-10, 4.93, -13.163], 1.29, 0.31);
  t.disc('#ffb12e', [-10, 4.93, -12.985], 1.124, 0.18);
  t.egg(white, [-10, 4.84, -12.8], [0.77, 0.693, 0.236]);
  for (const i of [-1, 0, 1]) t.egg(red, [-10 + i * 0.224, 5.52, -12.72], [0.134, i === 0 ? 0.266 : 0.19, 0.108], [0, 0, -i * 0.445]);
  for (const d of [-1, 1]) t.egg(dark, [-10 + d * 0.3, 4.93, -12.56], [0.075, 0.13, 0.07]);
  t.egg('#ff832e', [-10, 4.683, -12.58], [0.254, 0.147, 0.19]);
  for (const i of [-1, 0, 1]) {
    const x = -10 + i * 1.38;
    t.disc('#cc7b29', [x, 0.157, -10.65], 0.69, 0.314, up);
    t.ring('#ffc849', [x, 0.316, -10.65], 0.57, 0.135, [Math.PI / 2, 0, 0]);
    for (let j = 0; j < 7; j++) {
      const a = j * 0.8976;
      t.egg('#ffdf78', [x + 0.518 * Math.sin(a), 0.315, -10.65 + 0.518 * Math.cos(a)], [0.103, 0.112, 0.345], [0, a + 0.98, 0.12]);
    }
  }
}

function mill(t: Toys) {
  t.disc(cream, [11, 2.6, -17.5], 2.42, 5.22, up);
  for (const h of [0.26, 3.69, 5.12]) t.disc('#b95e33', [11, h, -17.5], 2.51, 0.24, up);
  t.egg('#267883', [11, 5.34, -17.5], [2.72, 2.03, 2.72]);
  t.egg(yolk, [11, 7.44, -17.5], [0.33, 0.37, 0.33]);
  t.block(brown, [11, 0.97, -15.08], [1.3, 1.94, 0.35], 0.126);
  t.egg('#7f3622', [11, 1.92, -15.08], [0.66, 0.58, 0.18]);
  t.egg(yolk, [11.38, 1.04, -14.87], [0.129, 0.129, 0.1]);
}

export function blades() {
  const t = new Toys();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      x = Math.sin(a),
      y = Math.cos(a);
    t.block(bark, [x * 1.93, y * 1.93, 0], [0.18, 3.9, 0.2], 0.065, [0, 0, -a]);
    t.block(cream, [x * 2.67, y * 2.67, 0.047], [0.85, 2.675, 0.132], 0.06, [0, 0, -a]);
    for (const k of [1.71, 2.63, 3.55])
      t.block(k === 2.63 ? '#ff8b76' : red, [x * k, y * k, 0.119], [0.85, 0.29, 0.042], 0.019, [0, 0, -a]);
  }
  t.disc(sea, [0, 0, 0], 0.687, 0.49);
  t.disc(yolk, [0, 0, 0.17], 0.45, 0.46);
  t.star([0, 0, 0.414], 0.314, cream);
  return t.finish();
}

export function field() {
  const t = new Toys();
  // A forked path joins the barn, tractor and vegetable patch.
  const path = (x: number, z: number, w: number, h: number, angle = 0) => t.egg('#f6d590', [x, 0.016, z], [w, 0.028, h], [0, angle, 0]);
  path(0, 2.65, 2.54, 4.12);
  path(-5, -3.9, 2.65, 10.47, 0.651);
  path(4.01, -1.62, 2.43, 8.21, -0.89);
  path(-10, -10.36, 4.77, 4.52);
  path(0, 2, 4.5, 4.5);
  // Three-toed footprints lead towards the chicken nests. Drops mark
  // the other fork, where the tractor waters the vegetables.
  for (let i = 0; i < 8; i++) {
    const dx = i % 2 ? 0.28 : -0.28,
      x = -2.46 - 0.876 * i + dx,
      z = -0.56 - 1.071 * i - dx;
    for (const k of [-1, 0, 1]) {
      const a = 0.675 + k * 0.72;
      t.egg('#d99455', [x - 0.126 * Math.sin(a), 0.052, z - 0.126 * Math.cos(a)], [0.061, 0.014, 0.174], [0, a, 0]);
    }
    t.egg('#d99455', [x, 0.052, z], [0.09, 0.013, 0.087]);
  }
  for (let i = 0; i < 4; i++) {
    const x = 1.89 + 0.94 * i,
      z = 0.341 - i * 0.773;
    t.egg('#59b7d2', [x, 0.055, z], [0.184, 0.015, 0.271], [0, -0.911, 0]);
    t.egg('#cef7f3', [x - 0.021, 0.071, z - 0.094], [0.06, 0.009, 0.087], [0, -0.911, 0]);
  }
  for (const [x, z] of [
    [-16, -11.8],
    [-15, -7],
    [-10, -4],
    [-8, -2],
    [-2, -6.8],
    [-2, -10.9],
    [1, -6],
    [2, -9],
    [2, -12],
    [4, -15.5],
    [17.78, -1.62],
    [8, 0.42],
    [12, -0.78],
    [14, 2.1],
    [-5, 4.7]
  ]) {
    t.egg('#95d053', [x, 0.018, z], [1.235, 0.028, 0.632], [0, 0.247 * x, 0]);
    for (const d of [-1, 0, 1]) {
      const dx = x + d * 0.524,
        dz = z + 0.262 * Math.sin(x + d * 5);
      const h = 0.186 + 0.084 * Math.sin(x + d);
      t.egg('#4eb762', [dx, 0.09, dz], [0.286, 0.102, 0.164], [0, d, 0]);
      t.egg(d === 0 ? '#ff8e52' : cream, [dx, h + 0.059, dz], [0.152, 0.135, 0.141]);
      t.egg(yolk, [dx, h + 0.13, dz + 0.097], [0.075, 0.064, 0.071]);
    }
  }
  // Sunflowers by the barn, short enough that a child remains visible.
  for (const dx of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const x = -10 + dx * (2.89 + i * 0.811),
        z = -12.44 - 0.286 * Math.cos(i),
        h = 1.21 + 0.344 * Math.sin(i * 1.78);
      t.disc(leaf, [x, h / 2, z], 0.057, h, up, 8);
      for (const d of [-1, 1]) t.egg(lime, [x + 0.157 * d, h * 0.43, z], [0.116, 0.267, 0.121], [0, 0, -d * 0.961]);
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        t.egg(yolk, [x + 0.251 * Math.sin(a), h + 0.251 * Math.cos(a), z], [0.126, 0.196, 0.081], [0, 0, -a]);
      }
      t.egg('#8c4327', [x, h, z + 0.072], [0.221, 0.221, 0.104]);
    }
  for (let i = 0; i < 27; i++) {
    const x = (i % 2 ? 1 : -1) * (2.125 + 0.18 * Math.cos(i));
    t.egg(i % 3 ? '#eabb86' : '#fff0b7', [x, 0.046, 4.7 + i * 0.349], [0.154, 0.019, 0.097]);
  }
  for (const [x, z] of roots) {
    t.block('#a95634', [x, 0.043, z], [3.79, 0.202, 4.48], 0.097);
    for (const i of [-1, 0, 1]) t.egg('#c67743', [x, 0.144, z + i * 1.3], [1.794, 0.097, 0.58]);
    for (const d of [-1, 1]) t.egg('#dc9556', [x + 1.12 * d, 0.212, z - 1.23 * d], [0.296, 0.049, 0.147]);
  }
  for (const z of [-12.33, -2.67]) t.block(brown, [11, 0.114, z], [12.25, 0.214, 0.186], 0.092);
  for (const x of [4.996, 17.004]) t.block(peach, [x, 0.114, -7.5], [0.186, 0.214, 9.52], 0.092);
  for (const [x, z] of hay) {
    t.disc('#e79427', [x, 0.711, z], 1.125, 1.43, up);
    for (let i = 0; i < 5; i++)
      t.disc(i === 1 || i === 3 ? '#cc7136' : i === 2 ? yolk : '#ffbd3e', [x, 0.152 + i * 0.278, z], 1.18, 0.254, up);
    t.disc('#ffe577', [x, 1.411, z], 1.025, 0.132, up);
    t.ring('#ffac33', [x, 1.47, z], 0.657, 0.06, [Math.PI / 2, 0, 0]);
  }
  return t.finish();
}

export function backdrop() {
  const t = new Toys();
  barn(t);
  mill(t);
  for (const side of [-1, 1]) {
    for (let i = -9; i <= 9; i++) {
      const z = 2.24 * i;
      t.block(cream, [side * 21.35, 0.71, z], [0.35, 1.422, 0.35], 0.082);
      for (const h of [0.416, 1.06]) t.block('#ffd29b', [side * 21.42, h, z], [0.198, 0.236, 2.294]);
      t.egg(i % 2 ? '#8ecf45' : '#63bd51', [side * 22.2, 0.798, z], [1.223, 1.254 + Math.cos(i) * 0.3, 1.4]);
    }
    for (const [i, z] of [-18, -11, -4, 4, 14, 19].entries()) {
      const x = side * 22.73,
        h = i % 2 ? 4.8 : 3.9;
      t.disc(bark, [x, h / 2, z], 0.48, h, up);
      t.egg(i % 2 ? '#4fb149' : '#7fc639', [x, h, z], [2.681, 2.871, 2.56]);
      for (let j = 0; j < 6; j++) {
        const a = j * 1.047;
        t.egg('#ff4a26', [x - side * 2.252, h + 1.349 * Math.sin(a), z + 1.232 * Math.cos(a)], [0.286, 0.291, 0.282]);
      }
    }
    for (let i = -4; i <= 4; i++)
      t.egg(i % 2 ? '#a2d850' : '#6dc958', [i * 5.49, 0.418, side * 23.692], [3.82, 2.016 + Math.cos(i) * 1.05, 2.87]);
    for (let i = 0; i < 15; i++) {
      const x = side * (5.48 + ((i * 3.252) % 13.83)),
        z = 4.5 + ((i * 4.721) % 14.32);
      for (let j = 0; j < 4; j++)
        t.egg(
          i % 2 ? cream : '#ffad78',
          [x + 0.143 * Math.sin((j * Math.PI) / 2), 0.18, z + 0.143 * Math.cos((j * Math.PI) / 2)],
          [0.131, 0.128, 0.132]
        );
      t.egg(yolk, [x, 0.255, z], [0.112, 0.109, 0.106]);
    }
  }
  return t.finish();
}

export function tractor() {
  const t = new Toys();
  t.block('#176568', [0, 0.715, 0], [1.62, 0.431, 3.345], 0.148);
  t.block('#21b380', [0, 1.137, 0.843], [1.66, 1.026, 1.991], 0.211);
  t.block('#5ae8a1', [0, 1.617, 0.754], [1.396, 0.219, 1.748], 0.108);
  t.block('#275160', [0, 1.015, 1.823], [1.189, 0.684, 0.105], 0.05);
  for (let i = -2; i <= 2; i++) t.block('#77bac3', [i * 0.194, 1.014, 1.884], [0.075, 0.554, 0.055]);
  for (const d of [-1, 1]) {
    t.disc(cream, [d * 0.633, 1.423, 1.814], 0.178, 0.187);
    t.block('#ffac33', [d * 1.021, 1.557, -0.727], [0.657, 0.209, 1.857], 0.096);
    t.disc(sky, [d * 1.197, 1.42, -1.697], 0.153, 0.422, [Math.PI / 2, 0, 0]);
  }
  t.block(brown, [0, 1.124, -0.86], [1.25, 0.392, 1.364], 0.17);
  t.block('#d98540', [0, 1.583, -1.392], [1.271, 0.964, 0.31], 0.15);
  t.disc(coal, [0.58, 1.947, 0.98], 0.103, 0.819, up);
  t.disc(dark, [0.58, 2.334, 0.98], 0.164, 0.178, up);
  t.ring(dark, [0, 1.749, -0.112], 0.376, 0.058, [0.693, 0, 0]);
  return t.finish();
}
export function tyres() {
  const t = new Toys();
  const axis: [number, number, number] = [0, Math.PI / 2, 0];
  for (const d of [-1, 1]) {
    t.disc(coal, [d * 1.123, 0, 0], 0.737, 0.53, axis);
    t.disc(yolk, [d * 1.355, 0, 0], 0.495, 0.147, axis);
    t.disc(red, [d * 1.443, 0, 0], 0.169, 0.135, axis);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      t.block(dark, [d * 1.117, Math.cos(a) * 0.713, Math.sin(a) * 0.713], [0.591, 0.118, 0.19], 0.052, [a, 0, 0]);
    }
  }
  return t.finish();
}

export function chick() {
  const t = new Toys();
  t.egg('#ffbc28', [0, 0.342, 0], [0.409, 0.311, 0.399]);
  t.egg('#ffdf55', [0, 0.735, 0.065], [0.471, 0.431, 0.413]);
  for (const d of [-1, 1]) {
    t.egg(white, [0.171 * d, 0.795, 0.444], [0.087, 0.096, 0.051]);
    t.egg(dark, [0.171 * d, 0.797, 0.475], [0.061, 0.085, 0.047]);
    t.egg('#ffa571', [0.31 * d, 0.688, 0.359], [0.087, 0.052, 0.048]);
    t.egg('#fff088', [0.343 * d, 0.411, 0.087], [0.134, 0.197, 0.171], [0, 0, 0.54 * d]);
    t.egg('#ff8623', [d * 0.184, 0.095, 0.141], [0.158, 0.092, 0.194]);
    t.egg('#ffcc32', [d * 0.067, 1.162, 0.054], [0.083, 0.155, 0.079], [0, 0, -0.543 * d]);
  }
  t.egg('#ff7824', [0, 0.688, 0.491], [0.131, 0.067, 0.107]);
  return t.finish();
}

export function carrot(golden = false) {
  const t = new Toys();
  for (let i = 0; i < 6; i++)
    t.egg(golden ? (i % 2 ? '#ffcf1d' : '#ffeb5d') : i % 2 ? '#ff8224' : '#ff9224', [0, 0.14 + i * 0.239, 0], [0.203 + 0.082 * i, 0.258, 0.203 + 0.082 * i]);
  for (const d of [-1, 1]) {
    t.egg(coal, [d * 0.186, 1.233, 0.538], [0.054, 0.084, 0.05]);
    t.egg(rose, [d * 0.332, 1.124, 0.423], [0.118, 0.05, 0.056]);
  }
  for (const d of [-1, 0, 1]) t.egg(d === 0 ? leaf : lime, [d * 0.282, 1.846, 0], [0.175, 0.527, 0.207], [0, 0, -d * 0.61]);
  return t.finish();
}

export function blossom() {
  const t = new Toys();
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    t.egg(cream, [0.174 * Math.sin(a), 0.174 * Math.cos(a), 0], [0.122, 0.166, 0.081], [0, 0, -a]);
  }
  t.egg(yolk, [0, 0, 0.048], [0.146, 0.146, 0.094]);
  return t.finish();
}
