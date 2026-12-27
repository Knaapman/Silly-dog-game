import * as T from 'three';
import { Parts, amber, cherry, gold, ink, milk, sea, shades, sky } from '../yard/toys';
import { makeToy } from './toyArt';

export type Trick = 'circus' | 'fish' | 'globe' | 'rabbits' | 'wings' | 'doctor';
const white = '#fffaff', pink = '#ff79a3';

function bunny(scarf: string) {
  const m = new Parts();
  m.oval(milk, [0, 0.39, 0], [0.38, 0.41, 0.38]);
  m.oval(white, [0, 0.8, 0.04], [0.48, 0.42, 0.41]);
  m.smile(0.82, 0.416, 0.64);
  m.oval(pink, [0, 0.757, 0.466], [0.066, 0.049, 0.04]);
  m.oval(white, [0, 0.42, -0.37], [0.17, 0.17, 0.17]);
  m.disc(scarf, [0, 0.52, 0], 0.413, 0.147);
  for (const s of [-1, 1]) {
    m.oval(white, [s * 0.226, 1.4, 0], [0.157, 0.445, 0.111]);
    m.oval(pink, [s * 0.226, 1.43, 0.086], [0.086, 0.305, 0.057]);
    m.oval(white, [s * 0.218, 0.13, 0.204], [0.18, 0.133, 0.24]);
  }
  return m;
}

function clownfish(color: string) {
  const m = new Parts();
  m.oval(color, [0, 0, 0], [0.51, 0.344, 0.232]);
  m.oval(milk, [-0.12, 0, 0], [0.132, 0.35, 0.238]);
  m.oval(color, [0.02, 0.33, 0], [0.17, 0.115, 0.055]);
  for (const s of [-1, 1]) {
    m.oval(color, [-0.512, 0.128 * s, 0], [0.164, 0.174, 0.073]);
    m.oval(white, [0.26, 0.05, 0.185 * s], [0.117, 0.137, 0.072]);
    m.oval(ink, [0.28, 0.063, 0.232 * s], [0.07, 0.086, 0.048]);
    m.oval(pink, [0.47, -0.079 + s * 0.044, 0], [0.082, 0.043, 0.089]);
  }
  return m;
}

function globe() {
  const m = new Parts();
  m.disc(cherry, [0, -0.983, 0], 1.38, 0.207);
  m.disc(gold, [0, -1.074, 0], 1.416, 0.084);
  m.disc(white, [0, -0.86, 0], 1.367, 0.092);
  for (let j = 0; j < 20; j++) {
    const a = j * Math.PI / 10;
    m.oval(j % 2 ? milk : gold, [1.38 * Math.sin(a), -0.964, 1.38 * Math.cos(a)], [0.053, 0.053, 0.053], 6);
  }
  // Reflections on the clear plastic.
  m.oval(white, [-1.03, 1.03, 0.677], [0.179, 0.144, 0.179]);
  m.oval(white, [-1.242, 0.714, 0.768], [0.089, 0.086, 0.084]);
  return m;
}

/** One lazy template per trick. Siblings share the geometry, never the pose. */
export function makeTrick(name: Trick, material: T.Material) {
  const g = new T.Group();
  g.name = name;
  const add = (m: Parts) => g.add(new T.Mesh(m.merge(), material));
  switch (name) {
    case 'rabbits':
      for (const c of [cherry, sky, gold]) add(bunny(c));
      break;
    case 'fish': {
      for (const c of [amber, sea]) add(clownfish(c));
      for (let n = 0; n < 2; n++) {
        const m = new Parts();
        for (let j = 0; j < 15; j++) {
          const a = 2.4 * j, r = 0.26 + j * 0.031;
          m.oval(j % 3 ? '#58eaff' : white, [r * Math.sin(a), j * 0.081, r * Math.cos(a)], [0.064, 0.125, 0.064], 7);
        }
        add(m);
      }
      break;
    }
    case 'circus':
      for (const c of [cherry, sky, gold]) {
        const m = new Parts();
        m.oval(c, [0, 0, 0], [0.373, 0.373, 0.373]);
        m.disc(milk, [0, 0, 0], 0.375, 0.138);
        for (const s of [-1, 1]) m.oval(milk, [0, s * 0.353, 0], [0.104, 0.035, 0.104]);
        add(m);
      }
      break;
    case 'globe':
      add(globe());
      g.add(new T.Mesh(new T.SphereGeometry(1.61, 24, 16),
        new T.MeshBasicMaterial({ color: '#78eeff', transparent: true, opacity: 0.21, depthWrite: false })));
      for (let n = 0; n < 2; n++) {
        const m = new Parts();
        for (let j = 0; j < 25; j++) {
          const a = j * 2.4, y = 0.078 * j - 0.664, r = Math.sqrt(2.085 - y * y);
          const x = r * Math.cos(a), z = r * Math.sin(a);
          m.oval(j % 4 ? white : '#9df2ff', [x, y, z], [0.066, 0.075, 0.066], 6);
        }
        add(m);
      }
      break;
    case 'wings': {
      for (const s of [-1, 1]) {
        const m = new Parts();
        shades.forEach((c, i) => {
          const l = 2.46 - 0.259 * i;
          m.box(c, [s * l / 2, 0, 0.72 - i * 0.331], [l, 0.246, 0.41], 0.12);
          m.oval(c, [s * l, 0, 0.72 - i * 0.331], [0.204, 0.124, 0.205]);
        });
        m.oval(milk, [s * 0.374, 0.094, 0.072], [0.514, 0.16, 0.899]);
        add(m);
      }
      const m = new Parts();
      m.oval(gold, [0, 0, 0], [0.237, 0.237, 0.24]);
      for (const s of [-1, 1]) {
        m.oval(cherry, [0.545 * s, 0, 0], [0.538, 0.179, 0.068]);
        m.box(white, [0.811 * s, 0, 0], [0.112, 0.302, 0.142], 0.05);
      }
      add(m);
      break;
    }
    case 'doctor': {
      g.add(new T.Mesh(makeToy('bear'), material));
      const m = new Parts();
      m.disc(white, [0, 0.649, 0], 0.336, 0.247);
      m.box(cherry, [0, 0.646, 0.335], [0.191, 0.063, 0.036]);
      m.box(cherry, [0, 0.646, 0.335], [0.063, 0.191, 0.036]);
      for (const s of [-1, 1]) {
        m.rod(ink, [s * 0.19, 0.008, 0.288], [0, -0.233, 0.294], 0.019);
      }
      m.oval(sky, [0, -0.229, 0.316], [0.102, 0.105, 0.057]);
      m.oval(white, [0, -0.229, 0.358], [0.072, 0.075, 0.031]);
      add(m);
      for (const s of [-1, 1]) {
        const paw = new Parts();
        paw.oval(amber, [s * 0.169, 0, 0], [0.253, 0.125, 0.141]);
        paw.oval('#ffbd75', [s * 0.292, 0, 0.107], [0.086, 0.086, 0.052]);
        add(paw);
      }
    }
  }
  return g;
}
