import * as T from 'three';
import { padIdOf, type SourceId } from './input';
import { actionLabels } from './padProfile';
import { PLAYER_COLORS } from './config';

export function makeCue() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  let previous = '';
  return {
    map,
    paint(source: SourceId, slot: number, grab = false, progress = 0) {
      const text = grab
        ? source === 'kb1'
          ? 'Q'
          : source === 'kb2'
            ? 'Ctrl'
            : source === 'touch'
              ? '✋'
              : actionLabels(padIdOf(source))[2]
        : source === 'kb1'
          ? 'R'
          : source === 'kb2'
            ? '/'
            : source === 'touch'
              ? '📢'
              : actionLabels(padIdOf(source))[3];
      if (previous === text + slot + Math.floor(progress * 24)) return;
      previous = text + slot + Math.floor(progress * 24);
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 128, 128);
      ctx.beginPath();
      ctx.arc(64, 64, 55, 0, Math.PI * 2);
      ctx.fillStyle = '#fffbdf';
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = '#253456';
      ctx.stroke();
      ctx.strokeStyle = PLAYER_COLORS[slot];
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.fillStyle = '#253456';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = text.length > 2 ? '900 38px system-ui' : '900 72px system-ui';
      ctx.fillText(text, 64, 65);
      if (progress > 0) {
        ctx.beginPath();
        ctx.arc(64, 64, 48, -Math.PI / 2, Math.PI * (2 * progress - 0.5));
        ctx.strokeStyle = '#27cc87';
        ctx.lineWidth = 10;
        ctx.stroke();
      }
      map.needsUpdate = true;
    }
  };
}
