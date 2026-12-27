import * as T from 'three';
import { Parts, gold, ink, milk } from '../yard/toys';
import type { Sketch } from './sketch';

// Inflate the painted regions from both sides. A chamfer distance field
// gives thick cushions in the middle and a rounded edge on every contour,
// including holes, individual brush marks and disconnected dots.
function inflate({ width, height, pixels, colors }: Sketch) {
  const stride = width + 1;
  const distance = new Float32Array(stride * (height + 1));
  const painted = (x: number, y: number) => x >= 0 && x < width && y >= 0 && y < height && pixels[y * width + x] > 0;
  let left = width, right = 0, top = height, bottom = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!painted(x, y)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y + 1);
      if (painted(x - 1, y) && painted(x, y - 1) && painted(x - 1, y - 1)) distance[y * stride + x] = width + height;
    }
  }
  // A blank frame can occur in an old replay. Keep the rig at the origin
  // rather than deriving a negative height from the absent bounds.
  if (!bottom) left = right = top = 0;
  for (const dir of [1, -1]) {
    for (let k = 0; k < distance.length; k++) {
      const i = dir === 1 ? k : distance.length - k - 1;
      if (!distance[i]) continue;
      const up = i - dir * stride;
      distance[i] = Math.min(distance[i], distance[i - dir] + 1, distance[up] + 1,
        distance[up + 1] + Math.SQRT2, distance[up - 1] + Math.SQRT2);
    }
  }
  const w = right - left, h = bottom - top;
  const dx = Math.min(1.95 / Math.max(1, w), 1.53 / Math.max(1, h));
  const cx = (right + left) / 2;
  const depth = (i: number) => .071 + .384 * Math.sqrt(1 - Math.exp(-(distance[i] || 0) * dx * 4.1));
  const positions: number[] = [], normals: number[] = [], tints: number[] = [], indices: number[] = [];
  const palette = colors.map(c => new T.Color(c));
  const normal = new T.Vector3();
  // Share shape normals across neighbouring cells but retain sharp paint
  // boundaries. One draw call, even for four thousand multicolour faces.
  function vertex(i: number, side: number, tint: T.Color, nx = 0, ny = 0) {
    const x = i % stride, y = Math.floor(i / stride);
    const a = +painted(x - 1, y - 1), b = +painted(x, y - 1);
    const c = +painted(x, y), d = +painted(x - 1, y);
    const sx = b + c - a - d, sy = c + d - a - b;
    const round = a + b + c + d === 1 ? .21 : 0;
    positions.push((x + round * sx - cx) * dx, (bottom - y - round * sy) * dx + .28, side * depth(i));
    if (nx || ny) normal.set(nx, ny, side * .24);
    else if (!distance[i]) normal.set(-sx * .58, sy * .58, side);
    else normal.set(depth(i - 1) - depth(i + 1), depth(i + stride) - depth(i - stride), side * dx * 2);
    normal.normalize();
    normals.push(normal.x, normal.y, normal.z);
    tints.push(tint.r, tint.g, tint.b);
  }
  function quad() {
    const n = positions.length / 3;
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  function edge(a: number, b: number, c: T.Color, nx: number, ny: number) {
    quad();
    vertex(a, 1, c, nx, ny);
    vertex(a, -1, c, nx, ny);
    vertex(b, -1, c, nx, ny);
    vertex(b, 1, c, nx, ny);
  }
  let crown = left, sole = left;
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      if (!painted(x, y)) continue;
      if (y === top && (!painted(crown, y) || Math.abs(x - cx) < Math.abs(crown - cx))) crown = x;
      if (y === bottom - 1 && (!painted(sole, y) || Math.abs(x - cx) < Math.abs(sole - cx))) sole = x;
      const color = palette[pixels[y * width + x]];
      const a = y * stride + x, b = a + stride, c = b + 1, d = a + 1;
      quad();
      for (const i of [a, b, c, d]) vertex(i, 1, color);
      quad();
      for (const i of [d, c, b, a]) vertex(i, -1, color);
      if (!painted(x - 1, y)) edge(a, b, color, -1, 0);
      if (!painted(x, y + 1)) edge(b, c, color, 0, -1);
      if (!painted(x + 1, y)) edge(c, d, color, 1, 0);
      if (!painted(x, y - 1)) edge(d, a, color, 0, 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  geometry.setIndex(indices);
  return { geometry, height: .28 + h * dx, crown: (crown + .5 - cx) * dx, sole: (sole + .5 - cx) * dx };
}

// Pure model with a caller-provided clock. The cinema can use the exact same
// rig without touching the player's collection, physics, effects or sound.
export function makeDrawing(sketch: Sketch) {
  const group = new T.Group(), body = new T.Group();
  const inflated = inflate(sketch);
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  const clay = new T.Mesh(inflated.geometry, paint);
  clay.castShadow = true;
  body.add(clay);
  group.add(body);
  // If the artist already supplied eyes, don't paint over them. Otherwise
  // give even a one-stroke squiggle a curious pair of blinking periscope eyes.
  const hasEyes = sketch.pixels.includes(8);
  const accessories = new Parts();
  const foot = new Parts();
  foot.oval(ink, [0, .13, 0], [.222, .135, .28]);
  foot.oval(milk, [0, .19, .145], [.197, .108, .162]);
  const boot = foot.merge();
  const feet = [-1, 1].map(side => {
    const shoe = new T.Mesh(boot, paint);
    shoe.position.x = side * .235 + inflated.sole * .62;
    shoe.castShadow = true;
    group.add(shoe);
    return shoe;
  });
  accessories.rod(ink, [inflated.sole, .31, 0], [inflated.sole * .62, .207, 0], .087);
  accessories.rod(ink, [feet[0].position.x, .2, 0], [feet[1].position.x, .2, 0], .073);
  const head = inflated.height;
  const eyeParts = new Parts();
  if (!hasEyes) for (const d of [-1, 1]) {
    accessories.rod(ink, [inflated.crown, head - .04, 0], [inflated.crown + .16 * d, head + .125, .04], .044);
    eyeParts.oval('#ffffff', [.16 * d, 0, 0], [.157, .184, .163]);
    eyeParts.oval(ink, [.16 * d, -.016, .128], [.084, .108, .063]);
    eyeParts.oval('#ffffff', [.16 * d - .027, .025, .186], [.031, .031, .022], 6);
  }
  const eyes = hasEyes ? null : new T.Mesh(eyeParts.merge(), paint);
  if (eyes) {
    eyes.position.set(inflated.crown, head + .13, .04);
    body.add(eyes);
  }
  const pin = inflated.crown + (inflated.crown > 0 ? -.32 : .32);
  accessories.rod(gold, [inflated.crown, head - .03, -.03], [pin, head + .23, -.03], .028);
  const trim = accessories.merge();
  body.add(new T.Mesh(trim, paint));
  const shine = new T.MeshStandardMaterial({ color: '#ffcb2a', emissive: '#ffdc56' });
  const jewel = new T.Mesh(new T.OctahedronGeometry(.15), shine);
  jewel.position.set(pin, head + .25, -.03);
  body.add(jewel);
  const glow = new T.MeshBasicMaterial({ color: '#fff090', transparent: true, depthWrite: false });
  const halo = new T.Mesh(new T.SphereGeometry(.26, 10, 7), glow);
  jewel.add(halo);
  function animate(t: number, walk = 0, light = 0, dancing = false) {
    const wave = Math.sin(t * (dancing ? 12 : 9));
    const motion = dancing ? 1 : walk;
    body.rotation.z = wave * (.035 + motion * (dancing ? .28 : .09));
    body.rotation.y = dancing ? Math.sin(t * 7) * .54 : 0;
    body.position.y = Math.abs(wave) * motion * (dancing ? .28 : .085);
    body.scale.y = 1 + .024 * Math.sin(t * 3);
    feet.forEach((f, i) => {
      const stride = (i ? wave : -wave) * motion;
      f.position.y = Math.max(0, stride) * .16;
      f.position.z = stride * .15;
      f.rotation.x = stride * .34;
    });
    if (eyes) eyes.scale.y = Math.max(.09, Math.min(1, (1 - Math.cos(t * 2.03)) * 56));
    jewel.rotation.y = t * 3;
    shine.emissiveIntensity = .22 + 1.6 * light;
    halo.visible = light > .05;
    glow.opacity = light * (.28 + Math.sin(t * 5) * .09);
    paint.emissive.setRGB(light * .066, light * .046, light * .066);
  }
  animate(1);
  return {
    group, animate,
    dispose() {
      for (const g of [inflated.geometry, trim, boot, eyes?.geometry, jewel.geometry, halo.geometry]) g?.dispose();
      paint.dispose();
      shine.dispose();
      glow.dispose();
    }
  };
}
