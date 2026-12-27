import { CatmullRomCurve3, ConeGeometry, TorusGeometry, TubeGeometry, Vector3 } from 'three';
import { Model } from '../village/market-models';
import { star } from '../lands/fair-art';

export const spectrum = ['#ff436c', '#ff912b', '#ffe238', '#4bdf84', '#32baff', '#a16cff'];
const cream = '#fffefa', coal = '#39203f';

function smile(m: Model, x: number, y: number, z: number) {
  for (const sign of [-1, 1]) {
    m.oval(coal, [x + sign * .18, y, z], [.062, .096, .053]);
    m.oval(cream, [x + sign * .18 - .01, y + .048, z + .04], [.021, .021, .021]);
    m.oval('#ff8c9d', [x + sign * .31, y - .11, z - .039], [.09, .052, .044]);
  }
  m.add(coal, new TorusGeometry(.106, .021, 5, 10, Math.PI), [x, y - .09, z + .02], [0, 0, Math.PI]);
}

export function rainbow() {
  const m = new Model();
  spectrum.forEach((c, i) => m.add(c, new TorusGeometry(3.1 - i * .203, .125, 8, 48, Math.PI), [0, .66, 0], [0, 0, 0]));
  for (const sign of [-1, 1]) {
    const x = 2.56 * sign;
    m.oval('#bfebff', [x, .36, 0], [1.01, .34, .55]);
    m.oval(cream, [x, .78, 0], [.65, .68, .58], undefined, 15);
    for (const side of [-1, 1]) m.oval(cream, [x + side * .56, .57, 0], [.52, .48, .46]);
    smile(m, x, .78, .573);
    star(m, x + sign * .78, 1.48, 0, .17);
    star(m, x - sign * 1.05, 2.65, 0, .11);
  }
  return m.finish();
}

// Offset bands follow the edge of each puddle. The lighter rim and white
// glints stay readable against the blue paths and on the beach.
export function pools() {
  const m = new Model();
  for (const sign of [-1, 1]) {
    const x = sign * 1.62, water = sign < 0;
    const top = water ? '#3fcdf9' : '#9d5130', rim = water ? '#aef8ff' : '#d98741';
    for (const [dx, dz, r] of [[0, 0, 1.4], [-.72, -.54, .7], [.89, .46, .67], [-.93, .61, .52], [.98, -.75, .35]]) {
      m.oval(rim, [x + dx, .085, dz], [r, .05, r * .87], undefined, 20);
      m.oval(top, [x + dx, .116, dz], [r * .91, .05, r * .78], undefined, 20);
    }
    for (const [dx, dz, r] of [[-.73, -.53, .25], [-.31, -.55, .096], [.77, .39, .17], [.97, -.79, .085]]) {
      m.oval(water ? cream : '#eea56b', [x + dx, .167, dz], [r, .02, r * .32]);
    }
  }
  return m.finish();
}

export function powder() {
  const m = new Model();
  m.oval('#b5e9ff', [0, .08, 0], [2.28, .056, 1.92], undefined, 28);
  m.oval('#d4f4ff', [0, .105, 0], [2.2, .055, 1.84], undefined, 28);
  for (let i = 0; i < 13; i++) {
    const a = i * Math.PI * 2 / 13;
    m.oval(cream, [2 * Math.cos(a), .1, 1.64 * Math.sin(a)], [.41, .12 + i % 4 * .04, .36]);
  }
  return m.finish();
}

// Two rising ribbons with tapered ends leave the middle open for the jump.
export function breeze() {
  const m = new Model();
  m.add('#1eb4c9', new TorusGeometry(1.86, .088, 6, 40), [0, .11, 0], [-Math.PI / 2, 0, 0]);
  m.add('#9effff', new TorusGeometry(1.71, .041, 6, 40), [0, .12, 0], [-Math.PI / 2, 0, 0]);
  for (const sign of [-1, 1]) {
    const points = Array.from({ length: 28 }, (_, i) => {
      const progress = i / 27, a = progress * Math.PI * 1.72;
      const r = sign * (1.24 + progress * .66);
      return new Vector3(Math.cos(a) * r, .24 + progress * 2.62, Math.sin(a) * r);
    });
    const curve = new CatmullRomCurve3(points);
    const trail = new TubeGeometry(curve, 28, .064, 5, false);
    const position = trail.attributes.position;
    for (let i = 0; i <= 28; i++) {
      const c = curve.getPointAt(i / 28);
      for (let j = 0; j <= 5; j++) {
        const k = i * 6 + j;
        const v = new Vector3().fromBufferAttribute(position, k);
        v.lerp(c, 1 - Math.sin(Math.PI * i / 28));
        position.setXYZ(k, v.x, v.y, v.z);
      }
    }
    m.add(sign > 0 ? '#99fcff' : cream, trail, [0, 0, 0], [0, 0, 0]);
  }
  return m.finish();
}

export function snowFriend() {
  const m = new Model();
  m.oval(cream, [0, .64, 0], [.73, .68, .68], undefined, 16);
  m.oval(cream, [0, 1.68, 0], [.61, .6, .59], undefined, 16);
  smile(m, 0, 1.73, .58);
  m.add('#ff8320', new ConeGeometry(.085, .42, 8), [.07, 1.68, .77], [Math.PI / 2, 0, -.34]);
  for (const sign of [-1, 1]) {
    m.rod('#96552f', [sign * .5, .84, 0], [sign * 1, 1.4, 0], .046);
    m.oval('#ff425e', [sign, 1.4, 0], [.175, .222, .15]);
    m.oval('#ff425e', [sign * .87, 1.4, 0], [.115, .105, .086]);
    m.oval(coal, [0, .68 + sign * .15, .66], [.075, .075, .048]);
  }
  m.oval('#ff425e', [0, 1.18, 0], [.61, .165, .62]);
  m.box('#ff425e', [.32, .91, .635], [.21, .68, .11], .046, [0, 0, .26]);
  m.oval('#118faf', [0, 2.13, 0], [.53, .38, .52]);
  m.oval('#27ddcf', [0, 2.08, 0], [.59, .11, .59]);
  m.oval('#ffd032', [0, 2.56, 0], [.18, .18, .18]);
  return m.finish();
}

export function arrow() {
  const m = new Model();
  for (const sign of [-1, 1]) {
    m.box('#bc4c08', [sign * .22, -.04, 0], [.735, .34, .15], .06, [0, 0, -sign * .76]);
    m.box('#ffdc14', [sign * .22, .02, .072], [.68, .234, .15], .06, [0, 0, -sign * .76]);
  }
  return m.finish();
}

export function paw() {
  const m = new Model();
  m.oval(cream, [0, 0, -.072], [.16, .012, .123]);
  for (const i of [-1, 0, 1]) m.oval(cream, [i * .135, 0, .15 - Math.abs(i) * .044], [.057, .013, .071]);
  return m.finish();
}
