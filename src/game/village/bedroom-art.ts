import { PLAYER_COLORS } from '../config';
import { THEMES, Toys } from './house-art';
import { friend } from './home-art';
import { stations, unlocks } from './bedroom-plan';

const ivory = '#fff6dc',
  gold = '#ffbc3d',
  oak = '#aa5639',
  ink = '#4c3552';
const flat: [number, number, number] = [0, 0, 0],
  down: [number, number, number] = [-Math.PI / 2, 0, 0];
export const themeFor = (slot: number, paint: number) => ([3, 1, 2, 0][slot] + paint) % THEMES.length;
export function floor(slot: number, theme: number, discoveries: number) {
  const t = new Toys();
  const c = PLAYER_COLORS[slot],
    [trim, cover, accent] = THEMES[theme];
  t.block(oak, [0, 0, 0], [11.74, 0.092, 9.52], 0.04);
  for (let i = -5; i <= 5; i++) t.block(i % 2 ? '#f8c785' : '#ffd699', [i * 1.04, 0.04, 0], [1.029, 0.074, 9.24]);
  // Flat tufted rug. Identity never changes with the wallpaper.
  t.disc(trim, [0, 0.09, 0.16], 2.42, 0.037, flat);
  t.disc(cover, [0, 0.115, 0.16], 2.32, 0.036, flat);
  t.ring(accent, [0, 0.132, 0.16], 2.02, 0.024, down);
  for (const side of [-1, 1]) {
    const x = side * 5.74;
    t.block(trim, [x, 0.14, -0.27], [0.28, 0.21, 8.94], 0.06);
    t.block(ivory, [x, 0.19, -0.25], [0.16, 0.19, 8.93], 0.075);
  }
  t.block(cover, [3.75, 0.108, -2.75], [3.32, 0.12, 2.5], 0.059);
  t.block(accent, [3.75, 0.17, -2.75], [3.06, 0.042, 2.27], 0.02);
  t.block(ivory, [0, 0.084, 3.54], [3.65, 0.115, 2.32], 0.057);
  t.block(c, [0, 0.145, 3.54], [3.43, 0.058, 2.14], 0.029);
  if (slot === 0) t.disc(ivory, [0, 0.19, 3.68], 0.86, 0.044, [0, Math.PI, 0], 3);
  if (slot === 1) t.disc(ivory, [0, 0.19, 3.54], 0.644, 0.044, flat);
  if (slot === 2) t.block(ivory, [0, 0.19, 3.54], [1.14, 0.043, 1.14], 0, [0, 0.785, 0]);
  if (slot === 3) t.star([0, 0.18, 3.54], 0.79, ivory, down);
  for (const d of [-1, 1]) {
    t.disc(ivory, [d * 1.23, 0.189, 3.54], 0.116, 0.05, flat, 8);
    t.block(oak, [d * 5.74, 0.34, 4.35], [0.36, 0.71, 0.36], 0.068);
    t.egg(c, [d * 5.74, 0.76, 4.35], [0.278, 0.278, 0.278]);
  }
  // One gold stud per unlocked choice. The child's own discoveries fill
  // these rows, even while a sibling is elsewhere collecting other things.
  function studs(item: keyof typeof unlocks, x: number, z: number) {
    const row = unlocks[item];
    row.forEach((value, i) => {
      const dx = x + (i - (row.length - 1) / 2) * 0.454;
      t.disc(oak, [dx, 0.094, z], 0.163, 0.057, flat, 10);
      t.disc(discoveries >= value ? '#ffe146' : '#bd8772', [dx, 0.134, z], 0.128, 0.052, flat, 10);
    });
  }
  studs('paint', -3.76, 3.98);
  studs('plush', -3.76, -0.04);
  studs('furniture', 3.76, -0.04);
  // The paint box, photo and pet basket have their own pictograms. The
  // plush and furniture can be changed directly at the matching object.
  for (const i of [0, 2, 4]) {
    const { x, z } = stations[i];
    t.disc(oak, [x, 0.141, z], 1.22, 0.109, flat);
    t.disc(ivory, [x, 0.212, z], 1.14, 0.061, flat);
    if (i === 0) {
      t.disc('#ffdc7e', [x, 0.261, z], 0.966, 0.044, flat);
      for (let k = 0; k < 4; k++) {
        const a = k * 1.36;
        t.disc(THEMES[k][1], [x + Math.cos(a) * 0.59, 0.298, z + Math.sin(a) * 0.59], 0.244, 0.065, flat, 12);
      }
      t.block(oak, [x + 0.06, 0.344, z + 0.23], [0.144, 0.101, 1.32], 0.04, [0, -0.824, 0]);
      t.egg(trim, [x + 0.611, 0.366, z - 0.29], [0.192, 0.126, 0.31], [0, -0.824, 0]);
    } else if (i === 2) {
      t.block(ink, [x, 0.29, z], [1.61, 0.12, 1.04], 0.052);
      t.block('#fa6e73', [x - 0.4, 0.3, z - 0.55], [0.424, 0.08, 0.28], 0.022);
      t.disc(ivory, [x, 0.38, z], 0.426, 0.078, flat);
      t.disc('#4188c6', [x, 0.452, z], 0.334, 0.09, flat);
      t.disc('#c7f6ff', [x - 0.09, 0.52, z - 0.11], 0.111, 0.048, flat, 10);
    } else {
      t.ring('#eb4973', [x, 0.287, z], 0.916, 0.09, down);
      for (const d of [-1, 1]) t.egg('#ff5576', [x + d * 0.226, 0.285, z], [0.318, 0.116, 0.61], [0, -d * 0.68, 0]);
    }
  }
  return t.finish();
}

export function wall(theme: number, slot: number) {
  const t = new Toys();
  const [trim, cover, accent] = THEMES[theme];
  // The right window opens into the garden room. A wide passage allows
  // even a giant animal to come and go without jumping over a wall.
  for (const [x,w] of [[-1.76,8.2],[5.53,.66]]) {
    t.block(trim, [x, 2.14, -4.59], [w, 4.29, 0.31], 0.13);
    t.block(cover, [x, 2.13, -4.43], [w-.15, 4.04, 0.13]);
    t.block(ivory, [x, 0.55, -4.29], [w-.08, 1.1, 0.16]);
    t.block(trim, [x, 1.08, -4.207], [w-.08, 0.19, 0.16]);
  }
  for (let i = -9; i <= 3; i++) t.block(accent, [i * 0.587, 1.994, -4.36], [0.131, 3.85, 0.022]);
  for (const x of [2.34,5.2]) t.block(ivory,[x,1.96,-4.32],[.17,3.92,.26],.052);
  t.block(cover,[3.77,3.87,-4.54],[3.1,.71,.37],.09);
  t.block(ivory,[3.77,3.54,-4.34],[3.1,.169,.23],.039);
  t.block(PLAYER_COLORS[slot],[3.77,.091,-4.58],[2.77,.08,1.61],.04);
  for(const s of [-1,1]) t.block(ivory,[3.77+s*.289,.139,-4.58],[.79,.019,.192],0,[0,-s*.56,0]);
  for (const d of [-1, 1]) {
    const x = d * 3.95;
    t.block(cover, [d * 5.74, 1.05, -3.39], [0.29, 2.1, 2.39], 0.08);
    t.block(trim, [d * 5.74, 2.11, -3.39], [0.42, 0.19, 2.48], 0.067);
    t.egg(gold, [d * 5.74, 2.22, -2.27], [0.23, 0.23, 0.23]);
    t.block(trim, [d * 2.9, 4.356, -4.38], [5.86, 0.46, 1.08], 0.08, [0, 0, -d * 0.076]);
    t.block(ivory, [d * 2.91, 4.238, -3.819], [5.89, 0.119, 0.1], 0, [0, 0, -d * 0.076]);
    if (d > 0) continue;
    t.block(trim, [x, 2.72, -4.295], [2.5, 2.38, 0.164], 0.08);
    t.block(ivory, [x, 2.72, -4.19], [2.34, 2.24, 0.148], 0.066);
    t.block('#69caee', [x, 2.72, -4.1], [2.08, 1.96, 0.09]);
    t.disc('#fff4ab', [x + 0.4, 3.19, -4.021], 0.294, 0.078);
    for (let i = -1; i <= 1; i++) t.egg(ivory, [x - 0.41 + i * 0.24, 2.98 + (i === 0 ? 0.12 : 0), -4.01], [0.272, 0.165, 0.053]);
    t.block(ivory, [x, 2.72, -3.967], [0.102, 2.02, 0.075]);
    t.block(ivory, [x, 2.74, -3.941], [2.19, 0.103, 0.08]);
    t.block(ivory, [x, 1.61, -4.05], [2.57, 0.14, 0.427], 0.065);
  }
  t.block(oak, [0, 2.414, -4.22], [4.3, 3.31, 0.27], 0.12);
  t.block(gold, [0, 2.414, -4.059], [4.18, 3.19, 0.131], 0.06);
  t.block(ivory, [0, 2.414, -3.974], [3.97, 2.989, 0.061]);
  t.disc(PLAYER_COLORS[slot], [0, 4.54, -3.81], 0.595, 0.206);
  t.star([0, 4.54, -3.675], 0.401, ivory);
  return t.finish();
}

export function plush(kind: number, slot: number) {
  if (kind < 3) return friend(kind + 1, slot);
  // Felt dragon and sleepy unicorn. The stitching picks up the child's ribbon.
  const t = new Toys();
  const dragon = kind === 3,
    fur = dragon ? '#62d69b' : '#ffe6ee',
    mane = dragon ? '#ff8b38' : '#c47ce4';
  for (const side of [-1, 1]) {
    t.egg(fur, [side * 0.154, 0.11, 0.08], [0.14, 0.11, 0.174]);
    t.egg(mane, [side * 0.264, 0.754, -0.014], [0.124, 0.244, 0.092], [0, 0, -side * 0.5]);
  }
  t.egg(fur, [0, 0.3, 0], [0.284, 0.281, 0.23]);
  t.egg(PLAYER_COLORS[slot], [0, 0.302, 0.084], [0.308, 0.061, 0.215]);
  t.egg(fur, [0, 0.584, 0.03], [0.425, 0.37, 0.354]);
  if (dragon) for (let i = -1; i <= 1; i++) t.egg(mane, [0.129 * i, 0.974 - 0.068 * Math.abs(i), 0], [0.079, 0.138, 0.07]);
  else {
    t.egg(gold, [0, 0.996, 0.165], [0.086, 0.242, 0.081], [0.24, 0, 0]);
    for (let i = 0; i < 3; i++) t.egg(mane, [-0.193 + 0.036 * i, 0.885 - i * 0.057, 0.21], [0.16, 0.061, 0.056], [0, 0, 0.4]);
  }
  t.egg(ivory, [0, 0.508, 0.337], [0.294, 0.136, 0.146]);
  for (const side of [-1, 1]) {
    t.egg(ink, [side * 0.184, 0.682, 0.345], [0.038, 0.052, 0.025]);
    t.egg(ink, [side * 0.078, 0.546, 0.472], [0.024, 0.019, 0.016]);
    t.egg('#ff8c8f', [side * 0.294, 0.569, 0.286], [0.071, 0.035, 0.037]);
  }
  return t.finish();
}

export function signpost() {
  const t = new Toys();
  t.block(oak, [0, 1.14, 0], [0.28, 2.25, 0.25], 0.044);
  t.block(oak, [0, 2.15, 0], [2.65, 1.38, 0.26], 0.127);
  t.block(ivory, [0, 2.15, 0.137], [2.49, 1.22, 0.19], 0.078);
  t.block('#654083', [0, 1.957, 0.238], [1.35, 0.142, 0.094]);
  for (const d of [-1, 1]) {
    t.block('#654083', [d * 0.613, 2, 0.254], [0.135, d === 1 ? 0.438 : 0.77, 0.111], 0.052);
    for (const s of [-1, 1])
      t.block(d < 0 ? PLAYER_COLORS[0] : PLAYER_COLORS[1], [d * 0.968, 2.16 + s * 0.128, 0.241], [0.38, 0.132, 0.096], 0.041, [
        0,
        0,
        -s * d * 0.76
      ]);
  }
  t.egg(gold, [-0.39, 2.177, 0.227], [0.153, 0.146, 0.11]);
  t.block('#ae79d5', [0.192, 2.153, 0.234], [0.764, 0.255, 0.151], 0.06);
  return t.finish();
}

// A postcard until the child hangs their own photo. Shared aspect with the
// bedside frame, so even a portrait photo fits without stretching.
export function postcard(slot: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 384;
  canvas.height = 288;
  const ctx = canvas.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 236);
  sky.addColorStop(0, ['#f98890', '#39bcff', '#4cc7c8', '#6442a9'][slot]);
  sky.addColorStop(1, ['#fff39a', '#c3f4ff', '#fffaaa', '#fea2bd'][slot]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 384, 288);
  function oval(x: number, y: number, rx: number, ry: number, c: string) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  oval(281, 80, 48, 48, '#fff6b8');
  for (const i of [0, 1, 2]) oval(61 + 33 * i, i === 1 ? 73 : 91, 33, 23, '#fff7dd');
  oval(280, 284, 236, 133, '#25898b');
  oval(39, 296, 300, 109, '#74bb71');
  oval(344, 298, 186, 73, '#ffd353');
  for (const [x, y] of [
    [65, 218],
    [108, 201],
    [313, 185]
  ]) {
    ctx.fillStyle = '#653848';
    ctx.fillRect(x - 5, y - 48, 10, 52);
    oval(x, y - 48, 23, 42, '#196275');
    oval(x + 7, y - 59, 12, 24, '#277988');
  }
  return canvas;
}
