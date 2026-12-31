export type EdgePoint = { x: number; y: number };
export const arrowSize = 60;

// Intersect the actual screen-space direction with the inside edge of this
// camera. Save a strip for the portrait, map and rejoin buttons.
export function edgePoint(x: number, y: number, width: number, height: number, used: EdgePoint[]) {
  const pad = arrowSize / 2 + 3;
  const left = pad, right = width - pad;
  const top = pad + (height < 320 ? 48 : 68);
  const bottom = height - pad - (height < 320 ? 42 : 58);
  if (right < left || bottom < top || !Number.isFinite(x + y)) return;
  if (Math.abs(x) + Math.abs(y) < .0001) y = -1;
  const dx = x * width, dy = -y * height;
  const cx = width / 2, cy = height / 2;
  const tx = dx ? (dx > 0 ? right - cx : left - cx) / dx : Infinity;
  const ty = dy ? (dy > 0 ? bottom - cy : top - cy) / dy : Infinity;
  const ex = cx + Math.min(tx, ty) * dx;
  const ey = cy + Math.min(tx, ty) * dy;
  // Friends running in a line get separate badges along the edge.
  for (const shift of [0, 46, -46, 92, -92, 138, -138]) {
    const px = Math.max(left, Math.min(right, ex + (tx < ty ? 0 : shift)));
    const py = Math.max(top, Math.min(bottom, ey + (tx < ty ? shift : 0)));
    if (used.every(p => Math.hypot(p.x - px, p.y - py) >= 43)) {
      return {x: px, y: py, angle: Math.atan2(dy, dx)};
    }
  }
}
