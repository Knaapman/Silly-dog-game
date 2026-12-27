import { Model } from '../village/market-models';
import { egg } from './dino-art';
import { carrot, chick } from './farm-art';
import { star } from './fair-art';
import type { GameKind } from './courses';
import type { Object3D } from 'three';

const pink = '#ff5887',
  blue = '#26cef4',
  white = '#fffbea',
  ink = '#332651',
  gold = '#ffc324';

function model(game: GameKind, other: boolean, body = false) {
  const m = new Model();
  const color = other ? pink : blue;
  switch (game) {
    case 'hatch':
      if (!other) return egg(pink);
      for (const x of [-0.51, 0.51]) {
        m.oval(gold, [x, 0.66, 0], [0.5, 0.68, 0.5], [0, 0, -x * 0.32]);
        for (const y of [0.44, 0.91]) m.oval(white, [x, y, 0.45], [0.135, 0.135, 0.07]);
      }
      break;
    case 'flock':
      return other ? carrot(true).scale(0.73, 0.73, 0.73) : chick().scale(1.25, 1.25, 1.25);
    case 'comets':
      star(m, 0, 0.84, 0, 0.89);
      if (other) for (let i = 0; i < 3; i++) m.oval([pink, white, blue][i], [-0.81, 0.59 + i * 0.2, 0], [0.85, 0.115, 0.1]);
      break;
    case 'tide':
      for (let i = -3; i <= 3; i++) m.oval(i % 2 ? white : pink, [i * 0.2, 0.64, 0], [0.22, 0.72, 0.28], [0, 0, -i * 0.25]);
      m.oval('#98fffa', [0, 0.52, 0.33], [0.4, 0.4, 0.4]);
      break;
    case 'robot':
      m.box(color, [0, 0.55, 0], [1.16, 1.08, 1.1], 0.13);
      for (const d of [-1, 1]) m.box(gold, [d * 0.27, 1.12, 0], [0.32, 0.19, 0.4], 0.04);
      if (body) {
        m.box(ink, [0, 0.56, 0.54], [0.76, 0.35, 0.05], 0.04);
        for (const d of [-1, 0, 1]) m.box(gold, [d * 0.23, 0.56, 0.58], [0.12, 0.22, 0.04]);
        return m.finish();
      }
      m.box(white, [0, 0.62, 0.55], [0.9, 0.5, 0.06], 0.12);
      m.box(ink, [0, 0.21, 0.55], [0.33, 0.09, 0.06], 0.03);
      break;
    case 'choir':
      m.oval(color, [0, 0.84, 0], [0.61, 0.71, 0.56]);
      for (const d of [-1, 0, 1]) m.oval(color, [d * 0.42, 0.36, 0], [0.25, 0.31, 0.38]);
      for (const d of [-1, 1]) {
        m.oval(color, [d * 0.63, 0.85, 0], [0.16, 0.3, 0.17], [0, 0, -d * 0.87]);
        m.oval('#ffb6b9', [d * 0.34, 0.74, 0.45], [0.105, 0.06, 0.047]);
      }
      m.oval(ink, [0, 0.61, 0.53], [0.13, 0.17, 0.07]);
      m.oval('#ff99a9', [0, 0.53, 0.58], [0.076, 0.057, 0.035]);
      // The high voice also has a bow, so the two singers are distinct without colour.
      if (other) {
        for (const d of [-1, 1]) m.oval(gold, [0.28 + d * 0.15, 1.43, 0.22], [0.17, 0.13, 0.09], [0, 0, -0.3]);
        m.oval(white, [0.28, 1.43, 0.29], [0.09, 0.09, 0.07]);
      }
      break;
    case 'bowling':
      if (other) {
        m.oval('#c9faff', [0, 0, 0], [1, 1, 1]);
        m.oval(white, [0, 0.24, 0.14], [0.86, 0.8, 0.82]);
        return m.finish();
      }
      m.oval(white, [0, 0.51, 0], [0.58, 0.65, 0.58]);
      m.oval(pink, [0, 0.89, 0], [0.48, 0.13, 0.48]);
      m.oval(white, [0, 1.23, 0], [0.42, 0.42, 0.42]);
      m.oval('#ff941e', [0, 1.18, 0.43], [0.1, 0.1, 0.23]);
      break;
  }
  if (game !== 'hatch' && game !== 'tide')
    for (const d of [-1, 1]) {
      const y = game === 'bowling' ? 1.32 : game === 'robot' ? 0.63 : 0.94;
      const z = game === 'bowling' ? 0.38 : game === 'comets' ? 0.12 : game === 'robot' ? 0.59 : 0.54;
      m.oval(ink, [d * 0.19, y, z], [0.084, 0.127, 0.072]);
      m.oval(white, [d * 0.19 - 0.02, y + 0.042, z + 0.066], [0.03, 0.04, 0.025]);
    }
  return m.finish();
}
export function makeToys(game: GameKind) {
  const bricks = game === 'robot' ? { blue: model(game, false, true), pink: model(game, true, true) } : {};
  return { target: model(game, false), extra: model(game, true), ...bricks };
}
export type Toys = ReturnType<typeof makeToys>;

export function collectionToy(toys: Toys, part: Object3D) {
  if (part.userData.body && toys.blue && toys.pink) return part.userData.right ? toys.pink : toys.blue;
  return part.userData.right ? toys.extra : toys.target;
}
