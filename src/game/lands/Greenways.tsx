import { MeshLambertMaterial, Vector3, DoubleSide } from 'three';
import { players } from '../runtime';
import { gameClock, seededRandom, useGameFrame } from '../clock';
import { useSettings, effectiveQuality } from '../settings';
import { lanes, sidePaths, riverZ } from './park-plan';
import { useEffect, useMemo } from 'react';
import { BufferGeometry, Float32BufferAttribute, Color, CylinderGeometry, SphereGeometry, IcosahedronGeometry } from 'three';
import { zone } from '../worldspace';
import { plants, type Plant } from './landscape';

const leafy = new SphereGeometry(1, 8, 5),
  round = new SphereGeometry(1, 6, 4),
  twig = new CylinderGeometry(0.7, 1, 2, 6),
  bud = new IcosahedronGeometry(1);
const palettes = [
  ['#248d69', '#63c068'],
  ['#398c56', '#a1d853'],
  ['#459a60', '#f8a6ab'],
  ['#489c43', '#8fc74d'],
  ['#378c71', '#59bb8e']
];
// Merge per grove, not across the whole park. Share the prototypes and let
// each split-screen camera discard distant batches independently.
function grove(batch: Plant[]) {
  const v: number[] = [],
    n: number[] = [],
    rgb: number[] = [],
    idx: number[] = [],
    tint = new Color();
  function piece(g: BufferGeometry, col: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    const first = v.length / 3,
      p = g.attributes.position,
      a = g.attributes.normal;
    tint.set(col);
    for (let i = 0; i < p.count; i++) {
      const k = 0.86 + 0.14 * p.getY(i);
      v.push(x + w * p.getX(i), y + h * p.getY(i), z + d * p.getZ(i));
      n.push(a.getX(i), a.getY(i), a.getZ(i));
      rgb.push(k * tint.r, k * tint.g, k * tint.b);
    }
    if (g.index) for (const j of g.index.array) idx.push(j + first);
    else for (let j = 0; j < p.count; j++) idx.push(j + first);
  }
  for (const { x, z, size: r, hue, tree, snow } of batch) {
    const [shade, leaf] = palettes[hue];
    if (tree) {
      piece(twig, '#ac6542', x, 1.51 * r, z, 0.4 * r, 1.54 * r, 0.4 * r);
      piece(leafy, snow ? '#428a89' : shade, x, 3.8 * r, z, 2.1 * r, 2.4 * r, 2.08 * r);
      piece(leafy, snow ? '#e7ffff' : leaf, x + 0.25 * r, 5.1 * r, z - 0.18 * r, 1.75 * r, 1.62 * r, 1.7 * r);
      piece(round, snow ? '#a2e8eb' : leaf, x - 1.3 * r, 3.6 * r, z + 0.6 * r, 1.26 * r, 1.28 * r, 1.24 * r);
    }
    piece(round, snow ? '#c3edf6' : shade, x, 0.32 * r, z, r, 0.79 * r, r);
    piece(round, snow ? '#f4fcff' : '#a7d34e', x + 0.81 * r, 0.25 * r, z + 0.24 * r, 0.68 * r, 0.62 * r, 0.65 * r);
    for (let i = 0; i < 4; i++) {
      const u = x + (i - 0.75) * 0.59 * r,
        a = z + (i % 2 ? 0.91 : 1.2) * r;
      piece(bud, ['#ff7381', '#ffbc39', '#f9fbde', '#fff6eb', '#e6a3ff'][hue], u, 0.32 * r, a, 0.21 * r, 0.2 * r, 0.21 * r);
    }
  }
  const g = new BufferGeometry();
  for (const [a, b] of Object.entries({ position: v, normal: n, color: rgb })) g.setAttribute(a, new Float32BufferAttribute(b, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

// Only thin out the leaves between the lens and a child. Do it per fragment
// in the current camera, so the other half of a split stays untouched.
function canopy() {
  const m = new MeshLambertMaterial({ vertexColors: true });
  const children = Array.from({ length: 4 }, () => new Vector3());
  const count = { value: 0 },
    time = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.kids = { value: children };
    shader.uniforms.countKids = count;
    shader.uniforms.breeze = time;
    shader.vertexShader =
      'varying vec3 parkPos;uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     transformed.x+=.095*smoothstep(2.,6.,position.y)*sin(breeze*1.35+.86*position.x+position.z*.48);
     parkPos=(modelMatrix*vec4(transformed,1.)).xyz;`
      );
    shader.fragmentShader =
      'varying vec3 parkPos;uniform int countKids;uniform vec3 kids[4];\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
    #include <clipping_planes_fragment>
    for(int i=0;i<4;i++){
      if(i>=countKids)break;
      vec3 ray=kids[i]-cameraPosition;
      float f=dot(parkPos-cameraPosition,ray)/max(dot(ray,ray),.01);
      if(f<=.0||f>1.015)continue;
      float r=distance(parkPos,cameraPosition+f*ray);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      if(grain<.95*(1.-smoothstep(.85,1.8,r)))discard;
    }`
      );
  };
  return { m, count, children, time };
}

// One group of sunlit grass blades along the outer edges of the paths.
function meadow() {
  const rand = seededRandom(21189),
    p: number[] = [],
    c: number[] = [],
    tint = new Color();
  const geo = new BufferGeometry();
  for (const path of [...lanes, ...sidePaths]) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i],
        dx = x - path[i - 1][0],
        dz = z - path[i - 1][1],
        d = Math.hypot(dx, dz);
      if (d < 0.1 || Math.abs(z - riverZ(x)) < 6 || (Math.abs(x) < 32 && Math.abs(z) < 40)) continue;
      if ((z < -61 && x < 56) || (x > 76 && Math.abs(z) < 41) || (z > 70 && x < 50)) continue;
      const r = (rand() > 0.5 ? 1 : -1) * ((lanes.includes(path) ? 3 : 2.48) + rand() * 2.9);
      const u = x + (r * dz) / d,
        v = z - (r * dx) / d;
      for (let j = 0; j < 7; j++) {
        const a = u + rand() - 0.5,
          b = v + rand() - 0.5,
          l = 0.17 + rand() * 0.28;
        p.push(a - 0.07, -0.04, b, a + 0.07, -0.04, b, a + rand() * 0.24 - 0.12, l, b - 0.07);
        tint.set(j % 3 ? '#5ea949' : '#90c142');
        c.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b, tint.r + 0.2, tint.g + 0.29, tint.b + 0.06);
      }
    }
  }
  geo.setAttribute('position', new Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new Float32BufferAttribute(c, 3));
  return geo;
}
function Grass() {
  const geo = useMemo(meadow, []);
  const t = useMemo(() => ({ value: 0 }), []);
  useGameFrame(() => {
    t.value = gameClock.time;
  });
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial
        side={DoubleSide}
        vertexColors
        onBeforeCompile={(shader) => {
          shader.uniforms.clock = t;
          shader.vertexShader =
            'uniform float clock;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              `
   #include <begin_vertex>
   transformed.x+=position.y*.29*sin(clock*2.9+.71*position.x+.84*position.z);`
            );
        }}
      />
    </mesh>
  );
}
export function Greenways({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const canopyView = useMemo(canopy, []);
  const ultra = useSettings(effectiveQuality) === 'ultra';
  useGameFrame(() => {
    const { children, count, time } = canopyView;
    count.value = 0;
    for (const kid of players.values()) if (!kid.bot && !kid.asleep && count.value < 4) children[count.value++].copy(kid.position);
    time.value = gameClock.time;
  });
  useEffect(() => () => canopyView.m.dispose(), [canopyView]);
  const groups = useMemo(() => {
    const cells = new Map<string, Plant[]>();
    for (const p of plants) {
      const id = Math.floor(p.x / 44) + ',' + Math.floor(p.z / 44);
      if (!cells.has(id)) cells.set(id, []);
      cells.get(id)!.push(p);
    }
    return Array.from(cells.values(), grove);
  }, []);
  useEffect(() => () => groups.forEach((g) => g.dispose()), [groups]);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      {ultra && <Grass />}
      {groups.map((g, i) => (
        <mesh key={i} geometry={g} material={canopyView.m} />
      ))}
    </group>
  );
}
