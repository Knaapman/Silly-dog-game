import { Sculpt } from '../player/sculpt';
import { chick } from '../lands/farm-art';

const fudge = '#a35532',
  caramel = '#d88745',
  cream = '#fff2ca',
  ink = '#302033',
  rose = '#ff8b89',
  red = '#f33750',
  gold = '#ffad1b',
  sky = '#37badd';

function eye(s: Sculpt, x: number, y: number, z: number, r: number) {
  s.oval(ink, [x, y, z], [r, 1.2 * r, 0.54 * r], undefined, 12);
  s.oval('#ffffff', [x - 0.24 * r, y + 0.45 * r, z + 0.48 * r], [0.32 * r, 0.32 * r, 0.17 * r], undefined, 8);
}

function teddy() {
  const s = new Sculpt();
  // Strawberry-coloured paw pads and a striped pair of pyjamas.
  s.oval((_, y) => (Math.cos(y * 28) > 0 ? '#62dccc' : '#13b8be'), [0, 0.69, 0], [0.87, 0.74, 0.72]);
  s.oval(cream, [0, 0.76, 0.62], [0.49, 0.43, 0.115]);
  for (const side of [-1, 1]) {
    const x = 0.66 * side;
    s.oval(fudge, [x, 0.36, 0.53], [0.37, 0.39, 0.39]);
    s.oval(rose, [x, 0.3, 0.893], [0.176, 0.145, 0.045]);
    for (let i = -1; i <= 1; i++) s.oval(rose, [x + 0.139 * i, 0.514 - 0.046 * Math.abs(i), 0.877], [0.057, 0.07, 0.045], undefined, 8);
    s.oval(caramel, [x, 0.91, 0.35], [0.27, 0.28, 0.44], [-0.37, -side * 0.27, 0]);
  }
  return s.finish();
}

function face() {
  const s = new Sculpt();
  for (const d of [-1, 1]) {
    s.oval(fudge, [0.67 * d, 0.46, 0], [0.33, 0.33, 0.2]);
    s.oval('#ffab87', [0.67 * d, 0.46, 0.106], [0.22, 0.21, 0.115]);
    s.oval(rose, [0.52 * d, -0.128, 0.52], [0.133, 0.075, 0.05], [0, 0.49 * d, 0]);
  }
  s.oval(caramel, [0, 0, 0], [0.894, 0.717, 0.675], undefined, 20, 0.17);
  s.oval(cream, [0, -0.196, 0.58], [0.414, 0.271, 0.194]);
  s.oval(ink, [0, -0.095, 0.755], [0.165, 0.113, 0.089]);
  s.oval('#fbe3d3', [-0.057, -0.064, 0.826], [0.044, 0.025, 0.02]);
  s.oval('#713736', [0, -0.293, 0.76], [0.105, 0.096, 0.03]);
  s.oval(rose, [0, -0.332, 0.78], [0.076, 0.046, 0.017]);
  // Rolled night-cap and pompom.
  s.sweep(
    (_, y) => (Math.sin(y * 30) > 0 ? '#7365d7' : '#9a81ed'),
    [
      [0, 0.54, 0],
      [-0.058, 0.84, 0],
      [-0.39, 1.005, 0],
      [-0.61, 0.91, 0.075]
    ],
    [0.467, 0.334, 0.171, 0.035]
  );
  s.oval(cream, [0, 0.583, 0], [0.531, 0.113, 0.443]);
  s.oval('#ffd84e', [-0.64, 0.886, 0.076], [0.149, 0.149, 0.149]);
  return s.finish();
}

function eyes(open: boolean) {
  const s = new Sculpt();
  for (const d of [-1, 1]) {
    if (open) eye(s, 0.344 * d, 0.047, 0.618, 0.099);
    else
      s.sweep(
        ink,
        [
          [0.237 * d, 0.032, 0.657],
          [0.34 * d, -0.004, 0.631],
          [0.46 * d, 0.043, 0.584]
        ],
        [0.022, 0.032, 0.022]
      );
  }
  return s.finish();
}

function hen() {
  const s = new Sculpt();
  s.oval('#fff0c1', [0, 0.564, -0.056], [0.59, 0.48, 0.64]);
  for (const d of [-1, 1]) {
    s.oval(gold, [d * 0.21, 0.092, 0.057], [0.176, 0.086, 0.206]);
    s.oval('#ffbb38', [d * 0.12, 0.825, -0.62], [0.165, 0.342, 0.167], [-0.64, 0, -0.34 * d]);
  }
  s.oval('#fffdf2', [0, 1.026, 0.196], [0.528, 0.491, 0.496], undefined, 16, 0.21);
  for (const d of [-1, 1]) {
    eye(s, d * 0.205, 1.065, 0.651, 0.081);
    s.oval(rose, [d * 0.31, 0.952, 0.585], [0.09, 0.055, 0.046], [0, 0.42 * d, 0]);
  }
  s.oval(red, [0, 0.755, 0.665], [0.107, 0.145, 0.084]);
  s.oval('#ff9d24', [0, 0.884, 0.687], [0.147, 0.064, 0.091]);
  s.oval('#ffd13b', [0, 0.969, 0.716], [0.168, 0.085, 0.149]);
  for (let i = -1; i <= 1; i++) s.oval(red, [i * 0.124, 1.498 - 0.07 * Math.abs(i), 0.196], [0.104, 0.198, 0.104], [0, 0, -0.47 * i]);
  return s.finish();
}

export function makeFriends() {
  // Mirror the same half and hinge the wings at their inner edge.
  const butterfly = new Sculpt();
  butterfly.oval('#5e297d', [0.26, 0, -0.07], [0.29, 0.06, 0.23]);
  butterfly.oval('#fd53a1', [0.26, 0, -0.07], [0.23, 0.07, 0.17]);
  butterfly.oval('#fff19b', [0.36, 0, -0.1], [0.071, 0.079, 0.071]);
  butterfly.oval('#ff9935', [0.18, 0, 0.18], [0.19, 0.051, 0.14]);
  butterfly.oval('#482757', [0.01, 0, 0], [0.043, 0.067, 0.25]);
  const wing = new Sculpt();
  wing.oval('#fffef3', [0.183, -0.058, 0], [0.276, 0.144, 0.265]);
  for (let i = 0; i < 3; i++) wing.oval('#ffe5a7', [0.389, -0.087, 0.139 * (i - 1)], [0.199, 0.113, 0.093]);
  const egg = new Sculpt();
  egg.oval(cream, [0, 0, 0], [0.325, 0.435, 0.325], undefined, 14, 0.2);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    egg.oval(
      [rose, sky, gold][i % 3],
      [0.316 * Math.cos(a), 0.12 * Math.sin(i * 3.5), 0.316 * Math.sin(a)],
      [0.061, 0.061, 0.061],
      undefined,
      8
    );
  }
  const bubble = new Sculpt();
  bubble.oval('#9ceafa', [0, 0, 0], [1, 1, 1], undefined, 12);
  bubble.oval('#ffffff', [-0.36, 0.41, 0.812], [0.19, 0.25, 0.1], [0, -0.42, -0.33], 8);
  return {
    teddy: teddy(),
    face: face(),
    awake: eyes(true),
    asleep: eyes(false),
    hen: hen(),
    wing: wing.finish(),
    butterfly: butterfly.finish(),
    egg: egg.finish(),
    chick: chick(),
    bubble: bubble.finish()
  };
}

// A soft, striped fish big enough to see from the shared camera.
export function makeFish() {
  const s = new Sculpt();
  s.oval((x) => (Math.abs(x - 0.09) < 0.08 || Math.abs(x + 0.16) < 0.06 ? '#fff9c6' : '#f94f72'), [0, 0, 0], [0.438, 0.246, 0.191]);
  for (const d of [-1, 1]) {
    s.oval('#ffab34', [-0.463, 0.104 * d, 0], [0.216, 0.099, 0.063], [0, 0, -0.606 * d]);
    s.oval(cream, [0.226, 0.022, 0.149 * d], [0.084, 0.089, 0.056]);
    s.oval(ink, [0.237, 0.024, 0.193 * d], [0.041, 0.051, 0.034]);
    s.oval('#ffb338', [-0.044, -0.052, 0.188 * d], [0.141, 0.07, 0.045], [0, 0, 0.32]);
  }
  return s.finish();
}
