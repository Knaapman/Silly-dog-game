import { reflectRiver } from './lands/Creek';
import { projectFrame } from './cinema/projector';
import { useStudio } from './play/studio';
import { updateWindows } from './lands/portal-views';
import { captureMemory } from './village/book';
import { closeup, renderCloseup } from './player/closeup';
import * as THREE from 'three';
import { perf } from './perf';
import type { Rect } from './view-layout';
export { layoutRects, type Rect } from './view-layout';
export { useViews } from './viewState';
import { camera as camState, vehicleOf, type PlayerRuntime } from './runtime';

/**
 * When to split and when to join up again, by how far back the shared camera would have to be
 * (before the zoom setting). Further apart than this the animals get too small to see on a TV.
 * The gap between the two keeps it from flicking back and forth at the edge.
 */
export const SPLIT_AT = 30;
export const JOIN_AT = 23;
/**
 * Joining up again waits until the children have been close for this long (s), and nobody is
 * whizzing along the zipline or flying through the air (zooming past each other, the views would
 * join for a moment and split again: very disorienting).
 */
export const JOIN_AFTER = 3;

// A brief crossing between two walkers should not rearrange a third child's
// display. The first split still keeps nearby children and a vehicle's crew
// together immediately. Subsequent reunions require sustained proximity.
export const PAIR_AFTER = 1.15;
const pairKey = (a: PlayerRuntime, b: PlayerRuntime) => (1 << a.slot) | (1 << b.slot);
const joinRadius = (span: number) => Math.min(span * .8, 3.2);
export class WalkerPairs {
  private times = new Float64Array(16);
  private seen = new Uint8Array(16);

  update(kids: PlayerRuntime[], span: number, dt: number) {
    this.seen.fill(0);
    const radius = joinRadius(span);
    for (let i = 0; i < kids.length; i++) {
      const a = kids[i];
      if (vehicleOf.has(a) || a.isLaunched()) continue;
      for (let j = 0; j < i; j++) {
        const b = kids[j];
        if (vehicleOf.has(b) || b.isLaunched()) continue;
        if (a.position.distanceToSquared(b.position) < radius * radius) this.seen[pairKey(a, b)] = 1;
      }
    }
    for (let i = 0; i < this.times.length; i++) this.times[i] = this.seen[i] ? this.times[i] + dt : 0;
  }

  ready(a: PlayerRuntime, b: PlayerRuntime) {
    return this.times[pairKey(a, b)] >= PAIR_AFTER;
  }
}

/** Riders always share a camera. On foot every pair in a group must fit,
 * so a chain of neighbours can never stretch across the whole park. */
export function cameraGroups(kids: PlayerRuntime[], previous: number[][], maxSpan = 8, pairs?: WalkerPairs) {
  const groups: PlayerRuntime[][] = [];
  for (const p of kids) {
    const vehicle = vehicleOf.get(p);
    const group = vehicle && groups.find(g => vehicleOf.get(g[0]) === vehicle);
    if (group) group.push(p);
    else groups.push([p]);
  }
  // Preserve existing groups first, then consider neighbours. Leave the last
  // merge to JOIN_AFTER, even if everyone happens to meet in the same spot.
  for (const keep of [true, false]) {
    if (groups.length <= 2 || (keep && !previous.length)) continue;
    for (let i = 0; i < groups.length && groups.length > 2; i++) {
      const a = groups[i];
      if (vehicleOf.has(a[0]) || a[0].isLaunched()) continue;
      const prev = previous.find(row => row.includes(a[0].slot));
      for (let j = groups.length - 1; j > i && groups.length > 2; j--) {
        const b = groups[j];
        if (vehicleOf.has(b[0]) || b[0].isLaunched()) continue;
        if (keep !== !!prev?.includes(b[0].slot)) continue;
        const limit = keep ? maxSpan : joinRadius(maxSpan);
        if (!a.every(p => b.every(q => p.position.distanceToSquared(q.position) < limit * limit &&
            (keep || !previous.length || !pairs || pairs.ready(p, q))))) continue;
        a.push(...b);
        groups.splice(j, 1);
      }
      a.sort((p, q) => p.slot - q.slot);
    }
  }
  return groups;
}

export type View = {
  slot: number;
  members: number[];
  cam: THREE.PerspectiveCamera;
  focus: THREE.Vector3;
  look: THREE.Vector3;
  rect: Rect;
};

/**
 * Help meant for one child (see Hints) is drawn on that child's own layer: the shared camera sees
 * every child's, and in split screen each view sees only its own child's.
 */
export const HINT_LAYER = 20;
export const hintLayer = (slot: number) => HINT_LAYER + slot;
/** A view following `slot`: the world, and that child's help only. */
export function seeOwnHelp(cam: THREE.Camera, slot: number) {
  cam.layers.set(0);
  cam.layers.enable(hintLayer(slot));
}
/** The shared camera: the world, and every child's help. */
export function seeAllHelp(cam: THREE.Camera) {
  for (let slot = 0; slot < 4; slot += 1) cam.layers.enable(hintLayer(slot));
}

/** The views as the camera rig last set them up (empty when the screen isn't split), and the shared camera as last drawn. */
export const views = { split: false, list: [] as View[], shared: null as THREE.Camera | null };

/** A passenger shares their driver's viewport for overlays and photo cropping. */
export function viewFor(slot: number) {
  return views.split ? views.list.find((v) => v.slot === slot || v.members?.includes(slot)) : undefined;
}

/** The sun, so each view can have shadows around its own animal. */
export const lightRig = { sun: null as THREE.DirectionalLight | null };

/** Where the cameras are looking: every view's animal, or the one shared focus. */
export function cameraFoci(): THREE.Vector3[] {
  return views.split && views.list.length ? views.list.map((v) => v.focus) : [camState.focus];
}

/** Is (x, z) within `range` of anywhere a camera is looking? (for effects that only run near the camera) */
export function nearAnyCamera(x: number, z: number, range: number) {
  return cameraFoci().some((f) => Math.hypot(f.x - x, f.z - z) < range);
}

const size = new THREE.Vector2();

function aimSun(focus: THREE.Vector3) {
  const sun = lightRig.sun;
  if (!sun) return;
  sun.position.set(focus.x + 14, focus.y + 28, focus.z + 12);
  sun.target.position.copy(focus);
  sun.target.updateMatrixWorld();
  sun.updateMatrixWorld();
}

/** Draw the frame: the one shared view, or each player's view in its part of the screen. */
export function renderViews(gl: THREE.WebGLRenderer, scene: THREE.Scene, shared: THREE.Camera) {
  // (count the whole frame's draw calls, however many views it takes: see perf.ts)
  gl.info.autoReset = false;
  gl.info.reset();
  views.shared = shared;
  try {
    const film = projectFrame(gl);
    const peek = !closeup.subject?.visible && updateWindows(gl, scene);
    reflectRiver(gl, scene, shared, !peek && !film && !closeup.subject?.visible && !views.split);
    drawViews(gl, scene, shared);
  } catch (error) {
    // A shadow pass can throw with a framebuffer still bound. Never let a
    // failed draw redirect the next shared frame to an offscreen texture.
    gl.resetState();
    gl.setRenderTarget(null);
    gl.getSize(size);
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.x, size.y);
    throw error;
  }
  captureMemory(gl.domElement, (slot) => viewFor(slot)?.rect);
  perf.calls = gl.info.render.calls;
  perf.triangles = gl.info.render.triangles;
}

function drawViews(gl: THREE.WebGLRenderer, scene: THREE.Scene, shared: THREE.Camera) {
  const { editing } = useStudio.getState();
  if (!views.split || views.list.length < 2) {
    if (closeup.subject?.visible) renderCloseup(gl, scene, shared, closeup.subject);
    else gl.render(scene, shared);
    return;
  }
  gl.getSize(size);
  gl.setScissorTest(true);
  try {
    for (const v of views.list) {
      // The drawing desk is fully opaque. Keep simulating its owner, but
      // don't spend a second, third or fourth 3D pass behind the paper.
      if (editing.includes(v.slot)) continue;
      const x = Math.round(v.rect.x * size.x);
      const w = Math.round((v.rect.x + v.rect.w) * size.x) - x;
      const top = Math.round(v.rect.y * size.y);
      const h = Math.round((v.rect.y + v.rect.h) * size.y) - top;
      const y = size.y - top - h;
      gl.setViewport(x, y, w, h);
      gl.setScissor(x, y, w, h);
      const aspect = w / Math.max(1, h);
      if (Math.abs(v.cam.aspect - aspect) > 1e-4) {
        v.cam.aspect = aspect;
        v.cam.updateProjectionMatrix();
      }
      aimSun(v.focus);
      gl.render(scene, v.cam);
    }
  } finally {
    gl.setScissorTest(false);
    gl.setViewport(0, 0, size.x, size.y);
    aimSun(camState.focus);
  }
}
