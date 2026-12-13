import type { Coat } from '../coats';
import type { Species } from '../config';
import { Sculpt, type Point } from './sculpt';

type Build = {
  head: Point;
  hip: Point;
  size: Point;
  eyes: Point;
  ears: Point;
  hat: Point;
  radius: number;
};
const wool: Build = {
  head: [0, 0.95, 0.48],
  hip: [0.166, 0.429, 0.273],
  size: [0.373, 0.337, 0.503],
  eyes: [0.14, 0.033, 0.338],
  ears: [0.348, 0.108, 0.075],
  hat: [0, 0.446, 0],
  radius: 0.087
};
// Head pivots also anchor the tongue, player marker and magic effects.
export const SPECIES_SPECS: Record<Species, Build> = {
  dog: {
    head: [0, 1.015, 0.49],
    hip: [0.175, 0.482, 0.289],
    size: [0.339, 0.342, 0.554],
    eyes: [0.187, 0.054, 0.333],
    ears: [0.304, 0.244, 0],
    hat: [0, 0.417, -0.01],
    radius: 0.114
  },
  pig: {
    head: [0, 0.835, 0.477],
    hip: [0.205, 0.334, 0.243],
    size: [0.412, 0.37, 0.548],
    eyes: [0.203, 0.053, 0.325],
    ears: [0.249, 0.199, 0.002],
    hat: [0, 0.397, 0],
    radius: 0.093
  },
  goat: {
    head: [0, 1.078, 0.465],
    hip: [0.161, 0.536, 0.29],
    size: [0.304, 0.316, 0.506],
    eyes: [0.163, 0.044, 0.289],
    ears: [0.327, 0.137, 0.024],
    hat: [0, 0.391, 0.047],
    radius: 0.094
  },
  sheep: wool,
  unisheep: { ...wool, hat: [0, 0.445, -0.097] },
  cat: {
    head: [0, 0.936, 0.449],
    hip: [0.15, 0.42, 0.265],
    size: [0.315, 0.306, 0.507],
    eyes: [0.193, 0.035, 0.317],
    ears: [0.255, 0.227, 0.006],
    hat: [0, 0.383, -0.017],
    radius: 0.106
  },
  duck: {
    head: [0, 0.96, 0.26],
    hip: [0.134, 0.237, 0],
    size: [0.366, 0.316, 0.482],
    eyes: [0.163, 0.042, 0.312],
    ears: [0.305, 0.533, 0.04],
    hat: [0, 0.401, 0],
    radius: 0.098
  },
  cow: {
    head: [0, 1.127, 0.56],
    hip: [0.202, 0.576, 0.318],
    size: [0.381, 0.364, 0.59],
    eyes: [0.182, 0.058, 0.31],
    ears: [0.368, 0.173, 0],
    hat: [0, 0.41, 0],
    radius: 0.096
  },
  unicorn: {
    head: [0, 1.214, 0.517],
    hip: [0.166, 0.58, 0.319],
    size: [0.327, 0.332, 0.547],
    eyes: [0.17, 0.036, 0.311],
    ears: [0.211, 0.29, -0.067],
    hat: [0, 0.451, -0.129],
    radius: 0.098
  }
};

export function body(animal: Species, c: Coat, band: string, compact = false) {
  const s = new Sculpt(compact);
  const { size, head, hip } = SPECIES_SPECS[animal];
  const y = hip[1] + 0.128;
  const duck = animal === 'duck',
    woolly = animal === 'sheep' || animal === 'unisheep';
  const base = duck ? 0.493 : y;
  s.oval(
    (x, h, z) => {
      if (
        animal === 'cow' &&
        (Math.hypot(z + 0.298, h - y + 0.066) < 0.205 ||
          Math.hypot(z - 0.144, h - y - 0.16) < 0.193 ||
          (x < -0.045 && z < -0.145 && h > y + 0.12))
      )
        return c.mark;
      if (animal === 'dog' && ((Math.hypot(x - 0.126, z + 0.206) < 0.185 && h > y) || (x < -0.19 && h > y && z < -0.037)))
        return c.mark;
      if (animal === 'cat' && h > y && z < 0.18 && Math.cos(30 * z) > 0.45 + x * x * 4.8) return c.mark;
      if ((duck || animal === 'dog' || animal === 'cat') && (h < base - 0.181 || (z > 0.32 && Math.abs(x) < 0.203))) return c.light;
      return c.fur;
    },
    [0, base, 0],
    size,
    undefined,
    52
  );
  if (woolly) {
    for (let i = 0; i < 32; i++) {
      const a = i * 2.39996,
        q = 1 - (2 * (i + 0.5)) / 32,
        r = Math.sqrt(1 - q * q);
      s.oval(c.fur, [r * Math.cos(a) * 0.326, y + q * 0.272, r * Math.sin(a) * 0.447], [0.146, 0.146, 0.152], undefined, 12);
    }
  }
  if (duck) {
    for (const k of [-1, 0, 1]) s.oval(c.fur, [k * 0.082, 0.565, -0.373], [0.102, 0.087, 0.237], [0.48, k * -0.36, 0]);
  }
  const neckRadius = duck ? 0.205 : animal === 'pig' ? 0.272 : 0.238;
  s.oval(c.fur, [0, (base + head[1]) * 0.5, head[2] * 0.663], [neckRadius, 0.414, neckRadius], [0.54, 0, 0]);
  // Folded bandana and a gold star tag. The knot stays visible when running away.
  const h = head[1] - 0.343,
    z = head[2] - 0.075;
  s.sweep(
    band,
    [
      [0, h + 0.197, z - 0.284],
      [0, h + 0.075, z - 0.103],
      [0, h, z + 0.064],
      [0, h - 0.028, z + 0.16]
    ],
    [0.17, 0.279, 0.259, 0.07],
    0.57,
    [0, 1, 0],
    32
  );
  s.oval(band, [0, h + 0.068, z + 0.05], [0.292, 0.088, 0.24], [0.278, 0, 0]);
  s.oval(band, [-0.236, h + 0.123, z - 0.11], [0.099, 0.076, 0.084]);
  s.sweep(
    band,
    [
      [-0.215, h + 0.13, z - 0.13],
      [-0.293, h + 0.142, z - 0.22],
      [-0.333, h + 0.092, z - 0.339],
      [-0.348, h + 0.039, z - 0.43]
    ],
    [0.048, 0.079, 0.063, 0],
    0.5,
    [1, 0, 0]
  );
  const tagY = h - 0.094,
    tagZ = z + 0.273;
  s.oval(band, [0, h - 0.008, z + 0.084], [0.295, 0.077, 0.198]);
  s.oval('#efa82e', [0, h - 0.032, tagZ], [0.029, 0.052, 0.022]);
  s.star([0, tagY, tagZ + 0.01], 0.099);
  if (c.mane) {
    for (let i = 0; i < 6; i++) s.oval(c.mane[i], [0, head[1] + 0.188 - i * 0.078, head[2] - 0.302 - i * 0.061], [0.116, 0.132, 0.163]);
  }
  return s.finish();
}

export function paw(species: Species, c: Coat, compact = false) {
  const s = new Sculpt(compact);
  const [, y] = SPECIES_SPECS[species].hip;
  const soft = species === 'dog' || species === 'cat';
  const r = species === 'dog' ? 0.121 : species === 'cow' || species === 'pig' ? 0.115 : species === 'duck' ? 0.052 : 0.094;
  s.oval(c.legs, [0, -y * 0.32, 0], [r * 1.12, y * 0.65, r * 1.14], [0, 0, 0], 20, -0.16);
  if (species === 'duck') {
    for (const k of [-1, 0, 1]) s.oval(c.feet, [k * 0.052, -y + 0.055, 0.079], [0.064, 0.053, 0.158], [0, k * 0.3, 0]);
  } else if (soft) {
    s.oval(c.feet, [0, -y + 0.134, 0.016], [r * 1.024, 0.129, r * 1.13]);
    for (const k of [-1, 0, 1]) {
      s.oval(c.feet, [r * 0.57 * k, -y + 0.085, 0.09 - 0.014 * Math.abs(k)], [r * 0.557, 0.086, r * 0.826]);
      s.oval('#ff96a1', [r * 0.57 * k, -y + 0.011, 0.113 - 0.018 * Math.abs(k)], [r * 0.285, 0.012, 0.042]);
    }
    s.oval('#fa8392', [0, -y + 0.006, 0.009], [r * 0.584, 0.013, r * 0.49]);
  } else {
    for (const k of [-1, 1]) s.oval(c.feet, [k * 0.042, -y + 0.09, 0.025], [r * 0.814, 0.092, r * 1.267], undefined, 16, -0.16);
  }
  return s.finish();
}

export function tail(species: Species, c: Coat, compact = false) {
  const s = new Sculpt(compact);
  switch (species) {
    case 'dog':
      s.sweep(
        (_, y) => (y > 0.272 ? c.light : c.fur),
        [
          [0, 0, 0],
          [0, 0.055, -0.155],
          [0.028, 0.168, -0.286],
          [0.058, 0.308, -0.334],
          [0.064, 0.43, -0.29],
          [0.041, 0.507, -0.208]
        ],
        [0.068, 0.105, 0.139, 0.142, 0.093, 0],
        1,
        [1, 0, 0],
        20
      );
      for (const k of [-1, 1])
        s.sweep(
          c.light,
          [
            [0.045, 0.325, -0.33],
            [0.069 + k * 0.062, 0.401, -0.332],
            [0.071 + 0.092 * k, 0.445, -0.339]
          ],
          [0.051, 0.045, 0],
          0.92,
          [0, 0, 1]
        );
      break;
    case 'cat':
      s.sweep(
        (_, y) => (y > 0.584 ? c.light : Math.cos(y * 33) > 0.103 ? c.mark : c.fur),
        [
          [0, 0, 0],
          [0, 0.062, -0.14],
          [0.045, 0.238, -0.25],
          [0.139, 0.468, -0.3],
          [0.274, 0.607, -0.311],
          [0.382, 0.57, -0.3],
          [0.426, 0.478, -0.29]
        ],
        [0.064, 0.086, 0.084, 0.078, 0.082, 0.08, 0.063],
        1,
        [0, 0, 1],
        18
      );
      s.oval(c.mark, [0.426, 0.478, -0.29], [0.064, 0.064, 0.064]);
      break;
    case 'cow':
      s.sweep(
        c.fur,
        [
          [0, 0, 0],
          [0, -0.071, -0.145],
          [0.036, -0.338, -0.19],
          [0.075, -0.48, -0.205]
        ],
        [0.044, 0.034, 0.027, 0.02]
      );
      s.oval(c.mark, [0.076, -0.484, -0.201], [0.069, 0.132, 0.07], undefined, 18, 0.4);
      break;
    case 'pig': {
      const curve: Point[] = [[0, 0, 0]];
      for (let j = 0; j < 20; j++) {
        const a = j * 0.54;
        curve.push([Math.sin(a) * 0.096, Math.cos(a) * 0.096, -0.071 - 0.009 * j]);
      }
      s.sweep(c.mark, curve, [0.036, 0.033, 0.03, 0.025, 0], 1, [0, 0, 1], 8);
      break;
    }
    case 'unicorn':
    case 'unisheep':
      c.mane!.forEach((col, i) => {
        const x = (i - 2.5) * 0.045;
        s.sweep(
          col,
          [
            [x * 0.4, 0, 0],
            [x, 0.098, -0.174],
            [x * 1.31, -0.033, -0.31],
            [x * 1.43, -0.224, -0.396],
            [x * 1.6, -0.322, -0.493],
            [x * 1.47, -0.273, -0.562]
          ],
          [0.035, 0.059, 0.068, 0.071, 0.061, 0],
          1,
          [1, 0, 0]
        );
      });
      break;
    default:
      s.oval(c.fur, [0, 0.062, -0.078], [0.139, 0.132, species === 'goat' ? 0.183 : 0.148], [0.56, 0, 0]);
  }
  return s.finish();
}
