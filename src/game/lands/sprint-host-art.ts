import * as T from 'three';
import { Model } from '../village/market-models';
import type { GameKind } from './courses';

const ink = '#292357', gold = '#ffb918', cream = '#fff8d8', coral = '#ff4d73';
const invitations: Record<GameKind, string> = {
  choir: 'Maak een spookliedje!',
  flock: 'Breng 3 kuikens thuis!',
  hatch: 'Laat de eieren uitkomen!',
  robot: 'Bouw een robot!',
  bowling: 'Kegel sneeuwpoppen om!',
  tide: 'Laat de vuurtoren stralen!',
  comets: 'Vang vallende sterren!'
};

// One mesh for the star pad and the adjoining little stage. Both have a
// lightbulb trim so children can see that the two belong together.
export function welcomeStage(radius: number, stand: number) {
  const m = new Model();
  function disc(color: string, x: number, r: number, y: number, h: number) {
    m.add(color, new T.CylinderGeometry(r, r, h, 32), [x, y, 0], [0, 0, 0]);
  }
  disc(ink, 0, radius, 0.045, 0.09);
  disc(gold, 0, radius - 0.07, 0.092, 0.03);
  disc('#3654b8', 0, radius - 0.29, 0.113, 0.04);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    m.oval(cream, [Math.cos(a) * (radius - 0.18), 0.105, Math.sin(a) * (radius - 0.18)], [0.072, 0.04, 0.072]);
  }
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5, r = (radius - 0.47) * (i % 2 ? 0.52 : 1);
    const x = r * Math.sin(angle), y = r * Math.cos(angle);
    if (!i) star.moveTo(x, y);
    else star.lineTo(x, y);
  }
  m.add('#ffdf3f', new T.ShapeGeometry(star), [0, 0.14, 0], [-Math.PI / 2, 0, 0]);
  disc(ink, stand, 1.15, 0.16, 0.32);
  disc(coral, stand, 1.12, 0.35, 0.23);
  disc(gold, stand, 1.16, 0.49, 0.09);
  disc(cream, stand, 1.02, 0.54, 0.05);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    m.oval(cream, [stand + Math.cos(a) * 1.11, 0.35, Math.sin(a) * 1.11], [0.08, 0.08, 0.08]);
  }
  return m.finish();
}

export function musicNote(color: string) {
  const m = new Model();
  m.oval(color, [-0.07, 0, 0], [0.21, 0.15, 0.1], [0, 0, 0.35]);
  m.rod(color, [0.08, 0.03, 0], [0.08, 0.55, 0], 0.052);
  m.oval(color, [0.19, 0.5, 0], [0.18, 0.084, 0.05], [0, 0, -0.44]);
  return m.finish();
}

export function robotLimbs() {
  const m = new Model();
  for (const d of [-1, 1]) {
    m.box(ink, [d * 0.26, 0.18, 0], [0.37, 0.32, 0.55], 0.08);
    m.box(gold, [d * 0.26, 0.11, 0.19], [0.4, 0.2, 0.39], 0.06);
    m.rod(ink, [d * 0.38, 0.8, 0], [d * 0.8, 0.82 + d * 0.33, 0], 0.116);
    m.box(coral, [d * 0.8, 0.82 + d * 0.33, 0], [0.38, 0.37, 0.42], 0.08, [0, 0, 0.43]);
  }
  return m.finish();
}

// Draw a quest badge ourselves so the punctuation and icon also work in
// the portable game on machines without a colour emoji font.
export function speech(game: GameKind) {
  const text = invitations[game];
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d')!;
  const font = '900 55px "Lilita One", system-ui, sans-serif';
  ctx.font = font;
  const width = Math.ceil(ctx.measureText(text).width) + 188;
  c.width = width;
  c.height = 178;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(73, 12);
  ctx.lineTo(width - 73, 12);
  ctx.arc(width - 73, 73, 61, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(width / 2 + 19, 134);
  ctx.lineTo(width / 2, 165);
  ctx.lineTo(width / 2 - 19, 134);
  ctx.lineTo(73, 134);
  ctx.arc(73, 73, 61, Math.PI / 2, Math.PI * 1.5);
  ctx.closePath();
  ctx.fillStyle = '#fffdf0';
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 19;
  ctx.stroke();
  ctx.strokeStyle = gold;
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 136, 74);
  ctx.beginPath();
  ctx.arc(73, 73, 46, 0, 2 * Math.PI);
  ctx.fillStyle = '#e72b5c';
  ctx.fill();
  ctx.fillStyle = 'white';
  ctx.font = '1000 81px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('!', 73, 75);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return { map, aspect: width / c.height };
}
