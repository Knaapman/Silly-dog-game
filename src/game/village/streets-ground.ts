import { CanvasTexture, SRGBColorSpace } from 'three';
import { seededRandom } from '../clock';

// All the paving is painted into one horizontal surface. (x,z) in the painting
// matches (x,z) in the street, including the two doors and the station.
export const lamps = [
  [-22, 6],
  [-14.9, 6.05],
  [7.9, 6.05],
  [22.5, 6],
  [-22, 12],
  [2.65, 12],
  [22.5, 12]
];
export const trees = [
  [-24, -16, 1.3],
  [-21.9, -6.9, 1.15],
  [-24.3, 2.8, 1.1],
  [-24.9, 19.5, 1.17],
  [-4.4, 20.7, 0.8],
  [24.9, 15, 1.15],
  [26.2, -2.6, 1.1],
  [22.8, -9.5, 1.2],
  [25.8, -17.5, 1.32],
  [-18.6, -1.7, 0.86],
  [-7.24, 2.45, 0.79],
  [4.08, -9.45, 0.54]
];
export const hedges = [
  [-17.5, 4.1, 4.4],
  [-7.25, 4.1, 1.9],
  [4.13, -5.69, 1.3],
  [3.85, -1.99, 1.65],
  [-3.94, -1.99, 1.65],
  [-4.8, 14.33, 3.8],
  [-15.6, 21.8, 4.5],
  [12.4, 21.6, 4.5],
  [-26, 13.3, 2.5],
  [26, 5, 3]
];
export const mailboxes = [
  [-12.1, 4.3],
  [2.55, -5.7],
  [-19.8, 12.35],
  [24.5, 5.5]
];
export const terrainSize = [64, 48] as const;

export function makeGround() {
  const tile = document.createElement('canvas');
  const ppm = 30;
  tile.width = terrainSize[0] * ppm;
  tile.height = terrainSize[1] * ppm;
  const c = tile.getContext('2d')!;
  const random = seededRandom(9116);
  const tau = Math.PI * 2;
  c.scale(ppm, ppm);
  c.translate(terrainSize[0] / 2, terrainSize[1] / 2);
  const oval = (x: number, z: number, r: number, d: number, fill: string | CanvasGradient, angle = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.ellipse(x, z, r, d, angle, 0, tau);
    c.fill();
  };
  const rect = (x: number, z: number, w: number, h: number, fill: string, round = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    if (round && c.roundRect) c.roundRect(x, z, w, h, round);
    else c.rect(x, z, w, h);
    c.fill();
  };
  function spot(x: number, z: number, r: number, color: string, stretch = 1) {
    c.save();
    c.translate(x, z);
    c.scale(r, r * stretch);
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    grad.addColorStop(0, color);
    grad.addColorStop(1, '#18353500');
    oval(0, 0, 1, 1, grad);
    c.restore();
  }

  rect(-32, -24, 64, 48, '#88cd60');
  for (let i = 0; i < 320; i++) {
    const x = random() * 64 - 32,
      z = random() * 48 - 24;
    oval(x, z, 0.7 + random() * 1.8, 0.8 + random(), i % 2 ? '#bde84b36' : '#47a55b26');
  }
  for (let i = 0; i < 8300; i++) {
    const x = random() * 64 - 32,
      z = random() * 48 - 24;
    if (i % 6 === 0) {
      // Tiny clover leaves and tufts. The larger flowers and borders are 3D.
      for (let j = -1; j < 2; j++)
        oval(x + j * 0.068, z + Math.abs(j) * 0.04, 0.034, 0.084, i % 12 ? '#eff78288' : '#448d6060', j * 0.83);
    } else oval(x, z, 0.025 + random() * 0.106, 0.025 + random() * 0.048, i % 2 ? '#caef6277' : '#4c965c40');
  }

  // Baked contact shadows keep the paving readable even with mobile shadows off.
  for (let x = -30; x < 31; x += 1.2) if (Math.abs(x) > 5) spot(x, 23.8, 2.55, '#1b6d487a');
  for (const x of [-29.8, 29.8]) for (let z = -22; z < 23; z += 1.2) if(Math.abs(z-9)>5) spot(x, z, 2.6, '#1b6d487a');
  for (const [x, z, r] of trees) {
    spot(x - 0.48 * r, z - 0.26 * r, r * 2.7, '#206547a3', 0.9);
    spot(x, z, r * 0.8, '#1b43399c');
  }
  for (const [x, z, w] of hedges) spot(x, z, w * 0.8, '#114b36ce', 1.25 / w);
  rect(-19.42, -18.48, 18.79, 13.55, '#457f4144', 0.4);
  rect(4.7, -18.34, 15.63, 13.65, '#457f4144', 0.38);

  function paths(fill: string, padding: number) {
    rect(-24.9 - padding, -26.4 - padding, 49.8 + padding * 2, 3.8 + padding * 2, fill, 1.9);
    rect(-1.35 - padding, -4.5, 2.7 + 2 * padding, 23.5, fill, 1.2);
    rect(-1.1 - padding, -27, 2.35 + 2 * padding, 24, fill, 1.15);
    rect(-1.75-padding, -27,3.55+padding*2,8,fill,1.7);
    rect(-2.41-padding,17,4.82+padding*2,11,fill,2.4);
    for(const x of [-36,26])rect(x,6.52-padding,10,4.96+2*padding,fill);
    rect(-11.4 - padding, -4.88 - padding, 24.8 + 2 * padding, 2.38 + 2 * padding, fill, 1.16);
    for (const x of [-10, 12]) rect(x - 1.32 - padding, -5.1, 2.64 + 2 * padding, 12.1, fill, 0.18);
    oval(0, 0, 3.5 + padding, 3.5 + padding, fill);
    rect(0.1 - padding, -18.62 - padding, 4.93 + 2 * padding, 5.13 + 2 * padding, fill, 0.84);
    oval(0, 18.5, 2.6 + padding, 2.2 + padding, fill);
  }
  paths('#67ab50', 0.23);
  paths('#db985c', 0.145);
  paths('#ffca7c', 0.084);
  paths('#ffdc9b', 0);
  // A small paved pull-in for the yellow bus.
  rect(1.33, -18.35, 3.78, 3.8, '#8499ab', 0.61);
  for (let i = 0; i < 5; i++) rect(1.48 + i * 0.72, -14.92, 0.55, 0.18, '#ffec9d', 0.062);
  spot(3.18, -16.5, 2.01, '#261331b8', 0.72);
  for (let i = 0; i < 180; i++) {
    const x = i < 60 ? 0 : i < 120 ? -10 : 12;
    const z = i < 60 ? -12 + random() * 32 : -4.9 + random() * 10;
    oval(x - 1.2 + random() * 2.4, z, 0.03 + random() * 0.09, 0.03 + random() * 0.05, i % 2 ? '#fff5ceaa' : '#d18a5733');
  }
  for (const x of [-10, 0, 12]) {
    for (let i = 0; i < 12; i++) {
      const z = x === 0 ? -12.3 + 0.74 * i : -4.8 + 0.84 * i;
      if (x === 0 && z > -5.2) break;
      for (const side of [-1, 1]) {
        rect(x + (x === 0 ? 0.06 : 0) + side * 1.04 - 0.08, z, 0.16, 0.66, '#df995555', 0.08);
        rect(x + (x === 0 ? 0.06 : 0) + side * 1.04 - 0.08, z - 0.045, 0.16, 0.61, '#fff2cdab', 0.08);
      }
    }
  }

  // An inset mosaic in the plaza. The paw is also visible from the overview.
  for (const [r, fill] of [
    [2.93, '#e7a260'],
    [2.83, '#fff4d8'],
    [2.39, '#dc9c65'],
    [2.32, '#f8b263'],
    [2.18, '#ffcb71']
  ] as const)
    oval(0, 0, r, r, fill);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    oval(Math.cos(a) * 2.6, Math.sin(a) * 2.6, 0.083, 0.125, ['#efa864', '#db7051', '#4eb3a4'][i % 3], a);
  }
  function paw(x: number, z: number, k: number, rotation: number, fill: string) {
    c.save();
    c.translate(x, z);
    c.scale(k, k);
    c.rotate(rotation);
    oval(0, 0.27, 0.54, 0.51, fill);
    for (const d of [-1, 1]) {
      oval(d * 0.28, 0.51, 0.36, 0.33, fill);
      oval(d * 0.75, -0.16, 0.19, 0.28, fill, 0.57 * d);
      oval(d * 0.3, -0.6, 0.22, 0.34, fill, 0.2 * d);
    }
    c.restore();
  }
  paw(0, 0.12, 1.56, -0.1, '#da8555');
  paw(0, 0.02, 1.56, -0.1, '#fff1c8');
  for (let i = 0; i < 9; i++) paw(i % 2 ? 0.28 : -0.22, -5.5 - i * 0.76, 0.204, i % 2 ? 0.28 : -0.28, '#d392506b');

  // Round-ended main street. The crossings line up with the garden, plaza and shop.
  rect(-31, 5.25, 62, 7.5, '#71a947', 3.75);
  rect(-30.8, 5.45, 61.6, 7.1, '#eab489', 3.55);
  for (const z of [5.55, 11.06]) for (let i = -21; i <= 21; i++) rect(1.31 * i - 0.63, z, 1.26, 1.39, '#ffe0b9', 0.095);
  // A paved bay for the ice cream van, off the through lane.
  rect(-8.46, 10.7, 5.94, 3.05, '#eab489', 0.52);
  rect(-8.28, 10.7, 5.58, 2.85, '#ffe0b9', 0.4);
  rect(-29.7, 6.83, 59.4, 4.34, '#c38f74', 2.17);
  rect(-29.65, 7, 59.3, 4, '#72899e', 2);
  rect(-29.38, 7.26, 58.76, 3.48, '#a5bac4', 1.74);
  rect(-29.3, 7.34, 58.6, 3.32, '#8499ab', 1.66);
  for (let i = 0; i < 800; i++)
    oval(-27 + 54 * random(), 7.4 + 3.2 * random(), 0.035 + random() * 0.066, 0.038, i % 2 ? '#bfd2dc33' : '#37526528');
  for (let x = -26; x <= 26; x += 2) if (x !== -10 && x !== 0 && x !== 12) rect(x - 0.5, 8.94, 1, 0.12, '#ffe8ae', 0.06);
  for (const x of [-10, 0, 12]) for (let j = 0; j < 6; j++) rect(x - 1.1, 7.49 + 0.54 * j, 2.2, 0.31, '#fffae7', 0.055);
  for (const [x, z] of [...lamps, ...mailboxes]) spot(x, z, 0.66, '#38242373', 0.83);
  for (const x of [-20, 20]) paw(x, 6.28, 0.44, 0.03, '#e99872');

  // Feather the grass into the park while the two layers of road overlap.
  c.globalCompositeOperation='destination-in';
  for(const [w,h] of [[32,0],[0,24]]){
    const mask=c.createLinearGradient(-w,-h,w,h);
    mask.addColorStop(0,'transparent');mask.addColorStop(.065,'#fff');mask.addColorStop(.935,'#fff');mask.addColorStop(1,'transparent');
    c.fillStyle=mask;c.fillRect(-32,-24,2*32,2*24);
  }
  c.globalCompositeOperation='source-over';
  const map = new CanvasTexture(tile);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
