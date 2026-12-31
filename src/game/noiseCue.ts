import * as T from 'three';
import { padIdOf, type SourceId } from './input';
import { actionLabels } from './padProfile';
import { PLAYER_COLORS } from './config';

export function callKey(source: SourceId) {
  return source === 'kb1' ? 'R' : source === 'kb2' ? '/' : source === 'touch' ? '📢' : actionLabels(padIdOf(source))[3];
}

export function jumpKey(source: SourceId) {
  return source === 'kb1' ? 'Spatie' : source === 'kb2' ? 'Enter' : source === 'touch' ? '↑' : actionLabels(padIdOf(source))[0];
}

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
        : callKey(source);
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

// The same jump key on the pump, the ice and the cloud cushions.
export function makeJumpCue() {
  const c = document.createElement('canvas');
  c.width = 224;
  c.height = 112;
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const ctx = c.getContext('2d')!;
  let last = '';
  function paint(source: SourceId, slot: number) {
    const key = jumpKey(source);
    if (key + slot === last) return;
    last = key + slot;
    ctx.clearRect(0, 0, 224, 112);
    const width = key.length > 1 ? 204 : 96;
    ctx.beginPath();
    ctx.roundRect(112 - width / 2, 8, width, 96, 48);
    ctx.fillStyle = '#fffbdf';
    ctx.fill();
    ctx.lineWidth = 15;
    ctx.strokeStyle = '#253456';
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.strokeStyle = PLAYER_COLORS[slot];
    ctx.stroke();
    ctx.fillStyle = '#253456';
    ctx.font = key.length > 1 ? '900 48px system-ui' : '900 66px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(key, 112, 55, 175);
    map.needsUpdate = true;
  }
  return { map, paint };
}
