import { TorusGeometry } from 'three';
import { Model } from '../village/market-models';
import { star } from '../lands/fair-art';

const ink = '#34224c', white = '#fff6db', gold = '#ffce43';
const sides = [-1, 1];

export function owl(awake: boolean) {
  const m = new Model();
  m.oval('#7642bc', [0, .63, 0], [.65, .71, .58], undefined, 16);
  m.oval(white, [0, .42, .38], [.42, .39, .2]);
  star(m, 0, .36, .55, .127);
  for (const s of sides) {
    m.oval('#7b48c7', [s * .398, 1.15, 0], [.15, .31, .19], [0, 0, -s * .55]);
    m.oval('#a876f5', [s * .624, .61, 0], [.19, .39, .22], [0, 0, -s * (awake ? 1.33 : .04)]);
    m.oval(white, [s * .264, .84, .44], [.31, .32, .184]);
    if (awake) {
      m.oval(ink, [s * .264, .84, .584], [.17, .201, .096]);
      m.oval(white, [s * .264 - .054, .92, .67], [.061, .07, .034]);
    } else {
      m.add(ink, new TorusGeometry(.127, .029, 6, 12, Math.PI), [s * .264, .9, .626], [0, 0, Math.PI]);
    }
    m.oval(gold, [s * .2, .06, .17], [.15, .116, .2]);
    m.oval('#f985aa', [s * .46, .71, .55], [.086, .052, .042]);
  }
  m.oval('#ff993b', [0, .67, .643], [.106, .123, .134]);
  return m.finish();
}

export function hedgehog() {
  const m = new Model();
  for (let i = 0; i < 13; i++) {
    const a = i * Math.PI * 2 / 13;
    m.oval(i % 2 ? '#91503f' : '#ae6253', [.58 * Math.sin(a), .69 + .5 * Math.cos(a), -.04],
      [.196, .36, .38], [0, 0, -a]);
  }
  m.oval('#884736', [0, .64, -.14], [.76, .68, .69]);
  m.oval('#ffce8b', [0, .62, .32], [.68, .6, .54], undefined, 14);
  for (const s of sides) {
    m.oval('#fcaa75', [s * .49, 1.06, .32], [.144, .152, .14]);
    m.oval(ink, [s * .27, .732, .813], [.087, .108, .061]);
    m.oval(white, [s * .27 - .019, .78, .87], [.03, .03, .02]);
    m.oval('#ff807c', [s * .39, .59, .759], [.108, .061, .05]);
    m.oval('#bb653c', [s * .36, .095, .25], [.175, .125, .22]);
  }
  m.oval(white, [0, .534, .799], [.294, .224, .198]);
  m.oval(ink, [0, .64, .976], [.132, .096, .082]);
  m.add(ink, new TorusGeometry(.078, .019, 6, 12, Math.PI), [0, .501, .99], [0, 0, Math.PI]);
  return m.finish();
}

export function moonGarden() {
  const m = new Model();
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const x = s * (1.43 + .48 * i), h = [.46, .88, .3][i], z = -.16 + i * .16;
      m.rod('#fff1b7', [x, 0, z], [x, h, z], .115);
      m.oval(['#ff92c0', '#70fffc', '#fcda51'][i], [x, h, z], [.37, .246, .37]);
      for (let j = -1; j <= 1; j++) m.oval('#fffde4', [x + j * .2, h + .1, z + .302 - .077 * Math.abs(j)], [.056, .055, .061]);
    }
  }
  return m.finish();
}
