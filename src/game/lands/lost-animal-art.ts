import { Sculpt } from '../player/sculpt';

const ink = '#352344', cream = '#fff6db';
const sides = [-1, 1];

// Each animal is one mesh. The hatchling's stripes continue over its crown
// so the family is easy to recognise from the high co-op camera.
export function stripedChick(hen = false) {
  const m = new Sculpt(true);
  const coat = (x: number) => Math.abs(Math.abs(x) - 0.225) < 0.078 ? '#883d29' : '#ffcc35';
  m.oval(hen ? cream : coat, [0, 0.42, -0.07], [0.5, 0.4, 0.56], undefined, 32);
  m.oval(hen ? cream : coat, [0, 0.86, 0.12], [0.53, 0.47, 0.48], undefined, 40);
  for (const d of sides) {
    m.oval(hen ? '#eba883' : '#f68718', [d * 0.46, 0.48, -0.07], [0.15, 0.25, 0.36], [0.34, 0, 0.3 * d]);
    m.oval('#ff8421', [d * 0.19, 0.09, 0.13], [0.18, 0.09, 0.24]);
    m.oval(ink, [d * 0.195, 0.92, 0.564], [0.069, 0.095, 0.044]);
    m.oval('white', [d * 0.195 - 0.012, 0.953, 0.6], [0.027, 0.031, 0.014]);
  }
  for (const i of [-1, 0, 1]) {
    m.oval(hen ? '#ee3051' : '#ffab18', [0, 1.33, 0.12 + i * 0.15], [0.085, i ? 0.154 : 0.25, 0.105], [-0.36 * i, 0, 0]);
  }
  m.oval('#ff8524', [0, 0.786, 0.614], [0.141, 0.077, 0.154]);
  return m.finish();
}

// A coral family with cream spots and a turquoise crest. Neither animal
// uses the nursery's pet registry, eggs or mount slots.
export function spottedDino() {
  const m = new Sculpt(true), coral = '#ff6361', mint = '#22c3af';
  m.sweep(coral, [[0, 0.6, -0.27], [0, 0.41, -0.85], [0.2, 0.58, -1.32]], [0.45, 0.26, 0.035], 1, [1, 0, 0]);
  m.oval(coral, [0, 0.63, -0.06], [0.61, 0.55, 0.85]);
  m.oval('#ffdb89', [0, 0.54, 0.12], [0.56, 0.46, 0.73]);
  m.oval(coral, [0, 1.22, 0.48], [0.69, 0.61, 0.64], undefined, 26);
  m.oval('#ffbc82', [0, 1.04, 0.95], [0.51, 0.24, 0.39]);
  for (const d of sides) {
    m.oval(ink, [d * 0.31, 1.39, 1.015], [0.092, 0.121, 0.072]);
    m.oval('white', [d * 0.31 - 0.017, 1.425, 1.079], [0.033, 0.04, 0.02]);
    m.oval('#a74358', [d * 0.14, 1.18, 1.242], [0.046, 0.035, 0.049]);
    for (const k of sides) m.oval(coral, [d * 0.353, 0.26, k * 0.441], [0.206, 0.265, 0.24]);
    for (const i of [-1, 0, 1]) {
      m.oval(cream, [d * (i ? 0.502 : 0.592), 0.79, i * 0.302 - 0.14], [0.05, 0.105, 0.104]);
      m.oval(cream, [d * 0.61, 1.3, 0.52 + i * 0.2], [0.082, 0.07, 0.073]);
    }
  }
  for (let i = 0; i < 5; i++) m.oval(mint, [0, 1.1 - i * 0.116, -0.2 - i * 0.22], [0.09, 0.229, 0.13], [-0.35, 0, 0]);
  for (let i = 0; i < 3; i++) m.oval(mint, [0, 1.81 - i * 0.065, 0.53 - i * 0.222], [0.094, 0.195, 0.151], [-0.35, 0, 0]);
  return m.finish();
}
