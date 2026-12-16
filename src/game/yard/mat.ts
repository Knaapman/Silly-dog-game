import { bench, columnX, columns, hammer, sampleX } from './workshop';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { seededRandom } from '../clock';
import { milk, gold, sea } from './toys';
import { sites, pits } from './buildings';

// Painted toy city with a continuous road. Every model sits on the same flat surface.
export function makeMat() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d')!;
  c.scale(2048 / 90, 2048 / 90);
  c.translate(45, 45);
  const rand = seededRandom(216);
  const rect = (x: number, z: number, w: number, h: number, r: number) => {
    c.beginPath();
    c.roundRect(x, z, w, h, r);
  };
  const oval = (x: number, z: number, r: number, h: number, color: string) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, z, r, h, 0, 0, 2 * Math.PI);
    c.fill();
  };
  c.fillStyle = '#92ce67';
  c.fillRect(-45, -45, 90, 90);
  for (let i = 0; i < 2400; i++) {
    const x = rand() * 90 - 45,
      z = rand() * 90 - 45;
    oval(x, z, 0.11, 0.08, i % 4 ? '#72c16b' : '#d8e977');
  }
  for (const z of pits) {
    oval(-31, z + 3, 12, 10.5, '#efa452');
    for (let i = 0; i < 5; i++)
      oval(-31, z + 3, 11.6 - i * 1.6, 10.1 - i * 1.4, ['#fdde80', '#f4bd63', '#eb9d52', '#db884c', '#c87241'][i]);
    for (let i = 0; i < 350; i++) {
      const a = rand() * Math.PI * 2,
        d = Math.sqrt(rand()) * 10;
      oval(-31 + d * Math.sin(a), z + 3 + d * 0.88 * Math.cos(a), 0.12, 0.068, i % 2 ? '#e79252' : '#f9d477');
    }
    // Tyre tracks to the shovel, with a round boarding spot.
    for (let k = 0; k < 8; k++)
      for (const d of [-1, 1]) {
        c.fillStyle = '#986747';
        c.fillRect(-29 + 0.55 * k, z + 0.65 * d, 0.28, 0.45);
      }
    oval(-31, z, 2.52, 2.52, milk);
    oval(-31, z, 2.32, 2.32, gold);
  }
  for (const { x, z, color } of sites) {
    c.fillStyle = '#f9dfa5';
    rect(x - 5, z - 3.7, 10, 10, 1.3);
    c.fill();
    c.strokeStyle = color;
    c.lineWidth = 0.2;
    c.setLineDash([0.68, 0.35]);
    c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#feeec7';
    rect(x - 9, z + 3.1, 9, 2.4, 0.4);
    c.fill();
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = color;
      c.lineWidth = 0.3;
      c.beginPath();
      c.moveTo(x - 7 + i, z + 3.7);
      c.lineTo(x - 6.44 + i, z + 4.3);
      c.lineTo(x - 7 + i, z + 4.9);
      c.stroke();
    }
  }
  c.fillStyle = '#f0bd78';
  rect(-22.5, -22.5, 45, 45, 5.1);
  c.fill();
  for (let i = 0; i < 4000; i++) {
    const r = rand() * 0.16 + 0.043;
    oval(rand() * 44 - 22, rand() * 44 - 22, r, r * 0.65, i % 3 ? '#e4ad65' : '#f9d290');
  }
  // Crossings open into the two pedestrian approaches.
  for(const [w,paint] of [[5.47,'#c7995d'],[5.1,'#ffde99']] as const){
    c.fillStyle=paint;c.fillRect(-w/2,-45,w,16);c.fillRect(26,-w/2,19,w);
  }
  // The park's southern gate path runs under the yard mat. Continue the
  // same curve on top, up to the ring road and the west end of the ramp.
  for (const [width, paint] of [
    [4.32, '#bc8546'],
    [3.86, '#ffde99']
  ] as const) {
    c.beginPath();
    c.moveTo(-14, 37);
    c.bezierCurveTo(-13, 31, -12, 30, -12, 29);
    c.strokeStyle = paint;
    c.lineWidth = width;
    c.stroke();
    c.beginPath();
    c.moveTo(-33, -6);
    c.quadraticCurveTo(-29, -8, -24, -8);
    c.stroke();
  }
  c.fillStyle = milk;
  rect(-42.95, -11.68, 15.9, 11.71, 1);
  c.fill();
  c.fillStyle = '#18aea3';
  rect(-42.73, -11.46, 15.46, 11.27, 0.8);
  c.fill();
  c.fillStyle = '#138083';
  rect(-42.51, -11.28, 15.02, 2.65, 0.3);
  c.fill();
  for (let i = 0; i < columns; i++) {
    const x = columnX(i);
    c.fillStyle = '#fef4bd';
    rect(x - 0.96, bench.pads - 1.28, 1.92, 2.56, 0.28);
    c.fill();
    c.strokeStyle = '#2aa6a1';
    c.lineWidth = 0.25;
    c.beginPath();
    c.moveTo(x - 0.57, bench.pads + 0.21);
    c.lineTo(x, bench.pads - 0.48);
    c.lineTo(x + 0.57, bench.pads + 0.21);
    c.stroke();
    c.fillStyle = '#8cede6';
    c.fillRect(x - 0.1, bench.z + 1.15, 0.2, 1.48);
    oval(x, bench.z, 0.51, 0.51, '#11717e');
    oval(x, bench.z - 0.07, 0.42, 0.42, '#50c0ac');
  }
  for (let i = 0; i <= hammer; i++) {
    oval(sampleX(i), bench.paints, 1.1, 1.1, milk);
    oval(sampleX(i), bench.paints, 0.94, 0.94, i === hammer ? '#fb7467' : '#265075');
  }
  const roads = () => {
    rect(-24, -29, 50, 58, 6);
    for (const z of [-8, 8]) {
      c.moveTo(-24, z);
      c.lineTo(-16, z);
      c.moveTo(16, z);
      c.lineTo(26, z);
    }
    for (const x of [-10, 10]) {
      c.moveTo(x, -15.7);
      c.lineTo(x, -29);
      c.moveTo(x, 15.7);
      c.lineTo(x, 29);
    }
    c.roundRect(-16, -15.7, 32, 31.4, 6);
  };
  for (const [width, col] of [
    [7.52, '#d58e55'],
    [7.12, '#ffc450'],
    [6.39, milk],
    [5.91, '#657889'],
    [5.13, '#72899e']
  ] as const) {
    roads();
    c.lineWidth = width;
    c.strokeStyle = col;
    c.stroke();
  }
  c.setLineDash([1.422, 1.32]);
  c.lineWidth = 0.161;
  c.strokeStyle = '#ffeca7';
  c.stroke();
  c.setLineDash([]);
  for (let i = -2; i <= 2; i++) {
    c.fillStyle = milk;
    for (const x of [-24, 26]) c.fillRect(x - 2.36, i * 0.81 - 0.21, 4.72, 0.42);
    for (const z of [-29, 29]) c.fillRect(i * 0.81 - 0.21, z - 2.36, 0.42, 4.72);
    c.fillRect(-12 + i * 0.81 - 0.21, 29 - 2.36, 0.42, 4.72);
  }
  c.strokeStyle = '#cf955b';
  c.lineWidth = 0.149;
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    c.moveTo(5.41 - j * 0.81, -13);
    c.bezierCurveTo(8 - j * 0.81, -9, 6 - j * 0.81, 1, 6 - j * 0.81, 4);
    c.stroke();
  }
  rect(-13.08, -9.285, 14.389, 9.331, 1.416);
  c.fillStyle = '#ffd598';
  c.fill();
  c.strokeStyle = milk;
  c.lineWidth = 0.168;
  c.stroke();
  c.setLineDash([0.627, 0.489]);
  c.strokeStyle = '#e99a5c';
  c.lineWidth = 0.117;
  rect(-12.672, -8.891, 13.619, 8.48, 1.126);
  c.stroke();
  c.setLineDash([]);
  for (let k = 0; k < 6; k++) {
    c.lineWidth = 0.14;
    c.strokeStyle = '#bd8155';
    c.beginPath();
    c.arc(-6, -7, Math.hypot(3, 5), 0.55 + k * 0.357, 0.55 + k * 0.357 + 0.223);
    c.stroke();
  }
  for (const x of [-9, -3, 3, 9]) {
    rect(x - 2.7, 6, 5.4, 4.46, 0.65);
    c.fillStyle = '#ffc986';
    c.fill();
    c.strokeStyle = '#f5e1b5';
    c.lineWidth = 0.114;
    c.stroke();
    c.fillStyle = '#ffe2a5';
    c.fillRect(x - 2.56, 6.617, 5.14, 0.244);
  }
  // A hard-hat emblem at the entrance.
  oval(0, 3, 2.181, 2.181, milk);
  oval(0, 3, 2, 2, sea);
  oval(0, 3, 1.88, 1.88, '#148b8a');
  oval(0, 2.922, 1.07, 1.06, gold);
  c.fillStyle = '#148b8a';
  c.fillRect(-1.333, 3.468, 2.666, 0.81);
  rect(-1.29, 3.285, 2.58, 0.372, 0.16);
  c.fillStyle = '#ffda47';
  c.fill();
  rect(-0.184, 1.77, 0.368, 1.17, 0.155);
  c.fillStyle = '#ff9631';
  c.fill();
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 3, 1.25);
    c.rotate(s * 0.69);
    c.strokeStyle = milk;
    c.lineWidth = 0.223;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-0.5, 0.22);
    c.lineTo(0, -0.214);
    c.lineTo(0.5, 0.22);
    c.stroke();
    c.restore();
  }
  // Feather the grass into the park while the two layers of road overlap.
  c.globalCompositeOperation='destination-in';
  for(const [w,h] of [[45,0],[0,45]]){
    const mask=c.createLinearGradient(-w,-h,w,h);
    mask.addColorStop(0,'transparent');mask.addColorStop(.065,'#fff');mask.addColorStop(.935,'#fff');mask.addColorStop(1,'transparent');
    c.fillStyle=mask;c.fillRect(-45,-45,2*45,2*45);
  }
  c.globalCompositeOperation='source-over';
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
