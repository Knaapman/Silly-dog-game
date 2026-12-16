import { Sculpt } from '../player/sculpt';

const plum = '#7651bf',
  lilac = '#ac83fa',
  blush = '#ff7e9f',
  vanilla = '#fff2c8',
  ink = '#351c54';
const sides = [-1, 1];

// Short, broad legs and a low curved tail give the guide a distinct profile
// beside the taller turquoise safari dinosaur.
export function stegoBody() {
  const s = new Sculpt(true);
  s.oval(plum, [0, 1.05, 0], [1, 0.87, 1.51], undefined, 30);
  s.oval(lilac, [0, 0.86, 0.06], [0.98, 0.65, 1.44], undefined, 26);
  s.oval(vanilla, [0, 0.74, 0.34], [0.9, 0.51, 1.29], undefined, 24);
  s.sweep(
    plum,
    [
      [0, 1, -0.8],
      [0, 0.91, -1.53],
      [0.2, 0.72, -2.16],
      [0.52, 0.98, -2.77]
    ],
    [0.78, 0.53, 0.27, 0.045],
    1,
    [1, 0, 0]
  );
  for (let i = 0; i < 6; i++) {
    const z = 0.9 - 0.59 * i;
    const r = [0.39, 0.53, 0.61, 0.52, 0.36, 0.25][i];
    const y = [1.78, 1.97, 1.98, 1.76, 1.49, 1.21][i];
    s.oval(i % 2 ? '#ff8b38' : blush, [Math.max(0, i - 3) * 0.06, y, z], [0.19, r, 0.34], [-0.38, 0, 0], 17);
    for (const k of sides)
      s.oval('#ffdb56', [k * 0.14 + Math.max(0, i - 3) * 0.06, y + 0.11, z - 0.04], [0.06, r * 0.5, 0.16], [-0.38, 0, 0], 12);
  }
  for (const k of sides)
    for (const d of [-1, 0, 1]) {
      s.oval('#ffd7f1', [k * (d === 0 ? 0.91 : 0.84), 1.37 - 0.12 * Math.abs(d), d * 0.58], [0.124, 0.122, 0.15]);
    }
  return s.finish();
}

export function stegoHead() {
  const s = new Sculpt(true);
  s.oval(lilac, [0, 0.02, 0], [0.88, 0.81, 0.74], undefined, 32, 0.21);
  for (const k of sides) {
    s.oval(plum, [0.51 * k, 0.57, -0.15], [0.23, 0.32, 0.17], [0, 0, -0.69 * k]);
    s.oval(ink, [k * 0.412, 0.112, 0.622], [0.129, 0.188, 0.09], undefined, 22);
    s.oval('#ffffff', [k * 0.412 - 0.021, 0.19, 0.696], [0.054, 0.058, 0.032]);
    s.oval(blush, [k * 0.626, -0.14, 0.545], [0.165, 0.101, 0.087], [0, 0.59 * k, 0]);
  }
  s.oval(vanilla, [0, -0.23, 0.53], [0.571, 0.39, 0.419], undefined, 28);
  for (const d of sides) s.oval(plum, [d * 0.132, -0.099, 0.92], [0.041, 0.052, 0.025]);
  s.sweep(
    ink,
    [
      [-0.19, -0.32, 0.914],
      [0, -0.395, 0.912],
      [0.19, -0.32, 0.914]
    ],
    [0.021, 0.028, 0.021]
  );
  s.star([0, 0.482, 0.599], 0.178);
  return s.finish();
}

export function stegoFoot() {
  const s = new Sculpt(true);
  s.oval(plum, [0, 0.49, 0], [0.307, 0.46, 0.328]);
  s.oval(lilac, [0, 0.26, 0.01], [0.318, 0.263, 0.361]);
  for (const k of [-1, 0, 1]) s.oval(vanilla, [k * 0.138, 0.156, 0.3 - 0.037 * Math.abs(k)], [0.081, 0.088, 0.09]);
  return s.finish();
}

export function tracks() {
  const s = new Sculpt(true);
  for (const k of sides) {
    const x = k * 0.31,
      z = k * 0.66;
    s.oval('#ffe745', [x, 0.025, z], [0.323, 0.023, 0.34]);
    for (const toe of [-1, 0, 1])
      s.oval('#fff7cb', [x + toe * 0.3, 0.022, z + 0.49 - Math.abs(toe) * 0.13], [0.112, 0.022, 0.184], [0, 0.43 * toe, 0]);
  }
  return s.finish();
}
