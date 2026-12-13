import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Point = [number, number, number];
type Paint = string | ((x: number, y: number, z: number) => string | T.Color);
const tau = 2 * Math.PI;

// Each independently moving piece has a single vertex-coloured mesh. The pattern is
// painted on its surface, so stripes, socks and patches wrap around without seams.
export class Sculpt {
  // At normal play distance on low graphics, small features only cover a few pixels.
  constructor(private readonly compact = false) {}

  private parts: T.BufferGeometry[] = [];

  private add(geo: T.BufferGeometry, color: Paint) {
    const p = geo.getAttribute('position');
    const colors = new Float32Array(p.count * 3);
    const c = new T.Color();
    if (typeof color === 'string') c.set(color);
    for (let i = 0; i < p.count; i++) {
      if (typeof color === 'function') c.set(color(p.getX(i), p.getY(i), p.getZ(i)));
      c.toArray(colors, 3 * i);
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3));
    this.parts.push(geo);
  }

  oval(color: Paint, at: Point, radii: Point, tilt: Point = [0, 0, 0], segments = 16, cheeks = 0) {
    if (this.compact) segments = Math.max(8, Math.round(segments * 0.53));
    const g = new T.SphereGeometry(1, segments, Math.max(this.compact ? 5 : 7, Math.round(segments * 0.68)));
    if (cheeks) {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i);
        const bulge = 1 + cheeks * (0.23 - y) * Math.exp(-((y + 0.32) ** 2) * 2);
        p.setXYZ(i, p.getX(i) * bulge, y, p.getZ(i) * bulge);
      }
    }
    g.scale(...radii);
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...tilt)));
    g.translate(...at);
    if (cheeks) g.computeVertexNormals();
    this.add(g, color);
  }

  // A tapered sweep along a curved spine. Carry the cross-section with the curve
  // instead of letting the frame flip at an inflection point.
  sweep(color: Paint, points: Point[], widths: number[], depth = 1, axis: Point = [0, 0, 1], sides = 12) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    if (this.compact) sides = Math.max(7, Math.round(sides * 0.6));
    const n = (points.length - 1) * (this.compact ? 3 : 5);
    const pos: number[] = [],
      indices: number[] = [];
    const up = new T.Vector3(...axis).normalize();
    const right = new T.Vector3();
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        center = path.getPoint(u),
        dir = path.getTangent(u);
      if (Math.abs(up.dot(dir)) > 0.999) up.set(0, 1, 0);
      right.crossVectors(dir, up).normalize();
      up.crossVectors(right, dir).normalize();
      const f = u * (widths.length - 1),
        k = Math.min(widths.length - 2, Math.floor(f));
      const radius = T.MathUtils.lerp(widths[k], widths[k + 1], f - k);
      for (let j = 0; j < sides; j++) {
        const a = (tau * j) / sides;
        const v = center
          .clone()
          .addScaledVector(right, Math.cos(a) * radius)
          .addScaledVector(up, Math.sin(a) * radius * depth);
        pos.push(v.x, v.y, v.z);
        if (i > 0) {
          const a0 = (i - 1) * sides + j,
            b0 = (i - 1) * sides + ((j + 1) % sides);
          indices.push(a0, a0 + sides, b0, b0, a0 + sides, b0 + sides);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const uv = new T.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2);
    geo.setAttribute('uv', uv);
    geo.setIndex(indices);
    geo.computeVertexNormals();
    this.add(geo, color);
  }

  star(at: Point, r: number) {
    const star = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        d = i % 2 ? r * 0.53 : r;
      const x = Math.sin(a) * d,
        y = Math.cos(a) * d;
      if (i === 0) star.moveTo(x, y);
      else star.lineTo(x, y);
    }
    star.closePath();
    const geo = new T.ExtrudeGeometry(star, { depth: 0.014, bevelThickness: 0.008, bevelSize: 0.009, bevelSegments: 2 });
    geo.setIndex(Array.from({ length: geo.getAttribute('position').count }, (_, i) => i));
    geo.translate(...at);
    this.add(geo, (_, y, z) => (z > at[2] + 0.021 ? (y > at[1] ? '#ffeb57' : '#ffc01c') : '#e28509'));
  }

  finish() {
    const merged = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return merged;
  }
}

// A gentle warm rim on the pile, with very fine, object-space grain. The lighting
// still comes from the park, including its party colours and shadow map.
export const plush = new T.MeshLambertMaterial({ vertexColors: true });
plush.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 toyLocal;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n toyLocal = position;');
  shader.fragmentShader =
    'varying vec3 toyLocal;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float facing = max(dot(normalize(vViewPosition), normal),0.0);
    float rim = pow(1.0-min(1.0,facing), 2.4);
    vec3 nWorld = inverseTransformDirection(normal,viewMatrix);
    vec3 grain = fract(floor(toyLocal * vec3(770.,470.,790.)) * vec3(.1031,.1030,.0973));
    grain += dot(grain,grain.yxz+33.33);
    float fleck = fract((grain.x+grain.y)*grain.z);
    outgoingLight *= (0.945 + 0.11*fleck) * (0.87 + 0.15*nWorld.y);
    outgoingLight += diffuseColor.rgb * vec3(.15,.105,.08) +
       rim * (0.55 + 0.45*nWorld.y) * (vec3(.22,.14,.08) + diffuseColor.rgb*.61);
    #include <opaque_fragment>
  `
    );
};
export const satin = new T.MeshPhongMaterial({ vertexColors: true, shininess: 42, specular: '#504044' });
