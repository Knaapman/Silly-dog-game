import { CanvasTexture, SRGBColorSpace } from 'three';
import { seededRandom } from '../clock';
import { milk, gold, sea } from './toys';

// Painted toy city with a continuous road. Every model sits on the same flat surface.
export function makeMat() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const c = canvas.getContext('2d', { alpha: false })!;
  c.scale(32, 32);
  c.translate(32, 32);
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
  c.fillRect(-32, -32, 64, 64);
  c.fillStyle = '#f0bd78';
  rect(-22.5, -22.5, 45, 45, 5.1);
  c.fill();
  for (let i = 0; i < 4000; i++) {
    const r = rand() * 0.16 + 0.043;
    oval(rand() * 44 - 22, rand() * 44 - 22, r, r * 0.65, i % 3 ? '#e4ad65' : '#f9d290');
  }
  for (const [width, col] of [
    [7.52, '#d58e55'],
    [7.12, '#ffc450'],
    [6.39, milk],
    [5.91, '#657889'],
    [5.13, '#72899e']
  ] as const) {
    rect(-16, -15.7, 32, 31.4, 6);
    c.lineWidth = width;
    c.strokeStyle = col;
    c.stroke();
  }
  c.setLineDash([1.422, 1.32]);
  c.lineWidth = 0.161;
  c.strokeStyle = '#ffeca7';
  c.stroke();
  c.setLineDash([]);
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
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
