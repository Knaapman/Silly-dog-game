import { CanvasTexture, ExtrudeGeometry, Shape, SRGBColorSpace, TorusGeometry } from 'three';
import type { Vec3 } from '../layout';
import { Parts, amber, cherry, gold, ink, milk, sea, sky } from '../yard/toys';
import { gate, yard } from './daycare-layout';

const mint = '#85e9bc', peach = '#ffc67c', rose = '#fb7399', cream = '#fff6db';
const up: Vec3 = [Math.PI / 2, 0, 0];
const sides = [-1, 1];

function paw(m: Parts, y: number, z: number, upright: boolean) {
  const spot = (x: number, offset: number, w: number, h: number) => {
    if (upright) m.oval(ink, [x, y + offset, z], [w, h, 0.045], 10);
    else m.oval(cream, [2 * x, y, z - offset * 2], [w * 2, 0.023, h * 2], 10);
  };
  spot(0, -0.104, 0.226, 0.163);
  for (const s of sides) {
    spot(s * .111, .162, .083, .115);
    spot(s * .277, .054, .073, .097);
  }
}

// Separate from the fence so only the tall kennel fades when a child
// walks behind it. The doorway is open, with a plump cushion inside.
export function kennel() {
  const m = new Parts();
  m.box('#d46938', [0, .92, -.91], [2.78, 1.8, .18]);
  m.box('#e88748', [0, .16, 0], [2.65, .21, 1.97], .087);
  m.oval(rose, [0, .32, .16], [.96, .234, .79]);
  const face = new Shape();
  face.moveTo(-1.38, .14);
  face.lineTo(-1.38, 1.856);
  face.lineTo(0, 2.71);
  face.lineTo(1.38, 1.856);
  face.lineTo(1.38, .14);
  face.lineTo(.737, .14);
  face.lineTo(.737, 1);
  face.absarc(0, 1, .737, 0, Math.PI, false);
  face.lineTo(-.737, .14);
  face.closePath();
  m.add(new ExtrudeGeometry(face, { depth: .14, bevelEnabled: false, curveSegments: 8 }), '#ffb248', [0, 0, .84]);
  m.add(new TorusGeometry(.754, .094, 6, 20, Math.PI), cream, [0, 1, .986]);
  for (const s of sides) {
    m.rod(cream, [.754 * s, .135, .986], [.754 * s, 1, .986], .094);
    m.box(peach, [s * 1.3, .95, -.02], [.22, 1.77, 1.93], .058);
    m.box(amber, [s * 1.07, .228, .997], [.446, .184, .12], .038);
    m.box(cream, [s * 1.355, .98, 1], [.135, 1.675, .126], .03);
    // Broad projecting eaves with a scalloped edge.
    const angle: Vec3 = [0, 0, -.54 * s];
    m.box('#c63752', [s * .779, 2.228, 0], [1.979, .284, 2.46], .108, angle);
    m.box(cream, [s * .779, 2.23, 1.208], [1.978, .163, .145], .063, angle);
    for (let i = 0; i < 6; i++) {
      m.box(i % 2 ? cherry : '#ff6955', [s * .79, 2.35, -1.02 + i * .404], [2.028, .228, .436], .108, angle);
    }
  }
  m.disc(cherry, [0, 2.846, 0], .164, 2.54, up);
  m.disc(cream, [0, 2.269, 1.31], .502, .166, up);
  m.disc(gold, [0, 2.269, 1.404], .421, .074, up);
  paw(m, 2.269, 1.466, true);
  return m.merge();
}

function bowl(m: Parts, x: number, water: boolean) {
  const z = -2.52, c = water ? '#328beb' : cherry;
  m.disc(cream, [x, .129, z], .597, .095);
  m.disc(c, [x, .265, z], .547, .276);
  m.add(new TorusGeometry(.48, .091, 6, 20), c, [x, .398, z], up);
  m.disc(water ? '#61efff' : '#783627', [x, .38, z], .437, .05);
  if (water) {
    m.add(new TorusGeometry(.22, .023, 5, 12, Math.PI), '#e4ffff', [x, .416, z], up);
    m.oval('#fffefa', [x + .16, .426, z - .18], [.105, .02, .041], 7);
  } else {
    for (let i = 0; i < 12; i++) {
      const r = i < 8 ? .277 : .118;
      m.oval(i % 2 ? '#f39945' : '#b9552e',
        [x + Math.sin(i * 2.4) * r, i < 8 ? .426 : .516, z + Math.cos(i * 2.4) * r], [.119, .101, .116], 7);
    }
  }
}

function flower(m: Parts, x: number, z: number, c: string) {
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5;
    m.oval(c, [x + .131 * Math.sin(a), .196, z + .131 * Math.cos(a)], [.111, .054, .111], 6);
  }
  m.oval(gold, [x, .222, z], [.092, .072, .092], 7);
}

export function playYard() {
  const m = new Parts();
  m.box('#369f72', [0, .014, -.12], [5.78, .074, 9.54], .032);
  m.box('#9bde6a', [0, .06, -.12], [5.57, .048, 9.33]);
  m.box('#5489a0', [0, .388, -4.69], [5.63, .18, .118]);
  for (let i = -4; i <= 4; i++) m.box(cream, [i * .565, .413, -4.69], [.396, .743, .155], .07);
  for (const s of sides) {
    const x = 2.788 * s;
    m.box(sea, [x, .37, -.11], [.113, .18, 9.1]);
    for (let i = 0; i < 15; i++) {
      const z = -4.087 + i * .561;
      m.box(i % 3 ? cream : mint, [x, .421, z], [.166, .68, .365], .071);
    }
    for (const z of [-4.688, -.16, 4.397]) {
      m.box(sea, [x, .55, z], [.283, .954, .285], .057);
      m.oval(gold, [x, 1.044, z], [.191, .156, .19], 8);
    }
    // Leave a wide, unobstructed opening around the paw rug.
    m.box(sea, [s * 2.08, .356, 4.394], [1.38, .162, .116]);
    for (const dx of [1.77, 2.278]) m.box(cream, [dx * s, .406, 4.44], [.321, .659, .154], .065);
    m.box(sea, [s * 1.359, .48, 4.394], [.26, .855, .265], .048);
    m.oval(mint, [s * 1.359, .958, 4.394], [.18, .162, .18], 8);
    bowl(m, 2.076 * s, s > 0);
    flower(m, s * 2.211, -3.88, rose);
    flower(m, s * 2.346, .51, cream);
    flower(m, s * 2.413, 2.76, rose);
  }
  // A beach ball, a thrown ring and a chew bone.
  m.oval(sky, [2.044, .476, 3.667], [.414, .414, .414]);
  m.disc(milk, [2.044, .476, 3.667], .418, .173, [.32, 0, .44]);
  m.add(new TorusGeometry(.279, .071, 6, 14), '#a669eb', [2.077, .17, 1.64], up);
  m.rod(milk, [-2.4, .216, 3.7], [-1.745, .216, 3.301], .113);
  for (const s of sides) {
    m.oval(milk, [-2.4 + s * .06, .216, 3.7 + s * .106], [.137, .13, .144], 8);
    m.oval(milk, [-1.745 + s * .06, .216, 3.301 + s * .106], [.137, .13, .144], 8);
  }
  const entrance = gate.z - yard.z;
  m.disc(cream, [0, .09, entrance], 1.157, .083);
  m.disc('#03b6ac', [0, .142, entrance], 1.018, .046);
  paw(m, .178, entrance, false);
  return m.merge();
}

// Keep the paw and house in fixed positions and reverse the arrow. The
// picture remains legible in a small viewport, even with no sound or text.
export function gatePicture(pickup: boolean) {
  const c = document.createElement('canvas');
  c.width = 288;
  c.height = 112;
  const g = c.getContext('2d')!;
  g.lineJoin = g.lineCap = 'round';
  g.beginPath();
  g.roundRect(6, 6, 276, 100, 50);
  g.lineWidth = 9;
  g.strokeStyle = ink;
  g.fillStyle = cream;
  g.fill();
  g.stroke();
  g.fillStyle = ink;
  for (const [x, y, w, h] of [[58, 68, 23, 16], [47, 42, 8, 12], [69, 42, 8, 12], [30, 55, 7, 10], [86, 55, 7, 10]]) {
    g.beginPath();
    g.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    g.fill();
  }
  g.beginPath();
  g.moveTo(201, 49);
  g.lineTo(231, 27);
  g.lineTo(261, 49);
  g.lineTo(261, 83);
  g.lineTo(201, 83);
  g.closePath();
  g.fillStyle = gold;
  g.fill();
  g.lineWidth = 4;
  g.stroke();
  g.fillStyle = ink;
  g.beginPath();
  g.roundRect(219, 52, 24, 31, [12, 12, 0, 0]);
  g.fill();
  g.beginPath();
  g.moveTo(196, 50);
  g.lineTo(231, 24);
  g.lineTo(266, 50);
  g.lineWidth = 12;
  g.strokeStyle = cherry;
  g.stroke();
  g.translate(144, 56);
  if (pickup) g.scale(-1, 1);
  g.beginPath();
  g.moveTo(-33, -8);
  g.lineTo(5, -8);
  g.lineTo(5, -23);
  g.lineTo(33, 0);
  g.lineTo(5, 23);
  g.lineTo(5, 8);
  g.lineTo(-33, 8);
  g.closePath();
  g.strokeStyle = ink;
  g.lineWidth = 7;
  g.stroke();
  g.fillStyle = pickup ? gold : sea;
  g.fill();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export function chevron() {
  const m = new Parts();
  for (const s of sides) {
    m.rod(ink, [s * .32, 0, .1], [0, 0, -.14], .112);
    m.rod('#fff36b', [s * .32, .049, .1], [0, .049, -.14], .095);
  }
  return m.merge();
}
