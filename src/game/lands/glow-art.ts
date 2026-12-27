import * as T from 'three';
import { Model } from '../village/market-models';
import { rainbow } from '../village/dream-sculpt';

const ink = '#382552', navy = '#193b56', milk = '#fffaff', gold = '#ffcb44';
const sides = [-1, 1];

export function flowerLamp() {
  const m = new Model();
  m.rod('#217b59', [0, 0, 0], [0, 1.5, 0], 0.14);
  for (const d of sides) m.oval('#5cc445', [d * 0.46, 0.47, 0], [0.64, 0.23, 0.38], [0, 0, d * 0.5]);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    m.oval(i % 2 ? '#ff5482' : '#ff865d', [Math.sin(a) * 0.7, 1.62 + Math.cos(a) * 0.7, 0], [0.27, 0.53, 0.23], [0, 0, -a]);
  }
  m.oval(gold, [0, 1.62, 0.08], [0.68, 0.68, 0.38], [0, 0, 0], 18);
  for (const d of sides) {
    m.oval(ink, [d * 0.24, 1.71, 0.44], [0.069, 0.093, 0.039]);
    m.oval('#ff875e', [d * 0.37, 1.56, 0.391], [0.109, 0.075, 0.031]);
  }
  m.add(ink, new T.TorusGeometry(0.14, 0.032, 6, 12, Math.PI), [0, 1.56, 0.46], [0, 0, Math.PI]);
  return m.finish();
}

export function lantern() {
  const m = new Model();
  for (const y of [0.18, 1.59]) {
    m.rod(navy, [0, y - 0.13, 0], [0, y + 0.13, 0], 0.68);
    m.rod(gold, [0, y - 0.04, 0], [0, y + 0.04, 0], 0.695);
  }
  for (const d of sides) m.rod(navy, [d * 0.58, 0.18, 0], [d * 0.58, 1.6, 0], 0.072);
  m.oval(milk, [-0.24, 1.08, 0.463], [0.061, 0.19, 0.04], [0, -0.5, 0.14]);
  m.oval(milk, [-0.28, 0.79, 0.46], [0.052, 0.056, 0.043]);
  m.add(gold, new T.TorusGeometry(0.38, 0.072, 7, 18), [0, 2.12, 0], [0, 0, 0]);
  m.add('#277799', new T.ConeGeometry(0.78, 0.6, 12), [0, 1.96, 0], [0, 0, 0]);
  m.oval(gold, [0, 2.19, 0], [0.17, 0.14, 0.17]);
  return m.finish();
}

export function lampGlow() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;
  const fade = ctx.createRadialGradient(48, 48, 2, 48, 48, 48);
  fade.addColorStop(0, '#fff');
  fade.addColorStop(0.35, '#ffffff86');
  fade.addColorStop(1, '#ffffff00');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, c.width, c.height);
  return new T.CanvasTexture(c);
}

export function firefly() {
  const m = new Model();
  m.oval('#fff838', [0, -0.07, -0.07], [0.17, 0.22, 0.18]);
  m.oval(ink, [0, 0.13, 0.04], [0.156, 0.14, 0.14]);
  for (const d of sides) {
    m.oval('#b8faff', [d * 0.21, 0.13, 0], [0.086, 0.225, 0.057], [0, 0, -d * 0.79]);
    m.oval(milk, [d * 0.057, 0.16, 0.17], [0.032, 0.04, 0.016]);
  }
  return m.finish();
}

export function sleepyPuff() {
  const m = new Model();
  for (const d of sides) {
    m.oval('#e1eaff', [d * 1.78, -0.27, 0], [1.32, 0.98, 1.04], [0, 0, 0], 18);
    m.oval(milk, [d * 1.25, 0.28, 0.1], [1.13, 1.12, 1.12], [0, 0, 0], 16);
    m.oval('#ff9bb6', [d * 1.21, -0.24, 1.16], [0.34, 0.19, 0.12]);
  }
  m.oval(milk, [0, 0.12, 0], [1.73, 1.59, 1.34], [0, 0, 0], 24);
  m.oval('#ff527b', [0, -0.18, 1.34], [0.44, 0.34, 0.34]);
  m.oval('#ffbed4', [-0.12, -0.04, 1.64], [0.13, 0.071, 0.035]);
  m.add(ink, new T.TorusGeometry(0.26, 0.047, 6, 15, Math.PI), [0, -0.44, 1.22], [0.39, 0, Math.PI]);
  // A tilted knitted sleeping cap with a yellow bobble.
  m.add('#5948b6', new T.ConeGeometry(0.99, 1.71, 16), [0.91, 1.92, 0], [0, 0, -0.52]);
  m.oval('#9684ff', [0.59, 1.37, 0], [1.15, 0.26, 1.1], [0, 0, -0.52]);
  m.oval(gold, [1.35, 2.61, 0], [0.36, 0.36, 0.36]);
  return m.finish();
}

export function puffEyes(awake: boolean) {
  const m = new Model();
  for (const d of sides) {
    if (awake) {
      m.oval(ink, [d * 0.74, 0.18, 1.21], [0.18, 0.26, 0.12]);
      m.oval(milk, [d * 0.74 - 0.047, 0.28, 1.32], [0.061, 0.072, 0.027]);
    } else {
      m.add(ink, new T.TorusGeometry(0.23, 0.055, 6, 12, Math.PI), [d * 0.74, 0.24, 1.28], [0, d * 0.28, Math.PI]);
    }
  }
  return m.finish();
}

export function pillow(color: string) {
  const m = new Model();
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    m.oval(milk, [1.35 * Math.sin(a), 0.13, 1.35 * Math.cos(a)], [0.59, 0.245, 0.59]);
  }
  m.oval(color, [0, 0.135, 0], [1.48, 0.26, 1.48], [0, 0, 0], 20);
  for (const d of sides) m.rod(milk, [d * 0.6, 0.4, 0.36], [0, 0.4, -0.36], 0.15);
  return m.finish();
}

export function rainbowArch() {
  const m = new Model();
  rainbow.forEach((c, i) => m.add(c, new T.TorusGeometry(6.7 - 0.33 * i, 0.184, 8, 48, Math.PI), [0, 0, 0], [0, 0, 0]));
  return m.finish();
}
