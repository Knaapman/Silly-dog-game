import * as T from 'three';
import type { Course, GameKind } from './courses';
import type { newRound } from './sprint-play';
import type { SourceId } from '../input';
import { jumpKey } from '../noiseCue';

export const cheers: Record<GameKind, string> = {
  choir: 'Jouw spooklied!',
  flock: 'Iedereen thuis!',
  bowling: 'Top bereikt!',
  hatch: 'Welkom, dino’s!',
  robot: 'Hij leeft!',
  tide: 'Het licht is aan!',
  comets: 'Jouw sterrenhemel!'
};

// One hint per child, in their controller colour. Redraw only on a new
// action or pick. A row of coloured lights doubles as the child's score.
export function sprintCue(color: string) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 156;
  const ctx = c.getContext('2d')!;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const ink = '#1c244b', cream = '#fff9e6', gold = '#ffdb4f';
  let previous = '';

  function pill(x: number, y: number, w: number, h: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, h / 2);
    ctx.fill();
  }
  function text(value: string, x: number, y: number, max: number, size: number, fill: string) {
    ctx.fillStyle = fill;
    ctx.font = '900 ' + size + 'px "Lilita One", system-ui, sans-serif';
    ctx.fillText(value, x, y, max);
  }

  function paint(title: string, key = '', count = 0, total = 0, picks?: number[], score = '') {
    const id = [title, key, count, total, score].join('|');
    if (previous === id) return;
    previous = id;
    const bar = total || score;
    ctx.clearRect(0, 0, 512, 156);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y = bar ? 4 : 16, h = bar ? 138 : 114;
    pill(6, y + 7, 500, h, ink);
    pill(6, y, 500, h, cream);
    pill(12, y + 6, 488, h - 12, color);
    pill(20, y + 14, 472, h - 28, ink);
    const wide = key.length > 2;
    const w = !key ? 0 : wide ? 152 : 78;
    if (key) {
      pill(29, y + h / 2 - 36, w, 72, gold);
      text(key, 29 + w / 2, y + h / 2 + 2, w - 12, wide ? 40 : 54, ink);
    }
    const mid = 256 + w / 2;
    text(title, mid, bar ? 58 : 78, 414 - w, bar ? 48 : 56, score ? gold : cream);
    if (score) text(score, mid, 105, 392, 34, cream);
    for (let i = 0; i < total; i++) {
      const picked = i < count;
      const x = mid + (i - (total - 1) / 2) * Math.min(42, (396 - w) / total);
      const light = picks ? (picks[i] ? '#ff5887' : '#26cef4') : gold;
      pill(x - 13, 88, 26, 26, picked ? cream : '#7180a3');
      pill(x - 10, 91, 20, 20, picked ? light : ink);
    }
    map.needsUpdate = true;
  }

  function task(course: Course, i: number, round: ReturnType<typeof newRound>, source: SourceId, climb: boolean) {
    const count = i - 1, total = course.points.length - 1;
    const jump = climb ? jumpKey(source) : '';
    switch (course.game) {
      case 'choir': return paint('Kies een spookje', jump, count, total, round.picks);
      case 'robot': return paint('Kies een blok', jump, count, total, round.picks);
      case 'flock': return i <= 3 ? paint('Zoek 3 kuikens', '', count, 3) : paint('Breng ze thuis', jump, count - 3, total - 3);
      case 'hatch': return paint(course.forks?.[i] ? 'Eén of twee?' : 'Naar het ei!', jump, count, total);
      case 'comets': return paint('Vang de ster!', jumpKey(source), count, total);
      case 'tide': return i >= 3 && i <= 6 ? paint('Houd vast!', jumpKey(source), count, total) : paint('Naar de toren!', jump, count, total);
      case 'bowling':
        if (i > 4) return paint('Naar de top!', jump, count - 4, total - 4);
        return round.roll > .18 ? paint('Schiet!', jumpKey(source), count, 4) : paint('Rol je bal!', '', count, 4);
    }
  }
  return { map, paint, task };
}
