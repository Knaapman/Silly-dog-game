import { Sculpt } from '../player/sculpt';
import { CanvasTexture } from 'three';

export const hearth: [number, number, number] = [-21, 0, 19];

/** The fire is a soft toy with a face. Everyone can walk straight through it. */
export function campfire() {
  const base = new Sculpt(),
    flame = new Sculpt(),
    note = new Sculpt();
  base.oval('#98724f', [0, 0.03, 0], [1, 0.04, 1], undefined, 24);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6;
    base.oval(
      ['#a0919e', '#b7abbd', '#d2bcc5'][i % 3],
      [0.98 * Math.sin(a), 0.12, 0.98 * Math.cos(a)],
      [0.25, 0.18 + 0.03 * Math.sin(i * 1.35), 0.22],
      [0, a, 0],
      10
    );
  }
  for (let i = 0; i < 3; i++) {
    const a = (Math.PI * i) / 3 + 0.26;
    base.oval('#a04936', [0, 0.21 + i * 0.048, 0], [0.17, 0.16, 0.99], [0, a, 0], 12);
    for (const k of [-1, 1])
      base.oval('#ffbb78', [k * 0.938 * Math.sin(a), 0.21 + i * 0.048, k * 0.938 * Math.cos(a)], [0.088, 0.08, 0.063], [0, a, 0], 10);
  }
  for (const s of [-1, 1]) {
    // Cushions to sit on, each with a paw embroidered in the middle.
    const x = s * 2.15;
    base.oval('#722f36', [x, 0.08, 0], [0.72, 0.115, 0.69]);
    base.oval(s < 0 ? '#e35274' : '#0e9393', [x, 0.16, 0], [0.725, 0.201, 0.69]);
    base.oval(s < 0 ? '#ff8b98' : '#57dfdb', [x, 0.26, 0], [0.705, 0.16, 0.67]);
    base.oval('#fff5ca', [x, 0.414, 0.126], [0.208, 0.024, 0.17]);
    for (let j = -1; j < 2; j++)
      base.oval('#fff5ca', [x + 0.206 * j, 0.408, -0.18 + 0.093 * Math.abs(j)], [0.078, 0.024, 0.091], undefined, 8);
  }
  const shade = (_: number, y: number) => (y > 1.3 ? '#ff4a38' : y > 1 ? '#ff7733' : '#ffb535');
  flame.sweep(
    shade,
    [
      [0, 0.03, 0],
      [0, 0.35, 0],
      [0, 0.78, 0],
      [-0.13, 1.14, 0],
      [0.07, 1.57, 0]
    ],
    [0.17, 0.56, 0.47, 0.23, 0.015],
    0.78,
    undefined,
    16
  );
  flame.oval('#ffe76a', [0, 0.423, 0.244], [0.414, 0.404, 0.22]);
  for (const k of [-1, 1]) {
    flame.sweep(
      '#ff8c1f',
      [
        [0.23 * k, 0.17, 0],
        [0.499 * k, 0.428, 0.03],
        [0.66 * k, 0.99, 0.043]
      ],
      [0.145, 0.197, 0.01],
      0.92
    );
    flame.oval('#612842', [0.154 * k, 0.54, 0.452], [0.046, 0.071, 0.025], undefined, 8);
    flame.oval('#ff8f53', [0.25 * k, 0.44, 0.423], [0.065, 0.032, 0.021], undefined, 8);
  }
  flame.sweep(
    '#76394a',
    [
      [-0.071, 0.424, 0.465],
      [0, 0.39, 0.47],
      [0.071, 0.424, 0.465]
    ],
    [0.016, 0.016]
  );
  note.oval('#ff5a9a', [-0.08, 0, 0], [0.159, 0.117, 0.086], [0, 0, 0.4], 12);
  note.sweep(
    '#ff5a9a',
    [
      [0.038, 0, 0],
      [0.038, 0.386, 0],
      [0.065, 0.473, 0],
      [0.192, 0.38, 0],
      [0.264, 0.235, 0]
    ],
    [0.054, 0.054, 0.072, 0.062, 0.015]
  );
  note.oval('#ffefb9', [-0.122, 0.046, 0.069], [0.049, 0.021, 0.022], [0, 0, 0.44], 9);
  return { base: base.finish(), flame: flame.finish(), note: note.finish() };
}

export function halo() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.24, '#ffffff95');
  grad.addColorStop(0.6, '#ffffff32');
  grad.addColorStop(1, '#ffffff00');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new CanvasTexture(canvas);
}

// A pocket-sized calf pilots the saucer. Its landing lights and eyes are
// part of the same mesh so the number of views doesn't multiply the cost.
export function saucer() {
  const s = new Sculpt();
  s.oval('#5e498e', [0, -0.093, 0], [0.85, 0.245, 0.83], undefined, 20);
  s.oval('#35cfcc', [0, 0.067, 0], [1, 0.23, 0.96], undefined, 20);
  s.oval('#364575', [0, 0.16, 0], [0.72, 0.147, 0.7], undefined, 16);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6;
    s.oval(i % 2 ? '#fff173' : '#fcc5e3', [0.91 * Math.sin(a), 0.017, 0.9 * Math.cos(a)], [0.099, 0.075, 0.096], undefined, 8);
  }
  s.oval('#fff8d9', [0, 0.645, 0], [0.53, 0.506, 0.46], [0, 0, 0], 16, 0.44);
  for (const k of [-1, 1]) {
    s.oval('#ffbd56', [k * 0.34, 1.08, -0.05], [0.075, 0.193, 0.085], [0, 0, -k * 0.3], 10);
    s.oval('#553f5e', [k * 0.546, 0.834, 0.03], [0.249, 0.14, 0.121], [0, 0, k * 0.3], 12);
    s.oval('#f9adb1', [k * 0.58, 0.832, 0.117], [0.159, 0.076, 0.056], [0, 0, k * 0.3], 10);
    if (k < 0) s.oval('#553f5e', [-0.223, 0.794, 0.332], [0.231, 0.266, 0.096], [0, -0.45, 0], 12);
    s.oval('#311d45', [k * 0.196, 0.731, 0.441], [0.063, 0.093, 0.037], undefined, 10);
    s.oval('#fff', [k * 0.191 - 0.013, 0.77, 0.477], [0.024, 0.029, 0.018], undefined, 8);
  }
  s.oval('#ffb8ad', [0, 0.522, 0.382], [0.344, 0.167, 0.176], undefined, 14);
  for (const k of [-1, 1]) s.oval('#a44656', [k * 0.108, 0.554, 0.544], [0.032, 0.04, 0.019], undefined, 8);
  s.sweep(
    '#a44656',
    [
      [-0.044, 0.472, 0.556],
      [0, 0.454, 0.558],
      [0.044, 0.472, 0.556]
    ],
    [0.012, 0.012]
  );
  return s.finish();
}
