import type { Coat } from '../coats';
import type { Species } from '../config';
import { Color, MathUtils } from 'three';
import { Sculpt } from './sculpt';

const cocoa = '#421e24',
  pink = '#ff8e9b',
  sides = [-1, 1];
const ink = '#201321';

function forelock(s: Sculpt, color: string, base: number) {
  s.sweep(
    color,
    [
      [-0.16, base - 0.06, 0.11],
      [-0.08, base + 0.01, 0.115],
      [0.02, base + 0.058, 0.11],
      [0.11, base + 0.102, 0.08],
      [0.14, base + 0.135, 0.02]
    ],
    [0.015, 0.094, 0.079, 0.04, 0],
    0.88
  );
  s.sweep(
    color,
    [
      [-0.12, base - 0.01, 0.07],
      [-0.11, base + 0.072, 0.07],
      [-0.06, base + 0.12, 0.06],
      [-0.035, base + 0.155, 0.025]
    ],
    [0.06, 0.062, 0.032, 0],
    0.95
  );
}

function horn(s: Sculpt, c: Coat, y: number) {
  const gold = c.extra!;
  s.sweep(
    gold,
    [
      [0, y, 0.263],
      [0, y + 0.105, 0.28],
      [0, y + 0.23, 0.285],
      [0, y + 0.36, 0.29]
    ],
    [0.086, 0.072, 0.044, 0],
    1,
    [0, 0, 1],
    18
  );
  for (let i = 0; i < 3; i++)
    s.oval('#ffdf6e', [0, y + 0.051 + i * 0.085, 0.276 + i * 0.005], [0.09 - i * 0.017, 0.028, 0.088 - i * 0.017], [0, 0, -0.24]);
}

function puppy(s: Sculpt, c: Coat) {
  // A lop-sided mask and a curved blaze, painted into the fur.
  const shade = new Color(),
    fur = new Color(c.fur),
    cream = new Color(c.light),
    mask = new Color(c.mark);
  s.oval(
    (x, y, z) => {
      const patch = 1 - MathUtils.smoothstep(((x + 0.209) / 0.216) ** 2 + ((y - 0.055) / 0.214) ** 2, 0.8, 1.12);
      const bib = 1 - MathUtils.smoothstep(y + 0.036 + 0.33 * x * x, -0.06, 0.025);
      const stripe = 1 - MathUtils.smoothstep(Math.abs(x) + y * 0.22, 0.027, 0.093);
      const front = MathUtils.smoothstep(z, -0.057, 0.128);
      return shade
        .copy(fur)
        .lerp(mask, patch * front)
        .lerp(cream, Math.max(bib, stripe) * front);
    },
    [0, 0, 0],
    [0.471, 0.42, 0.392],
    undefined,
    80,
    0.23
  );
  forelock(s, c.fur, 0.354);
  // Open smile with a dark inner lip.
  s.oval('#4a1725', [0, -0.185, 0.376], [0.167, 0.137, 0.063], [0.38, 0, 0], 30);
  for (const k of sides) {
    s.oval(c.light, [k * 0.095, -0.102, 0.379], [0.146, 0.1, 0.126], [0.08, 0, -k * 0.12], 30);
    s.oval('#45232a', [k * 0.207, 0.227, 0.28], [0.079, 0.024, 0.021], [-0.48, k * 0.46, -k * 0.067], 18);
    for (const [x, y, z] of [
      [0.135, -0.117, 0.501],
      [0.165, -0.081, 0.487],
      [0.18, -0.129, 0.478]
    ])
      s.oval('#aa6546', [k * x, y, z], [0.009, 0.009, 0.009], undefined, 9);
  }
  s.oval('#291923', [0, -0.032, 0.488], [0.111, 0.079, 0.076], undefined, 32, -0.34);
  s.oval('#856267', [-0.032, 0.003, 0.549], [0.029, 0.011, 0.007], [-0.28, -0.35, 0.18]);
  for (const k of sides) s.oval('#160f19', [k * 0.055, -0.05, 0.552], [0.022, 0.013, 0.008], [0.2, k * 0.44, k * 0.45]);
}

function kitten(s: Sculpt, c: Coat) {
  s.oval(
    (x, y, z) => {
      if (y < -0.089 && z > -0.06) return c.light;
      if (z > 0 && ((y > 0.172 + Math.abs(x) * 0.32 && Math.abs(x) < 0.042) || (y > 0.197 && Math.abs(Math.abs(x) - 0.54 * y) < 0.033)))
        return c.mark;
      if (Math.abs(x) > 0.31 && (Math.abs(y - 0.15 * z) < 0.027 || Math.abs(y + 0.091 - 0.15 * z) < 0.024)) return c.mark;
      return c.fur;
    },
    [0, 0, 0],
    [0.463, 0.391, 0.377],
    undefined,
    68,
    0.22
  );
  for (const k of sides) {
    s.oval(c.light, [k * 0.075, -0.094, 0.364], [0.126, 0.091, 0.077]);
    s.sweep(
      cocoa,
      [
        [0, -0.079, 0.449],
        [k * 0.024, -0.127, 0.436],
        [k * 0.08, -0.14, 0.431],
        [k * 0.124, -0.118, 0.434]
      ],
      [0.009, 0.01, 0.01, 0]
    );
    for (let i = 0; i < 2; i++)
      s.sweep(
        cocoa,
        [
          [0.269 * k, -0.087 - i * 0.065, 0.31],
          [k * 0.43, -0.076 - i * 0.1, 0.27],
          [0.592 * k, -0.055 - i * 0.15, 0.236]
        ],
        [0.009, 0.008, 0]
      );
  }
  s.oval('#cd515e', [0, -0.049, 0.438], [0.055, 0.039, 0.028], undefined, 20, -0.42);
}

function wool(s: Sculpt, c: Coat, magic: boolean) {
  s.oval(c.mark, [0, -0.015, 0.041], [0.357, 0.35, 0.34], undefined, 40, 0.22);
  s.oval(c.fur, [0, 0.02, -0.087], [0.44, 0.432, 0.374], undefined, 28);
  for (let i = 0; i < 14; i++) {
    const a = (2 * Math.PI * i) / 14;
    s.oval(c.fur, [0.373 * Math.sin(a), 0.34 * Math.cos(a) + 0.045, 0.019], [0.135, 0.145, 0.154]);
  }
  for (const j of [-2, -1, 0, 1, 2]) {
    s.oval(magic ? c.mane![j + 2] : c.fur, [0.136 * j, 0.301 - 0.02 * j * j, 0.215 - Math.abs(j) * 0.034], [0.118, 0.127, 0.134]);
  }
  if (magic) horn(s, c, 0.349);
  s.oval(pink, [0, -0.056, 0.383], [0.058, 0.04, 0.034], undefined, 20, -0.27);
  for (const k of sides)
    s.sweep(
      pink,
      [
        [0, -0.074, 0.401],
        [0, -0.144, 0.392],
        [k * 0.051, -0.169, 0.385],
        [k * 0.095, -0.138, 0.38]
      ],
      [0.013, 0.011, 0.011, 0]
    );
}

function snout(s: Sculpt, color: string, wide: number, y: number) {
  s.oval(color, [0, y, 0.391], [wide, 0.126, 0.112], undefined, 32);
  for (const k of sides)
    s.oval('#944057', [k * wide * 0.47, y + 0.004, 0.488], [wide * 0.136, 0.039, 0.017], [0, k * 0.29, -0.21 * k], 16);
  s.sweep(
    '#733349',
    [
      [-0.096, y - 0.119, 0.376],
      [-0.02, y - 0.151, 0.369],
      [0.067, y - 0.144, 0.366],
      [0.126, y - 0.106, 0.363]
    ],
    [0.004, 0.012, 0.013, 0]
  );
}

export function face(species: Species, c: Coat, compact = false) {
  const s = new Sculpt(compact);
  switch (species) {
    case 'dog':
      puppy(s, c);
      break;
    case 'cat':
      kitten(s, c);
      break;
    case 'sheep':
    case 'unisheep':
      wool(s, c, species === 'unisheep');
      break;
    case 'pig':
      s.oval(c.fur, [0, 0, 0], [0.475, 0.388, 0.385], undefined, 40, 0.22);
      snout(s, c.mark, 0.196, -0.077);
      forelock(s, c.fur, 0.335);
      break;
    case 'goat':
      s.oval(
        (x, y, z) => (Math.abs(x) > 0.108 + 0.52 * y && z > 0 ? c.mark : c.fur),
        [0, 0, 0],
        [0.405, 0.384, 0.337],
        undefined,
        56,
        0.06
      );
      for (const k of sides) {
        s.sweep(
          c.extra!,
          [
            [k * 0.192, 0.275, -0.056],
            [k * 0.259, 0.458, -0.06],
            [k * 0.339, 0.567, -0.13],
            [k * 0.415, 0.506, -0.244],
            [k * 0.41, 0.377, -0.271]
          ],
          [0.085, 0.079, 0.057, 0.036, 0.001]
        );
        s.sweep(
          c.mark,
          [
            [0, -0.22, 0.263],
            [k * 0.031, -0.367, 0.306],
            [k * 0.038, -0.452, 0.292],
            [k * 0.04, -0.487, 0.335]
          ],
          [0.069, 0.074, 0.04, 0],
          0.7
        );
      }
      forelock(s, c.fur, 0.332);
      s.oval(c.light, [0, -0.134, 0.31], [0.218, 0.16, 0.154], undefined, 32);
      s.oval('#4a2929', [0, -0.071, 0.454], [0.075, 0.041, 0.028], undefined, 20, -0.42);
      s.sweep(
        cocoa,
        [
          [-0.12, -0.17, 0.435],
          [-0.037, -0.206, 0.447],
          [0.073, -0.197, 0.445],
          [0.13, -0.151, 0.434]
        ],
        [0, 0.014, 0.013, 0]
      );
      break;
    case 'cow':
      s.oval(
        (x, y, z) => (((x - 0.27) / 0.239) ** 2 + ((y - 0.11) / 0.211) ** 2 < 1 || (z < 0 && x < -0.11 && y < 0.18) ? c.mark : c.fur),
        [0, 0, 0],
        [0.448, 0.403, 0.366],
        undefined,
        60,
        0.16
      );
      for (const k of sides)
        s.sweep(
          '#ffd184',
          [
            [k * 0.29, 0.225, -0.065],
            [k * 0.37, 0.324, -0.08],
            [k * 0.409, 0.407, -0.101],
            [k * 0.399, 0.479, -0.1]
          ],
          [0.069, 0.065, 0.037, 0]
        );
      forelock(s, c.mark, 0.36);
      snout(s, c.extra!, 0.295, -0.139);
      break;
    case 'duck':
      s.oval(c.fur, [0, 0, 0], [0.427, 0.391, 0.364], undefined, 40, 0.29);
      forelock(s, c.fur, 0.352);
      s.oval('#ed6415', [0, -0.153, 0.409], [0.179, 0.053, 0.133]);
      s.oval('#843321', [0, -0.114, 0.43], [0.176, 0.033, 0.143]);
      s.oval(c.extra!, [0, -0.079, 0.408], [0.207, 0.065, 0.175], undefined, 28);
      for (const k of sides) s.oval('#bd4716', [k * 0.063, -0.022, 0.476], [0.014, 0.009, 0.011]);
      break;
    case 'unicorn':
      s.oval(c.fur, [0, 0, 0], [0.395, 0.412, 0.362], undefined, 40, 0.14);
      snout(s, c.light, 0.209, -0.154);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.064;
        s.sweep(
          c.mane![i],
          [
            [x, 0.25, -0.28],
            [x, 0.393, -0.133],
            [x, 0.4, 0.109],
            [x - 0.024, 0.321, 0.23],
            [x - 0.078, 0.243 + 0.023 * i, 0.314]
          ],
          [0.07, 0.089, 0.092, 0.057, 0],
          0.94
        );
      }
      horn(s, c, 0.34);
      break;
  }
  if (species !== 'dog' && species !== 'sheep' && species !== 'unisheep') {
    for (const k of sides)
      s.oval(
        '#ff9396',
        [k * (species === 'goat' ? 0.253 : 0.302), -0.068, species === 'goat' ? 0.262 : 0.288],
        [0.061, 0.029, 0.017],
        [0.15, k * 0.646, -k * 0.17]
      );
  }
  return s.finish();
}

// Local origin at the pinna root (the duck's wings use the same joints).
export function ear(species: Species, c: Coat, k: number, compact = false) {
  const s = new Sculpt(compact);
  switch (species) {
    case 'dog':
      s.sweep(
        c.mark,
        [
          [0, 0, 0],
          [k * 0.135, 0.074, 0.025],
          [k * 0.215, -0.029, 0.064],
          [k * 0.235, -0.206, 0.073],
          [k * 0.241, -0.363, 0.11],
          [k * 0.219, -0.467, 0.118],
          [k * 0.204, -0.52, 0.111]
        ],
        [0.058, 0.09, 0.113, 0.126, 0.142, 0.098, 0.001],
        1.05,
        [0, 0, 1],
        24
      );
      break;
    case 'pig':
      s.sweep(
        c.mark,
        [
          [0, 0, 0],
          [k * 0.05, 0.101, 0.017],
          [k * 0.14, 0.16, 0.04],
          [k * 0.209, 0.14, 0.091],
          [k * 0.246, 0.041, 0.158]
        ],
        [0.119, 0.15, 0.118, 0.074, 0],
        0.57
      );
      s.oval('#df5b83', [k * 0.072, 0.066, 0.094], [0.087, 0.088, 0.023], [0, k * 0.2, 0]);
      break;
    case 'cat':
    case 'unicorn': {
      const cat = species === 'cat';
      const w = cat ? 0.177 : 0.124;
      s.sweep(
        c.fur,
        [
          [0, -0.11, 0],
          [0, 0.04, 0],
          [k * 0.064, 0.17, 0],
          [k * 0.112, 0.295, -0.022],
          [k * 0.117, 0.312, -0.028]
        ],
        [w * 0.73, w, w * 0.64, 0.034, 0],
        0.7
      );
      s.sweep(
        pink,
        [
          [0, 0.03, 0.095],
          [k * 0.046, 0.085, w * 0.61],
          [k * 0.075, 0.174, 0.071],
          [k * 0.107, 0.253, 0.023]
        ],
        [0.035, w * 0.61, w * 0.351, 0],
        0.36
      );
      break;
    }
    case 'duck':
      for (let j = 0; j < 3; j++) s.oval(c.mark, [0.052 * k, -0.044 * j, -0.086 * j], [0.126, 0.134, 0.282], [0.24 + j * 0.16, 0, 0]);
      break;
    default: {
      const goat = species === 'goat';
      const cow = species === 'cow';
      const tilt = goat ? 0.32 : cow ? -0.17 : 0.5;
      s.oval(cow ? c.mark : goat ? c.fur : c.mark, [k * 0.127, 0, 0], [0.199, 0.099, 0.081], [0, 0, -k * tilt], 24);
      s.oval(pink, [k * 0.142, 0, 0.063], [0.127, 0.052, 0.025], [0, 0, -k * tilt]);
    }
  }
  return s.finish();
}

export function pupil(species: Species, compact = false) {
  const s = new Sculpt(compact);
  const iris =
    species === 'cat'
      ? '#22bca1'
      : species === 'unisheep' || species === 'unicorn'
        ? '#815ada'
        : species === 'duck'
          ? '#2561a8'
          : '#a05329';
  s.oval(ink, [0, 0, 0], [0.855, 0.916, 0.338], undefined, 28);
  s.oval(iris, [0, -0.045, 0.068], [0.787, 0.831, 0.317], undefined, 26);
  s.oval(
    '#1b1120',
    [0, 0.068, 0.181],
    species === 'goat' ? [0.706, 0.414, 0.267] : species === 'cat' ? [0.457, 0.707, 0.255] : [0.671, 0.703, 0.269],
    undefined,
    26
  );
  s.oval('#ffffff', [-0.257, 0.368, 0.43], [0.222, 0.238, 0.084]);
  s.oval('#fff3db', [0.323, -0.212, 0.431], [0.09, 0.098, 0.053]);
  return s.finish();
}
