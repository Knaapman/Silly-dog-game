import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useGameFrame } from '../clock';
import { ISLANDS } from './journey';

const TAU = Math.PI * 2;
const cream = '#fff6d5',
  wood = '#975039',
  red = '#f4423e',
  gold = '#ffb500',
  navy = '#193761';
const colors = [red, gold, '#18b7c1', '#ff659b', '#8e60e7'];
const terrain = [
  ['#b2e852', '#69c846', '#f9d483', '#e4af60', '#388e53'],
  ['#fff0ab', '#f9c977', '#fff6cc', '#ffc569', '#dda858'],
  ['#ffffff', '#b6e4ff', '#d2f7ff', '#91d2fa', '#81bfed']
];

// One draw per solid shape, including hundreds of little leaves, petals and fence posts.
function landscape(index: number) {
  let seed = 891 + index;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const [light, dark, trail, trim, shade] = terrain[index];
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1536;
  const c = canvas.getContext('2d')!;
  c.translate(768, 768);
  c.scale(53, 53);
  const grad = c.createRadialGradient(0, 0, 2, 0, 0, 14);
  grad.addColorStop(0, light);
  grad.addColorStop(1, dark);
  c.fillStyle = grad;
  c.fillRect(-15, -15, 30, 30);
  function spot(x: number, z: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, z, w, h, 0, 0, TAU);
    c.fill();
  }
  for (let i = 0; i < 145; i++) spot(rand() * 28 - 14, rand() * 28 - 14, rand() * 2, rand() * 1.3, (i % 2 ? light : dark) + '55');
  const { stops, pad } = ISLANDS[index];
  c.lineJoin = c.lineCap = 'round';
  for (const [width, color] of [
    [2.55, trim],
    [2.35, trail]
  ] as const) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(-2, 14);
    c.bezierCurveTo(2, 10, 0, 8, ...stops[0]);
    c.bezierCurveTo(stops[1][0] * 0.55, stops[0][1], stops[1][0], stops[1][1] + 2.5, ...stops[1]);
    c.bezierCurveTo(stops[1][0], stops[1][1] - 3, stops[2][0] - 2, stops[2][1], ...stops[2]);
    c.quadraticCurveTo(pad[0], stops[2][1], ...pad);
    c.bezierCurveTo(pad[0], pad[1] + 4, 2, 5, ...stops[0]);
    c.stroke();
  }
  for (let i = 0; i < 4200; i++) {
    const s = 0.012 + rand() ** 3 * 0.095;
    spot(rand() * 28 - 14, rand() * 28 - 14, s, s * 0.62, i % 3 ? '#ffffff38' : '#72552212');
  }
  function shadow(x: number, z: number, r: number) {
    const g = c.createRadialGradient(x, z, 0, x, z, r);
    g.addColorStop(0, '#30204966');
    g.addColorStop(1, '#30204900');
    c.fillStyle = g;
    c.fillRect(x - r, z - r, 2 * r, 2 * r);
  }

  const geo = {
    ball: new T.SphereGeometry(1, 12, 9),
    bud: new T.SphereGeometry(1, 6, 4),
    box: new RoundedBoxGeometry(1, 1, 1, 2, 0.13),
    trunk: new T.CylinderGeometry(0.78, 1, 1, 24),
    pillar: new T.CylinderGeometry(1, 1, 1, 24),
    cone: new T.CylinderGeometry(0.06, 1, 1, 20)
  };
  type Shape = keyof typeof geo;
  const groups = new Map<Shape, [T.Matrix4, T.Color][]>();
  const obj = new T.Object3D();
  function add(shape: Shape, color: string, x: number, y: number, z: number, w: number, h: number, d: number, rz = 0, ry = 0, rx = 0) {
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz, 'YXZ');
    obj.updateMatrix();
    if (!groups.has(shape)) groups.set(shape, []);
    groups.get(shape)!.push([obj.matrix.clone(), new T.Color(color)]);
  }
  function clump(x: number, z: number, s: number) {
    shadow(x, z, 1.3 * s);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      add(
        'ball',
        index === 2 ? (i % 2 ? '#c1e6ff' : '#fcffff') : ['#127f61', '#52bd44', '#2aa958', '#9cdb39', '#2da452'][i],
        x + Math.sin(a) * s * 0.42,
        0.12 * s,
        z + Math.cos(a) * s * 0.42,
        0.55 * s,
        (0.32 + rand() * 0.54) * s,
        0.52 * s
      );
    }
  }
  function tree(x: number, z: number, s: number) {
    shadow(x, z, 2.4 * s);
    add('trunk', wood, x, 1.34 * s, z, 0.29 * s, 2.75 * s, 0.29 * s);
    if (index === 0) {
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4;
        const r = j === 6 ? 0 : 0.82 * s;
        add(
          'ball',
          ['#17954c', '#48c143', '#5ac937', '#1f9f4b', '#73ce37', '#48b736', '#9ade39'][j],
          x + Math.sin(a) * r,
          (j === 6 ? 3.9 : 2.55 + j * 0.12) * s,
          z + Math.cos(a) * r,
          1.12 * s,
          1.24 * s,
          1.16 * s
        );
      }
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4;
        add(
          'ball',
          j % 3 ? '#ff3539' : '#ff943b',
          x + Math.sin(a) * 1.84 * s,
          (2.43 + rand()) * s,
          z + Math.cos(a) * 1.84 * s,
          0.21 * s,
          0.23 * s,
          0.21 * s
        );
      }
    } else if (index === 1) {
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4;
        add(
          'ball',
          j % 2 ? '#15a85d' : '#80d738',
          x + Math.sin(a) * 1.2 * s,
          2.75 * s,
          z + Math.cos(a) * 1.2 * s,
          0.56 * s,
          0.2 * s,
          1.64 * s,
          0,
          a,
          j % 2 ? 0.34 : -0.22
        );
        if (j < 3) add('ball', wood, x + Math.sin(a) * 0.4 * s, 2.42 * s, z + Math.cos(a) * 0.4 * s, 0.32 * s, 0.36 * s, 0.32 * s);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const r = (1.68 - j * 0.35) * s;
        add('cone', '#187b82', x, (1.9 + j * 1.1) * s, z, r, 2.48 * s, r);
        add('cone', '#f9ffff', x, (2.15 + j * 1.1) * s, z, r * 0.95, 2.18 * s, r * 0.95);
      }
    }
    clump(x + 0.38 * s, z + 0.3 * s, s);
  }
  for (let i = 0; i < 34; i++) {
    const a = (TAU * i) / 34;
    const x = Math.sin(a) * 12.6,
      z = Math.cos(a) * 12.6;
    if (z < -9 && Math.abs(x) < 4) continue;
    if (i % 3 === 0 && z < 4) tree(x, z, 0.8 + rand() * 0.56);
    else if (z < 9 || i % 2) clump(x, z, 0.38 + rand() * 0.68);
    if (index !== 1 && z < 7) {
      add('box', cream, x, 0.51, z, 0.25, 1.16, 0.25, 0, a);
      for (const h of [0.35, 0.82])
        add(
          'box',
          index === 2 ? '#af6841' : '#fff1c5',
          Math.sin(a + 0.093) * 12.52,
          h,
          Math.cos(a + 0.093) * 12.52,
          2.46,
          0.16,
          0.13,
          0,
          a + 0.093
        );
    }
  }
  for (let i = 0; i < 104; i++) {
    const a = rand() * TAU,
      r = 6 + rand() * 6.2,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    if (Math.abs(x) < 2 || (Math.abs(x) < 7.5 && z < 4)) continue;
    const s = 0.1 + rand() * 0.12;
    shadow(x, z, 2 * s);
    if (index === 0) {
      for (let j = 0; j < 3; j++) add('bud', '#4eb743', x + 0.14 * j - 0.14, s, z, 0.055, s * 1.4, 0.05, 0.6 - j * 0.6);
      if (i % 3 === 0) continue;
      for (let j = 0; j < 5; j++)
        add(
          'bud',
          [cream, '#ff70a9', '#fffbea', '#ffc32a'][i % 4],
          x + Math.sin((j * TAU) / 5) * s,
          s * 2.2 + Math.cos((j * TAU) / 5) * s,
          z,
          0.72 * s,
          0.72 * s,
          0.6 * s
        );
      add('bud', gold, x, s * 2.2, z + 0.07, s * 0.7, s * 0.7, s * 0.7);
    } else add('bud', index === 1 ? ['#ff875a', cream, '#ffc68c'][i % 3] : '#ffffff', x, 0.03, z, s * 1.3, s * 0.8, s);
  }

  // Landmarks stay on the far shore, outside the path of a close following camera.
  const tower = (x: number, z: number, s: number, roof: string) => {
    shadow(x, z, 3 * s);
    add('trunk', cream, x, 2 * s, z, 1.83 * s, 4 * s, 1.83 * s);
    for (const h of [0.25, 3.8]) add('pillar', wood, x, h * s, z, (h < 1 ? 1.9 : 1.55) * s, 0.34 * s, (h < 1 ? 1.9 : 1.55) * s);
    add('cone', roof, x, 5.2 * s, z, 2.03 * s, 2.56 * s, 2.03 * s);
    add('ball', gold, x, 6.45 * s, z, 0.24 * s, 0.24 * s, 0.24 * s);
    add('box', wood, x, 0.78 * s, z + 1.79 * s, 1.16 * s, 1.64 * s, 0.2 * s);
    add('ball', wood, x, 1.53 * s, z + 1.75 * s, 0.57 * s, 0.57 * s, 0.18 * s);
    add('ball', gold, x + 0.34 * s, 0.91 * s, z + 1.91 * s, 0.09 * s, 0.09 * s, 0.09 * s);
    for (const k of [-1, 1]) {
      add('box', navy, x + k * s, 2.5 * s, z + 1.31 * s, 0.52 * s, 0.78 * s, 0.21 * s, 0, k * 0.61);
      add('box', gold, x + k * s, 2.5 * s, z + 1.37 * s, 0.35 * s, 0.55 * s, 0.2 * s, 0, k * 0.61);
    }
  };
  if (index === 1) {
    for (let i = 0; i < 5; i++) {
      const r = 1.56 - i * 0.14;
      add('trunk', i % 2 ? cream : red, 0, 0.7 + i * 1.4, -11.5, r, 1.56, r);
    }
    for (const h of [6.8, 8.35]) add('pillar', navy, 0, h, -11.5, 1.42, 0.26, 1.42);
    add('pillar', gold, 0, 7.6, -11.5, 0.97, 1.4, 0.97);
    add('cone', red, 0, 9, -11.5, 1.55, 1.3, 1.55);
    for (let i = 0; i < 6; i++) add('pillar', navy, Math.sin((i * TAU) / 6), 7.6, Math.cos((i * TAU) / 6) - 11.5, 0.08, 1.52, 0.08);
    for (const k of [-1, 1]) {
      const x = k * 8.3;
      add('pillar', wood, x, 1.26, -5, 0.06, 2.5, 0.06);
      for (let j = 0; j < 12; j++)
        add(
          'ball',
          j % 2 ? cream : k > 0 ? red : '#23b6d2',
          x + Math.sin((j * TAU) / 12) * 0.84,
          2.39,
          -5 + Math.cos((j * TAU) / 12) * 0.84,
          0.5,
          0.22,
          1.13,
          0,
          (j * TAU) / 12,
          0.32
        );
      add('box', cream, x, 0.045, -4.4, 1.32, 0.075, 2.6);
      for (let j = 0; j < 4; j++) add('box', k > 0 ? red : '#23b6d2', x, 0.09, -5.4 + j * 0.62, 1.29, 0.025, 0.28);
    }
  } else {
    tower(0, -11.35, 1, index === 0 ? red : '#6373ed');
    if (index === 2) {
      for (const k of [-1, 1]) {
        tower(k * 3.23, -10.65, 0.76, '#ad61e5');
        add('box', '#d6f6ff', k * 1.65, 1.6, -11.2, 3.3, 3.2, 1.2);
      }
    }
  }
  for (let i = 0; i < 23; i++) {
    const x = i * 0.8 - 8.8,
      y = 3.12 + x * x * 0.019,
      z = -8.9;
    if (Math.abs(x) < 2.6) continue;
    add('box', wood, x, y, z, 0.91, 0.04, 0.05, 0.038 * x);
    add('cone', colors[i % 5], x, y - 0.3, z, 0.3, 0.63, 0.12, Math.PI + 0.038 * x);
  }
  for (const k of [-1, 1]) add('pillar', wood, k * 9.1, 2.42, -8.9, 0.08, 4.84, 0.08);

  // Distant islets, ripples and soft cloud banks.
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      r = 22 + rand() * 17,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    const h = 2 + rand() * 5;
    add('ball', index === 2 ? '#82add8' : '#51bd9c', x, -1, z, 4.5, h, 4.5);
    add('ball', index === 2 ? '#ffffff' : '#99de59', x, h * 0.5 - 1, z, 4.1, h * 0.54, 4.1);
    if (z < 0) for (let j = 0; j < 4; j++) add('ball', '#ffffff', x + j * 2, 6 + 2 * Math.sin(a), z, 2.7, j === 1 ? 2 : 1, 1.2);
  }
  for (let i = 0; i < 220; i++) {
    const a = rand() * TAU,
      r = 14.75 + rand() * 13;
    add('bud', '#b8fcfe', Math.sin(a) * r, -0.77, Math.cos(a) * r, 0.19 + rand() * 0.8, 0.018, 0.05);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const meshes = [...groups].map(([shape, items]) => {
    const mesh = new T.InstancedMesh(geo[shape], new T.MeshLambertMaterial(), items.length);
    items.forEach(([matrix, col], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, col);
    });
    mesh.receiveShadow = true;
    mesh.castShadow = shape !== 'bud';
    return mesh;
  });
  return {
    texture,
    meshes,
    shade,
    dispose() {
      texture.dispose();
      for (const m of meshes) {
        m.dispose();
        m.material.dispose();
      }
      Object.values(geo).forEach((g) => g.dispose());
    }
  };
}

function Windmill() {
  const ref = useRef<T.Group>(null);
  useGameFrame((_, dt) => {
    if (ref.current) ref.current.rotation.z -= dt * 0.49;
  });
  return (
    <group ref={ref} position={[0, 4.35, -9.26]}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} rotation-z={(i * Math.PI) / 2}>
          <mesh position={[0, 1.5, 0]} castShadow>
            <boxGeometry args={[0.14, 3, 0.14]} />
            <meshLambertMaterial color={wood} />
          </mesh>
          <mesh position={[0.37, 1.99, 0]} castShadow>
            <boxGeometry args={[0.68, 1.98, 0.12]} />
            <meshLambertMaterial color={cream} />
          </mesh>
          {[1.22, 2.7].map((y) => (
            <mesh key={y} position={[0.37, y, 0.07]}>
              <boxGeometry args={[0.68, 0.22, 0.04]} />
              <meshLambertMaterial color={red} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh>
        <sphereGeometry args={[0.45, 16, 12]} />
        <meshLambertMaterial color={gold} />
      </mesh>
    </group>
  );
}

export function Scenery({ index }: { index: number }) {
  const scenery = useMemo(() => landscape(index), [index]);
  useEffect(() => () => scenery.dispose(), [scenery]);
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[14.49, 96]} />
        <meshLambertMaterial map={scenery.texture} />
      </mesh>
      <mesh position-y={-0.52}>
        <cylinderGeometry args={[14.48, 14.84, 1, 96]} />
        <meshLambertMaterial color={scenery.shade} />
      </mesh>
      <mesh position-y={-0.81} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[70, 96]} />
        <meshLambertMaterial color="#37cedf" />
      </mesh>
      {scenery.meshes.map((m) => (
        <primitive key={m.uuid} object={m} />
      ))}
      {index === 0 && <Windmill />}
    </>
  );
}
