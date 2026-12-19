import * as T from 'three';
import { gameClock } from '../clock';
import { effectiveQuality } from '../settings';
import { titleFor } from '../sky/state';
import type { Doorway } from './gates';

export type WindowView = {
  gate: Doorway;
  root: T.Group;
  pane: T.ShaderMaterial;
  camera: T.PerspectiveCamera;
  target?: T.WebGLRenderTarget;
  last: number;
  distance: number;
  offset: number;
};
export const windows = new Set<WindowView>();
export const approach = new Set<number>();
export const cuts = new Set<number>();

export function forgetWindow(w: WindowView) {
  w.pane.uniforms.picture.value = null;
  w.pane.uniforms.open.value = 0;
  w.target?.dispose();
  w.target = undefined;
  windows.delete(w);
}

// Render at most one view per frame even with four players. Only nearby
// doors get a framebuffer. Never sample one while it is being written.
export function updateWindows(gl: T.WebGLRenderer, scene: T.Scene) {
  if (!windows.size) return;
  const now = gameClock.time,
    quality = effectiveQuality();
  let selected: WindowView | undefined;
  let overdue = 0;
  for (const w of windows) {
    if (w.distance > 17 || !w.root.visible) {
      if (w.target && now - w.last > 2) {
        w.pane.uniforms.picture.value = null;
        w.pane.uniforms.open.value = 0;
        w.target.dispose();
        w.target = undefined;
      }
      continue;
    }
    const rate = (w.distance < 9 ? 1 : 0.45) * (quality === 'low' ? 7 : quality === 'high' ? 14 : 22);
    const age = w.target ? (now - w.last) * rate : 999 - w.distance;
    if (age >= 1 && age > overdue && scene.getObjectByName('Sky ' + titleFor(w.gate.to))) {
      overdue = age;
      selected = w;
    }
  }
  if (!selected) return;
  const w = selected,
    cam = w.camera,
    g = w.gate;
  const s = quality === 'low' ? 192 : quality === 'high' ? 320 : 448;
  if (!w.target) w.target = new T.WebGLRenderTarget(s, s, { generateMipmaps: false });
  else if (w.target.width !== s) w.target.setSize(s, s);
  const x = w.root.position.x - g.x,
    z = w.root.position.z - g.z;
  cam.position.set(x + g.aimX + w.offset, 7, z + g.aimZ + 15);
  cam.lookAt(x + g.aimX, 1, z + g.aimZ);
  const prev = gl.getRenderTarget(),
    shadows = gl.shadowMap.autoUpdate;
  const hidden = [];
  try {
    for (const v of windows)
      if (v.root.visible) {
        hidden.push(v.root);
        v.root.visible = false;
      }
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(w.target);
    gl.render(scene, cam);
    w.last = now;
    w.pane.uniforms.picture.value = w.target.texture;
    w.pane.uniforms.open.value = 1;
    return true;
  } finally {
    gl.setRenderTarget(prev);
    gl.shadowMap.autoUpdate = shadows;

    for (const group of hidden) group.visible = true;
  }
}
