// The paper, the gallery and the cinema all use the same small, immutable
// picture. Index zero is unpainted paper, even when white paint is selected.
export const size = 48;
export const paints = [
  '#ffffff', '#f54951', '#ffbc21', '#13ba89', '#31a8ed', '#975cf4', '#ff76b5', '#fff8dd', '#29264b'
];
export type Sketch = { width: number; height: number; pixels: number[]; colors: string[] };
export type Stamp = 'body' | 'heart' | 'eye' | 'ear' | 'leg' | 'wing' | 'tail';
export type Tool = 'brush' | 'eraser' | 'fill' | Stamp;
export type Brush = { tool: Tool; color: number; width: number; mirror: boolean };
export type Point = { x: number; y: number };
export const stamps: Stamp[] = ['body', 'heart', 'eye', 'ear', 'leg', 'wing', 'tail'];

export function paper(): Sketch {
  return { width: size, height: size, colors: paints.slice(), pixels: Array(size * size).fill(0) };
}
export function isSketch(x: unknown): x is Sketch {
  const s = x as Sketch | null;
  if (!s || s.width !== size || s.height !== size || !Array.isArray(s.colors) || s.colors.length !== paints.length ||
    !Array.isArray(s.pixels) || s.pixels.length !== size * size) return false;
  // Unlike Array.every, iteration also checks holes in a sparse IndexedDB array.
  for (const c of s.colors) if (typeof c !== 'string' || !/^#[0-9a-f]{6}$/i.test(c)) return false;
  for (const p of s.pixels) if (!Number.isInteger(p) || p < 0 || p >= paints.length) return false;
  return true;
}
export const hasPaint = (s: Sketch) => s.pixels.some(Boolean);
export const cloneSketch = (s: Sketch): Sketch => ({ ...s, pixels: s.pixels.slice(), colors: s.colors.slice() });
export const widthOf = (b: Brush) => [1, 2, 4][b.width];

function fill(pixels: number[], start: number, color: number) {
  const old = pixels[start];
  if (old === color) return;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    if (pixels[n] !== old) continue;
    pixels[n] = color;
    if (n % size) queue.push(n - 1);
    if (n % size < size - 1) queue.push(n + 1);
    if (n >= size) queue.push(n - size);
    if (n < size * (size - 1)) queue.push(n + size);
  }
}

function dab(pixels: number[], brush: Brush, x: number, y: number, flip: number) {
  const { tool, color } = brush;
  if (tool === 'fill') return fill(pixels, y * size + x, color);
  const scale = tool === 'brush' || tool === 'eraser' ? 1 : [.7, 1, 1.33][brush.width];
  function oval(u: number, v: number, w: number, h: number, tint = color, tilt = 0) {
    const cx = x + flip * u * scale, cy = y + v * scale;
    const rx = w * scale, ry = h * scale;
    const r = Math.ceil(Math.max(rx, ry));
    const a = Math.cos(tilt), b = Math.sin(tilt);
    for (let j = Math.max(0, Math.ceil(cy - r)); j <= Math.min(size - 1, cy + r); j++) {
      for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(size - 1, cx + r); i++) {
        const dx = (i - cx) * flip, dy = j - cy;
        if (((dx * a + dy * b) / rx) ** 2 + ((dy * a - dx * b) / ry) ** 2 <= 1) pixels[j * size + i] = tint;
      }
    }
  }
  switch (tool) {
    case 'brush':
    case 'eraser':
      oval(0, 0, widthOf(brush), widthOf(brush), tool === 'eraser' ? 0 : color);
      break;
    case 'body':
      oval(0, 0, 13, 11);
      break;
    case 'heart':
      for (const d of [-1, 1]) oval(2.4 * d, 0, 4.7, 8, color, .64 * d);
      break;
    case 'eye':
      for (const d of [-1, 1]) {
        oval(d * 4.5, 0, 4.1, 4.8, 8);
        oval(d * 4.5, 0, 3.35, 4, 7);
        oval(d * 4.5, .15, 2.43, 2.94, 8);
        oval(d * 4.5 - .7, -1.1, 1.15, 1.15, 7);
      }
      break;
    case 'ear':
      oval(0, 0, 4.8, 8.6, color, -.25);
      oval(.2, .5, 2.3, 5.7, color === 6 ? 7 : 6, -.25);
      break;
    case 'leg':
      oval(0, -1, 2.6, 6);
      oval(-1, 3.5, 4, 2.7);
      break;
    case 'wing':
      for (let i = 0; i < 3; i++) oval(i * 1.3, -4 + 3.8 * i, 8.1 - i * .72, 2.7, color, .65 - i * .25);
      break;
    case 'tail':
      for (let i = 0; i < 20; i++) oval(6 - 13 * i / 20, 4.5 * Math.cos(.212 * i), 1.8, 1.8);
      oval(-6, -3, 3, 3, color % 6 + 1);
  }
}

// Interpolate every stroke in paper coordinates so a fast swipe or a slow
// frame never leaves holes. Stamps and flood fill happen only on a press.
export function draw(s: Sketch, brush: Brush, to: Point, from: Point = to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy))));
  for (let i = 1; i <= n; i++) {
    const x = Math.round(from.x + dx * i / n), y = Math.round(from.y + dy * i / n);
    if (x < 0 || y < 0 || x >= size || y >= size) continue;
    dab(s.pixels, brush, x, y, 1);
    if (brush.mirror) dab(s.pixels, brush, size - x - 1, y, -1);
  }
}

export function magic(seed: number) {
  const s = paper();
  const alternate = seed % 12 >= 6;
  const main = seed % 6 + 1, accent = (seed + (alternate ? 4 : 2)) % 6 + 1;
  const stamp = (tool: Stamp, x: number, y: number, color: number, mirror = false) =>
    draw(s, { tool, color, width: 1, mirror }, { x, y });
  stamp('leg', 17, 36, accent, true);
  const wings = (seed % 2 === 1) !== alternate;
  stamp(wings ? 'wing' : 'tail', 8, 25, accent, wings);
  if (seed % 3) stamp('ear', alternate ? 14 : 16, 11, main, true);
  else stamp('heart', 23, 12, accent);
  stamp('body', 23, 24, main);
  stamp('eye', 23, 21, 7);
  draw(s, { tool: 'heart', width: 0, color: accent, mirror: false }, { x: 23, y: 29 });
  return s;
}
