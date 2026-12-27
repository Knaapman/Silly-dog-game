import { PerspectiveCamera, Scene, WebGLRenderTarget, type WebGLRenderer } from 'three';
import { effectiveQuality } from '../settings';
import { playback } from './library';

export function projector() {
  return {
    scene: new Scene(),
    camera: new PerspectiveCamera(38, 16 / 9, 0.05, 80),
    image: new WebGLRenderTarget(384, 216, { generateMipmaps: false }),
    last: -1
  };
}
let active: ReturnType<typeof projector> | undefined;
export function mountProjector(p: ReturnType<typeof projector>) {
  active = p;
  return () => {
    if (active === p) active = undefined;
    p.image.dispose();
  };
}

// Draw a miniature stage only when a film is actually on screen. Every view
// samples this same image; the stage never draws the park or its own screen.
export function projectFrame(gl: WebGLRenderer) {
  const p = active;
  if (!p) return false;
  const quality = effectiveQuality();
  const rate = quality === 'low' ? 12 : 24;
  const w = quality === 'low' ? 320 : quality === 'high' ? 512 : 640;
  if (playback.time >= p.last && playback.time - p.last < 1 / rate && p.image.width === w) return false;
  const prev = gl.getRenderTarget(), shadows = gl.shadowMap.autoUpdate;
  try {
    p.image.setSize(w, w * 9 / 16);
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(p.image);
    gl.render(p.scene, p.camera);
    p.last = playback.time;
    return true;
  } finally {
    gl.setRenderTarget(prev);
    gl.shadowMap.autoUpdate = shadows;
  }
}
