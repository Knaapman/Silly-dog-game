import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { adventures } from './state';
import { Model } from '../village/market-models';

const navy = '#283267',
  gold = '#ffbf4a',
  cream = '#fff4cf',
  aqua = '#51e1e4';
const colors = adventures.map((a) => a.hue);
const tau = Math.PI * 2;

function paint(width: number, height: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d')!);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// Map the four enamel trails directly onto the marble. The pale chevrons
// lead from the landing compass to the corresponding portal even without colour.
function mosaic() {
  return paint(1536, 1024, (c) => {
    c.scale(1536 / 36, 1024 / 24);
    c.translate(18, 10);
    c.lineJoin = c.lineCap = 'round';
    c.fillStyle = '#d1e6f4';
    c.fillRect(-18, -10, 36, 24);
    for (let x = -18; x < 18; x += 2)
      for (let z = -10; z < 14; z += 2) {
        c.fillStyle = (x + z) % 4 ? '#f3f9ff' : '#e8f4fc';
        c.beginPath();
        c.roundRect(x + 0.02, z + 0.02, 1.96, 1.96, 0.1);
        c.fill();
      }
    function disk(r: number, hue: string) {
      c.fillStyle = hue;
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.fill();
    }
    c.strokeStyle = '#edb76b';
    c.lineWidth = 0.14;
    c.beginPath();
    c.roundRect(-17.4, -9.4, 34.8, 22.8, 1.4);
    c.stroke();
    c.translate(0, 6);
    colors.forEach((color, i) => {
      const x = i * 8 - 12;
      const trail = new T.CubicBezierCurve(new T.Vector2(), new T.Vector2(x * 0.6, -3.2), new T.Vector2(x, -6.8), new T.Vector2(x, -12));
      c.beginPath();
      for (const p of trail.getPoints(48)) c.lineTo(p.x, p.y);
      for (const [width, tint] of [
        [2.03, gold],
        [1.87, cream],
        [1.6, color]
      ] as const) {
        c.lineWidth = width;
        c.strokeStyle = tint;
        c.stroke();
      }
      const n = Math.round(trail.getLength() / 2.3);
      for (let k = 2; k < n; k++) {
        const p = trail.getPointAt(k / n);
        c.save();
        c.translate(p.x, p.y);
        c.rotate(trail.getTangentAt(k / n).angle() + Math.PI / 2);
        c.strokeStyle = '#fffdf8';
        c.lineWidth = 0.16;
        c.beginPath();
        c.moveTo(-0.4, 0.12);
        c.lineTo(0, -0.18);
        c.lineTo(0.4, 0.12);
        c.stroke();
        c.restore();
      }
    });
    disk(2.42, gold);
    disk(2.28, navy);
    disk(2.08, cream);
    disk(1.95, '#79dce0');
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 1.31 : 1.86;
      for (const s of [-1, 1]) {
        c.fillStyle = s < 0 ? cream : gold;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -r);
        c.lineTo(s * 0.35, -0.65);
        c.fill();
      }
      c.rotate(tau / 8);
    }
    disk(0.57, navy);
    disk(0.42, gold);
  });
}

function haven() {
  const m = new Model();
  m.box(navy, [0, -0.87, 2], [36.2, 1.4, 24.2], 0.65);
  m.box(gold, [0, -0.39, 2], [36.4, 0.31, 24.4], 0.15);
  m.box(cream, [0, -0.18, 2], [36.3, 0.35, 24.3], 0.16);
  function rail(x: number, z: number, dx: number, dz: number, n: number) {
    for (let i = 0; i < n; i++) {
      const u = x + dx * i,
        v = z + dz * i;
      m.rod(navy, [u, 0, v], [u, 1.05, v], 0.17);
      m.rod(gold, [u, 0.92, v], [u, 1.09, v], 0.23);
      m.oval(cream, [u, 1.27, v], [0.23, 0.27, 0.23]);
      m.rod(gold, [u, 0.74, v], [u + dx, 0.74, v + dz], 0.08);
      m.rod('#739dc7', [u, 0.31, v], [u + dx, 0.31, v + dz], 0.055);
    }
  }
  rail(-18, -10, 4, 0, 9);
  rail(18, -10, 0, 4, 6);
  rail(18, 14, -4, 0, 9);
  rail(-18, 14, 0, -4, 6);

  function cloud(x: number, y: number, z: number, r: number) {
    m.oval('#d6e5fc', [x, y, z], [r * 1.4, r * 0.47, r * 0.79]);
    for (let i = -1; i <= 1; i++) {
      m.oval('#fffafa', [x + r * i * 0.78, y + r * 0.24, z], [r * 0.69, r * (i ? 0.51 : 0.86), r * 0.78]);
    }
  }
  for (let i = 0; i < 23; i++) {
    const a = (i * tau) / 23;
    cloud(23 * Math.cos(a), -3.7 + 0.58 * Math.sin(i * 5), 2 + 17 * Math.sin(a), 4.4);
  }
  // Tiny floating gardens at different depths give the plaza a horizon.
  for (const s of [-1, 1]) {
    for (const j of [0, 1, 2]) {
      const x = s * [12, 27, 41][j],
        y = [2, -1, 5][j] + s,
        z = [-46, -23, -8][j];
      cloud(x, y - 5, z, 7);
      m.add('#8c92c8', new T.CylinderGeometry(5.8, 1.8, 6, 10), [x, y - 3, z], [0, 0, 0]);
      m.oval('#74da9a', [x, y, z], [6.2, 1.1, 6.2], undefined, 16);
      for (let i = -2; i <= 2; i++) {
        const h = 2.8 + 1.16 * Math.cos(3 * i + j);
        m.oval(i % 2 ? '#36b2a1' : '#249a98', [x + i * 1.85, y + h, z + (i % 2)], [1.48, h, 1.48]);
      }
    }
    for (let i = 0; i < 12; i++) {
      const z = i * 2 - 9;
      m.oval(i % 2 ? '#43b49f' : '#6ed490', [19 * s, -0.22, z], [1.38, 1.18, 1.56]);
      for (const d of [-1, 1]) {
        m.oval(colors[(i + 1) % 4], [18.6 * s, 0.82, z + d * 0.38], [0.27, 0.28, 0.26]);
        m.oval(cream, [18.43 * s, 0.98, z + d * 0.38], [0.1, 0.11, 0.1]);
      }
    }
  }
  for (const [i, color] of ['#ff8293', '#ffbc68', '#ffed81', '#72e1bb', '#66c4ee', '#afa5ff'].entries()) {
    m.add(color, new T.TorusGeometry(20 - i * 0.52, 0.28, 7, 48, Math.PI), [0, -17.5, -24], [0, 0, 0]);
  }
  cloud(0, -6, -42, 9);
  return m.finish();
}

export function Station() {
  const art = useMemo(haven, []);
  const floor = useMemo(mosaic, []);
  useEffect(() => () => floor.dispose(), [floor]);
  return (
    <group name="Wolkenhaven">
      <mesh geometry={art}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2]} receiveShadow>
        <planeGeometry args={[36, 24]} />
        <meshLambertMaterial map={floor} />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, -0.6, 2]} args={[18, 0.6, 12]} />
        {[-1, 1].map((s) => (
          <CuboidCollider key={'side' + s} position={[18 * s, 1.8, 2]} args={[0.16, 1.8, 12]} />
        ))}
        {[-1, 1].map((s) => (
          <CuboidCollider key={'end' + s} position={[0, 1.8, 2 + 12 * s]} args={[18, 1.8, 0.16]} />
        ))}
      </RigidBody>
    </group>
  );
}

function liftArt(home: boolean) {
  const m = new Model();
  for (const [radius, color, y] of [
    [1.94, navy, 0.02],
    [1.84, gold, 0.04],
    [1.7, aqua, 0.06],
    [1.53, navy, 0.08]
  ] as const) {
    m.add(color, new T.CylinderGeometry(radius, radius, 0.04, 48), [0, y, 0], [0, 0, 0]);
  }
  for (const s of [-1, 1]) {
    // Layered enamel feathers. Leave both approaches open to foot traffic.
    for (let i = 0; i < 3; i++) {
      const x = s * (2.24 - i * 0.12),
        y = 0.84 - 0.24 * i;
      m.oval(cream, [x, y, 0.14 * i], [0.26, 0.97 - i * 0.1, 0.18], [0, 0, -s * (0.82 + i * 0.22)]);
    }
    m.oval(gold, [s * 1.77, 0.39, 0.44], [0.35, 0.35, 0.17]);
    m.oval(aqua, [s * 1.77, 0.39, 0.56], [0.22, 0.22, 0.13]);
    for (const z of [-0.4, 0.4]) {
      m.rod(cream, [s * 0.78, 0.12, z], [0, 0.12, z + (home ? 0.55 : -0.55)], 0.125);
    }
  }
  return m.finish();
}

function liftLabel(home: boolean, next?: number) {
  return paint(640, 144, (c) => {
    for (const [inset, color] of [
      [0, navy],
      [7, gold],
      [14, navy]
    ] as const) {
      c.beginPath();
      c.roundRect(inset, inset, 640 - 2 * inset, 144 - 2 * inset, 72);
      c.fillStyle = color;
      c.fill();
    }
    c.fillStyle = cream;
    c.font = '400 82px "Lilita One",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(next ? '↑ Level ' + next : home ? '← De buurt' : 'Wolkenhaven', 320, 77, 543);
  });
}

function makeHalo() {
  const m = new Model();
  m.add(aqua, new T.TorusGeometry(1.72, 0.026, 5, 48), [0, 0, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    m.add(
      i % 2 ? cream : gold,
      new T.OctahedronGeometry().scale(0.085, 0.19, 0.085),
      [1.72 * Math.cos(a), i % 2 ? 0.34 : 0, 1.72 * Math.sin(a)],
      [0, 0, 0]
    );
  }
  return m.finish();
}

export function Lift({ home, next }: { home: boolean; next?: number }) {
  const art = useMemo(() => liftArt(home), [home]);
  const label = useMemo(() => liftLabel(home, next), [home, next]);
  useEffect(() => () => label.dispose(), [label]);
  const ring = useMemo(makeHalo, []);
  const halo = useRef<T.Mesh>(null);
  useGameFrame(() => {
    if (!halo.current) return;
    const t = gameClock.time;
    halo.current.rotation.y = t * 0.85;
    halo.current.position.y = 0.62 + 0.28 * Math.sin(t * 3);
  });
  return (
    <group name={next ? 'Volgende level ' + next : home ? 'Lift naar de buurt' : 'Lift naar Wolkenhaven'}>
      <mesh geometry={art}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={halo} geometry={ring}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh position={home ? [4.66, 0.16, -1.8] : [0, 3.75, -1.42]} rotation-x={home ? -1.31 : -0.35}>
        <planeGeometry args={[4.54, 1.02]} />
        <meshBasicMaterial transparent alphaTest={0.06} map={label} />
      </mesh>
    </group>
  );
}

export function FinishPads({ level }: { level: number }) {
  if (level === 3) return <Lift home={false} />;
  return (
    <>
      <group position={[-3, 0, 0]} scale={0.88}>
        <Lift home={false} />
      </group>
      <group position={[3, 0, 0]} scale={0.88}>
        <Lift home={false} next={level + 1} />
      </group>
    </>
  );
}

// Keep the painted lane centres aligned with the swept portal hit test.
export function LevelLanes({ count, scores }: { count: number; scores: string }) {
  const map = useMemo(
    () =>
      paint(768, 320, (c) => {
        const w = 768 / count;
        for (let i = 0; i < count; i++) {
          const x = (i + 0.5) * w;
          c.fillStyle = navy;
          c.strokeStyle = i === count - 1 ? aqua : gold;
          c.lineWidth = 10;
          c.beginPath();
          c.roundRect(i * w + 8, 8, w - 16, 304, 55);
          c.fill();
          c.stroke();
          c.fillStyle = cream;
          c.font = '400 183px "Lilita One",sans-serif';
          c.textAlign = 'center';
          c.textBaseline = 'middle';
          c.fillText(String(i + 1), x, 129);
          for (let j = 0; j < 3; j++) {
            c.fillStyle = j < Number(scores[i]) ? gold : '#6677a7';
            c.beginPath();
            for (let n = 0; n < 10; n++) {
              const a = (n * Math.PI) / 5,
                r = n % 2 ? 13 : 29;
              c.lineTo(x + (j - 1) * 60 + r * Math.sin(a), 245 - r * Math.cos(a));
            }
            c.fill();
          }
        }
      }),
    [count, scores]
  );
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={[0, 0.102, 1.53]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[4.12, 2.38]} />
      <meshBasicMaterial transparent alphaTest={0.05} map={map} />
    </mesh>
  );
}
