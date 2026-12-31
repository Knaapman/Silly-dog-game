import { MathUtils, PerspectiveCamera, type Vector3 } from 'three';
import type { Rect } from './view-layout';

export const EASE_TIME = .32;
export type Opening = { source: PerspectiveCamera; crop: Rect; age: number };

// Keep the scale of the previous picture for the first frame. Centre the
// crop on the child even if they ran out on the opposite side of the TV.
export function startOpening(source: PerspectiveCamera, parent: Rect, pane: Rect, subject: Vector3): Opening | undefined {
  if (parent.w === pane.w && parent.h === pane.h) return;
  source.updateMatrixWorld();
  const point = subject.clone().project(source);
  if (point.z > 1 || point.z < -1 || Math.abs(point.x) > 1.1 || Math.abs(point.y) > 1.1) return;
  const w = pane.w / parent.w, h = pane.h / parent.h;
  const x = w < 1 ? MathUtils.clamp((1 + point.x - w) / 2, 0, 1 - w) : (1 - w) / 2;
  const y = h < 1 ? MathUtils.clamp((1 - point.y - h) / 2, 0, 1 - h) : (1 - h) / 2;
  return { source: source.clone(), crop: { x, y, w, h }, age: 0 };
}

// A moving frustum needs only the normal render pass. At weight 1 the
// panes are matching windows into the shared camera. Weight 0 is the
// child's own perspective. Never modify the source camera's projection.
export function blendWindow(cam: PerspectiveCamera, source: PerspectiveCamera, crop: Rect, aspect: number, weight: number) {
  cam.position.lerp(source.position, weight);
  cam.quaternion.slerp(source.quaternion, weight);
  const ratio = Math.tan(cam.fov * Math.PI / 360) / Math.tan(source.fov * Math.PI / 360);
  cam.zoom = MathUtils.lerp(1, ratio * source.zoom / crop.h, weight);
  // Another child can branch off before the first move has finished.
  // Carry the current off-centre lens into the new window as well.
  const view = source.view;
  const fromX = view?.enabled ? view.offsetX / view.width : 0;
  const fromY = view?.enabled ? view.offsetY / view.height : 0;
  const dx = (fromX + crop.x + (crop.w - 1) / 2) / crop.w;
  const dy = (fromY + crop.y + (crop.h - 1) / 2) / crop.h;
  cam.setViewOffset(aspect, 1, weight * dx * aspect, weight * dy, aspect, 1);
}

export function clearWindow(cam: PerspectiveCamera) {
  if (cam.view?.enabled) {
    cam.zoom = 1;
    cam.clearViewOffset();
  }
}
