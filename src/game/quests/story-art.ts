import * as T from 'three';
import { Model } from '../village/market-models';
import type { Vec3 } from '../layout';

export const ribbons = ['#fa386c', '#ffc626', '#00c6ba'];
const cream = '#fff6d8', jam = '#f93353', gold = '#ffae28', ink = '#382138', mint = '#00baae';
const pi = Math.PI;

function smile(m: Model, x: number, y: number, z: number) {
  for (const d of [-1, 1]) {
    m.oval(ink, [x + d * .26, y, z], [.077, .105, .062]);
    m.oval('#fff', [x + d * .282, y + .031, z + .057], [.026, .026, .02]);
    m.oval('#ff957f', [x + d * .36, y - .12, z], [.084, .047, .034]);
  }
  m.add(ink, new T.TorusGeometry(.105, .025, 5, 12, pi), [x, y - .11, z + .14], [0, 0, pi]);
}

export function bear() {
  const m = new Model(), fur = '#ce7238', caramel = '#ffb061';
  m.oval(fur, [0, .87, 0], [.76, .83, .67]);
  m.oval(caramel, [0, .83, .33], [.59, .63, .42]);
  for (const d of [-1, 1]) {
    m.oval(fur, [d * .55, .35, .43], [.34, .35, .4]);
    m.oval(caramel, [d * .55, .35, .77], [.21, .22, .09]);
    m.oval(fur, [d * .83, 1.22, .15], [.25, .6, .28], [0, 0, -d * 1.12]);
    m.oval(fur, [d * .67, 2.4, -.1], [.38, .39, .25]);
    m.oval('#ffa17a', [d * .67, 2.4, .078], [.24, .26, .12]);
  }
  m.oval(fur, [0, 1.89, 0], [.94, .81, .77], [0, 0, 0], 24);
  m.oval(cream, [0, 1.8, .67], [.39, .28, .18]);
  smile(m, 0, 2.022, .718);
  m.oval(ink, [0, 1.89, .854], [.103, .077, .06]);
  m.add(jam, new T.ConeGeometry(.46, .88, 16), [0, 3, 0], [0, 0, -.12]);
  m.add(cream, new T.CylinderGeometry(.186, .265, .15, 16), [.024, 3.03, 0], [0, 0, -.12]);
  m.oval(gold, [.054, 3.45, 0], [.15, .15, .15]);
  return m.finish();
}

export function letter() {
  const m = new Model();
  m.box(cream, [0, 0, 0], [1.58, 1.08, .15], .07);
  for (const d of [-1, 1]) {
    m.rod(gold, [d * .74, .49, .08], [0, -.09, .08], .041);
    m.oval(jam, [d * .094, -.064, .12], [.15, .23, .06], [0, 0, -d * .7]);
  }
  return m.finish();
}

function fruit(m: Model, [x, y, z]: Vec3, size: number) {
  m.oval(jam, [x, y, z], [.6 * size, .7 * size, .59 * size], [0, 0, 0], 14);
  for (let i = 0; i < 6; i++) {
    const a = i * pi / 3;
    m.oval('#55ad39', [x + size * .21 * Math.sin(a), y + size * .61, z + size * .21 * Math.cos(a)],
      [.15 * size, .07 * size, .32 * size], [.33, a, 0]);
  }
  if (size < .5) return;
  for (let i = 0; i < 24; i++) {
    const a = i * pi / 4 + Math.floor(i / 8) * .38, h = (Math.floor(i / 8) - 1) * .32;
    const r = .577 * Math.sqrt(1 - h * h / .49);
    m.oval('#ffeb8c', [x + r * Math.cos(a), y + h, z + r * Math.sin(a)], [.043, .063, .043]);
  }
}
export function berry() {
  const m = new Model();
  fruit(m, [0, 0, 0], 1);
  return m.finish();
}
export function picnic() {
  const m = new Model();
  m.box(cream, [-.78, .034, -.68], [5.06, .04, 3.38], .02);
  for (let x = 0; x < 12; x++) {
    for (let z = 0; z < 8; z++) {
      if (x % 2 && z % 2) continue;
      m.box((x + z) % 2 ? '#ffb8a7' : jam, [-3.035 + x * .41, .057, -2.115 + z * .41], [.41, .012, .41]);
    }
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 2; i++) {
      const x = -.78 + d * (2.43 + i * .44), y = d * .24 + 3.5 - i * .92;
      const color = i ? gold : d < 0 ? mint : jam;
      m.rod(cream, [-.78 + d * 2.36, .12, -2.1], [x, y, -2.1], .026);
      m.oval(color, [x, y, -2.1], [.43, .56, .43], [0, 0, -.18 * d], 16);
      m.oval(cream, [x - .17, y + .24, -1.78], [.058, .104, .03], [0, 0, -.51]);
      m.add(color, new T.ConeGeometry(.079, .16, 8), [x, y - .56, -2.1], [0, 0, 0]);
    }
  }
  return m.finish();
}
export function cake() {
  const m = new Model();
  for (const [radius, height, y, color] of [
    [1.22, .12, .09, mint], [1.03, .9, .59, '#ffa651'], [1.04, .18, .58, jam],
    [1.05, .13, .73, cream], [1.07, .19, 1.06, cream]
  ] as const) m.add(color, new T.CylinderGeometry(radius, radius, height, 28), [0, y, 0], [0, 0, 0]);
  for (let i = 0; i < 20; i++) {
    const a = i * pi / 10;
    m.oval(cream, [Math.cos(a) * .97, .983, Math.sin(a) * .97], [.17, i % 2 ? .14 : .21, .17]);
  }
  for (let i = 0; i < 3; i++) {
    fruit(m, [(i - 1) * .56, 1.32, i === 1 ? .75 : .46], .35);
    m.rod(ribbons[i], [(i - 1) * .52, 1.12, -.18], [(i - 1) * .52, 1.8, -.18], .095);
  }
  return m.finish();
}
export function spool() {
  const m = new Model();
  m.rod(mint, [0, -.54, 0], [0, .54, 0], .52);
  for (let i = -3; i <= 3; i++) {
    m.add(i % 2 ? cream : gold, new T.TorusGeometry(.53, .077, 6, 18), [0, i * .135, 0], [pi / 2, 0, 0]);
  }
  for (const d of [-1, 1]) m.rod('#a74a30', [0, d * .48, 0], [0, d * .61, 0], .71);
  return m.finish();
}
function tie(m: Model, color: string, x: number, y: number, size: number) {
  for (const d of [-1, 1]) {
    m.oval(color, [x + d * .36 * size, y, 0], [.42 * size, .29 * size, .18 * size], [0, 0, d * .35]);
    m.box(color, [x + d * .21 * size, y - .31 * size, 0], [.23 * size, .67 * size, .08 * size], .03, [0, 0, d * .49]);
  }
  m.oval(cream, [x, y, .06], [.23 * size, .23 * size, .21 * size]);
}
export function bow(color: string) {
  const m = new Model();
  tie(m, color, 0, 0, 1.25);
  return m.finish();
}
export function gate(color: string) {
  const m = new Model();
  for (const d of [-1, 1]) {
    m.rod(color, [0, 0, d * 1.72], [0, 1.6, d * 1.72], .153);
    m.rod(cream, [0, .39, d * 1.72], [0, .83, d * 1.72], .16);
  }
  m.add(color, new T.TorusGeometry(1.72, .153, 7, 22, pi), [0, 1.6, 0], [0, pi / 2, 0]);
  return m.finish();
}

export function kite() {
  const m = new Model();
  // Four fabric panels meet at the crossed spars. The tail has one bow per discovery.
  m.box(cream, [0, 0, 0], [1.65, 1.65, .09], .04, [0, 0, pi / 4]);
  for (const d of [-1, 1]) {
    for (const s of [-1, 1]) {
      m.box(d === s ? jam : gold, [(d - s) * .28, (d + s) * .28, .01], [.79, .79, .12], .03, [0, 0, pi / 4]);
    }
  }
  smile(m, 0, .15, .08);
  let x = 0;
  for (let i = 0; i < 3; i++) {
    const next = i % 2 ? .35 : -.21;
    m.rod(ink, [x, -1.08 - i * .6, 0], [next, -1.68 - i * .6, 0], .026);
    tie(m, ribbons[i], next, -1.68 - i * .6, .51);
    x = next;
  }
  return m.finish();
}
