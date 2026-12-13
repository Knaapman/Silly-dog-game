import { CanvasTexture, SRGBColorSpace } from 'three';
import { PLAYER_COLORS, PLAYER_SHAPES } from '../config';
import type { PlayerRuntime } from '../runtime';

// A single small dashboard travels just above the truck in every view. Redraw
// only after a seat change, a stop or a new bloom, never every frame.
export function makeDashboard() {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 108;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  const ctx = canvas.getContext('2d')!;
  const ink = '#143054',
    white = '#ffffff';
  function circle(x: number, y: number, r: number, c: string) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function line(x: number, y: number, a: number, b: number, w: number, c: string) {
    ctx.beginPath();
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  }
  function badge(x: number, slot: number) {
    const shape = PLAYER_SHAPES[slot];
    const n = shape === 'star' ? 10 : shape === 'triangle' ? 3 : 4;
    circle(x, 54, 30, PLAYER_COLORS[slot]);
    if (shape === 'circle') circle(x, 54, 15, white);
    else {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = (2 * Math.PI * i) / n;
        const r = shape === 'star' && i % 2 === 1 ? 10 : 20;
        ctx.lineTo(x + r * Math.sin(a), 54 - r * Math.cos(a));
      }
      ctx.fillStyle = white;
      ctx.fill();
    }
  }
  function blooms(count: number) {
    for (let i = 0; i < 3; i++) {
      const x = 184 + 56 * i;
      if (i < count) {
        for (let n = 0; n < 6; n++) circle(x + 14 * Math.cos((n * Math.PI) / 3), 54 + 14 * Math.sin((n * Math.PI) / 3), 10, '#ff738b');
        circle(x, 54, 11, '#ffdf3d');
      } else {
        circle(x, 54, 22, '#95bad4');
        circle(x, 54, 15, ink);
      }
    }
  }
  let last = '';
  return {
    texture,
    update(driver: PlayerRuntime, helper: PlayerRuntime | undefined, count: number, stopped: boolean) {
      const swap = !!helper && stopped;
      const signature = driver.slot + '-' + helper?.slot + '-' + count + '-' + swap + '-' + driver.source;
      if (last === signature) return;
      last = signature;
      ctx.clearRect(0, 0, 480, 108);
      ctx.beginPath();
      ctx.roundRect(6, 10, 468, 88, 44);
      ctx.fillStyle = ink;
      ctx.fill();
      ctx.strokeStyle = white;
      ctx.lineWidth = 7;
      ctx.stroke();
      badge(52, driver.slot);
      circle(116, 54, 27, white);
      circle(116, 54, 20, ink);
      line(94, 49, 138, 49, 7, white);
      line(116, 49, 116, 75, 7, white);
      circle(116, 54, 10, white);
      if (swap) {
        const keyboard = driver.source === 'kb1' || driver.source === 'kb2';
        const touch = driver.source === 'touch';
        // Match the position of the red button on the pad, even on Switch.
        if (keyboard || touch) {
          circle(205, 54, 28, '#ef4a55');
          ctx.fillStyle = white;
          ctx.font = 'bold 31px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(touch ? '!' : driver.source === 'kb1' ? 'E' : '⇧', 205, 55);
        } else {
          circle(195, 34, 8, '#87a8c8');
          circle(195, 74, 8, '#87a8c8');
          circle(175, 54, 8, '#87a8c8');
          circle(215, 54, 14, '#ff4653');
        }
        for (const k of [-1, 1]) {
          const y = 54 - 11 * k;
          line(249, y, 296, y, 6, white);
          line(272 + 24 * k, y, 272 + 12 * k, y - 12 * k, 6, white);
        }
      } else blooms(count);
      circle(364, 60, 21, '#58ccff');
      ctx.beginPath();
      ctx.moveTo(364, 22);
      ctx.lineTo(346, 50);
      ctx.lineTo(382, 50);
      ctx.fill();
      circle(356, 60, 5, white);
      badge(428, (helper ?? driver).slot);
      texture.needsUpdate = true;
    }
  };
}
