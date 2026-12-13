import { BridgeStars } from "./BridgeStars";
import { useEffect, useMemo } from "react";
import { CuboidCollider, RigidBody } from "@react-three/rapier";
import * as T from "three";
import { Model } from "../village/market-models";
import { crossings, zones, zone, type Zone } from "../worldspace";
import { useBook, DREAM_COST } from "../village/book";

const timber = "#a65839",
  cream = "#fff0c3";
const icons = ["", "🏡", "🌙", "🚜", "🦕", "🐮", "⛄", "🏝️", "🎡", "🌲"];
function signArt(b: Zone, lock: boolean, dir: number) {
  const tile = document.createElement("canvas");
  tile.width = 480;
  tile.height = 176;
  const c = tile.getContext("2d")!;
  c.fillStyle = "#65343c";
  c.beginPath();
  c.roundRect(6, 13, 468, 159, 38);
  c.fill();
  c.fillStyle = "#fffbdf";
  c.beginPath();
  c.roundRect(6, 5, 468, 155, 38);
  c.fill();
  c.fillStyle = b.hue;
  c.beginPath();
  c.roundRect(17, 16, 446, 133, 30);
  c.fill();
  c.fillStyle = "#ffffff";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = '76px "Noto Color Emoji","Segoe UI Emoji",sans-serif';
  c.fillText(lock ? "🔒" : icons[-b.id], 75, 84, 102);
  c.font = "bold 44px system-ui";
  c.fillStyle = "#613e35";
  c.fillText(lock ? "6 foto’s" : b.name, 255, 90, 246);
  c.fillStyle = "white";
  c.fillText(lock ? "6 foto’s" : b.name, 255, 86, 246);
  c.translate(419, 83);
  c.rotate(dir);
  c.beginPath();
  c.moveTo(0, -40);
  c.lineTo(35, 0);
  c.lineTo(12, 0);
  c.lineTo(12, 33);
  c.lineTo(-12, 33);
  c.lineTo(-12, 0);
  c.lineTo(-35, 0);
  c.closePath();
  c.fill();
  const map = new T.CanvasTexture(tile);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function Sign({
  to,
  x,
  z,
  dir,
  lock,
}: {
  to: Zone;
  x: number;
  z: number;
  dir: number;
  lock: boolean;
}) {
  const map = useMemo(() => signArt(to, lock, dir), [to, dir, lock]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.3}>
        <cylinderGeometry args={[0.13, 0.19, 2.6, 7]} />
        <meshLambertMaterial color={timber} />
      </mesh>
      <sprite position-y={2.68} scale={[4.45, 1.63, 1]}>
        <spriteMaterial map={map} toneMapped={false} />
      </sprite>
    </group>
  );
}
// One surface for the whole family. Blend colours across irregular biome edges.
function meadow() {
  const g = new T.PlaneGeometry(410, 382, 164, 153)
    .rotateX(-Math.PI / 2)
    .translate(0, -0.055, -14);
  const p = g.attributes.position,
    colors = [],
    palette = zones.map((b) => new T.Color(b.floor));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      colour = new T.Color("#91d973");
    const noise =
      Math.sin(x * 0.17 + z * 0.09) * 3 + Math.sin(z * 0.29 - x * 0.06) * 2;
    zones.forEach((b, k) => {
      const distance = Math.hypot(
        (x - b.x) / (b.w * 0.52),
        (z - b.z) / (b.h * 0.52),
      );
      colour.lerp(
        palette[k],
        1 - T.MathUtils.smoothstep(distance + noise * 0.023, 0.66, 1.22),
      );
    });
    colour.multiplyScalar(
      0.985 + 0.045 * Math.sin(x * 0.38) * Math.cos(z * 0.27) + 0.013 * noise,
    );
    colors.push(colour.r, colour.g, colour.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}
const river = (x: number) =>
  53 +
  2.3 * Math.sin(x * 0.081) +
  1.4 * Math.cos(x * 0.17) -
  5 * T.MathUtils.smoothstep(x, 53, 95);
function trails() {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function strip(
    n: number,
    point: (t: number) => number[],
    bands: number[],
    tones: string[],
    height: number,
  ) {
    const start = pos.length / 3,
      stride = bands.length;
    for (let i = 0; i <= n; i++) {
      const [x, z, nx, nz] = point(i / n);
      bands.forEach((w, j) => {
        pos.push(x + nx * w, height, z + nz * w);
        const c = new T.Color(tones[j]).multiplyScalar(
          1 + 0.02 * Math.sin(i * 3),
        );
        colors.push(c.r, c.g, c.b);
        const a = start + i * stride + j;
        if (i && j)
          indices.push(a - stride - 1, a - stride, a, a - stride - 1, a, a - 1);
      });
    }
  }
  crossings.forEach((c, i) => {
    const dx = Math.sin(c.yaw),
      dz = Math.cos(c.yaw);
    const from = c.a.id === -1 ? 1 : Math.min(28, c.a.w * 0.26),
      to = c.b.id === -1 ? 1 : Math.min(30, c.b.w * 0.28);
    const len = c.len + from + to;
    strip(
      Math.ceil(len / 1.35),
      (t) => {
        const s = t * len - from,
          bend = 2.55 * Math.sin(s * 0.13) * Math.sin(t * Math.PI),
          w =
            (0.96 + 0.09 * Math.sin(s * 0.47)) *
            Math.min(1, 0.2 + t * 9, 0.2 + (1 - t) * 9);
        return [
          c.ax + dx * s + dz * bend,
          c.az + dz * s - dx * bend,
          dz * w,
          -dx * w,
        ];
      },
      [-3.3, -2.8, -2, 1.8, 2.8, 3.3],
      ["#bcce77", "#f1c97e", "#ffe1a0", "#ffe3aa", "#f1c97e", "#bcce77"],
      -0.039 + i * 0.0008,
    );
  });
  strip(
    280,
    (t) => {
      const x = t * 400 - 200;
      return [x, river(x), 0, 1 + 0.12 * Math.sin(x * 0.2)];
    },
    [-4, -3.3, -3, -2.7, -1.7, 1.5, 2.7, 3, 3.3, 4],
    [
      "#9ace65",
      "#ebd88a",
      "#fff2c4",
      "#b6f8ef",
      "#57dfdc",
      "#39bed8",
      "#80e4e6",
      "#e2ffff",
      "#fce192",
      "#abda70",
    ],
    -0.016,
  );
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return g;
}
function banks() {
  const m = new Model();
  for (const x of [-128, 0, 128]) {
    const z = river(x);
    for (let i = -9; i <= 9; i++)
      m.box(
        i % 2 ? "#efaa62" : "#ffd18a",
        [x, -0.06, z + i * 0.61],
        [8.6, 0.18, 0.59],
      );
    for (const side of [-1, 1])
      for (const i of [-5, 0, 5]) {
        m.box(timber, [x + side * 4, 0.39, z + i], [0.42, 0.84, 0.42]);
        m.box(cream, [x + side * 4, 0.87, z + i], [0.52, 0.16, 0.52]);
      }
  }
  for (let x = -189; x < 190; x += 2.31) {
    if (Math.abs(x - Math.round(x / 128) * 128) < 6) continue;
    const z = river(x),
      v = Math.sin(x * 54);
    m.oval(
      "#cafafa",
      [x, 0.003, z + v * 1.67],
      [0.42 + v * 0.19, 0.01, 0.065],
      [0, 0, 0],
      5,
    );
    const edge = z + Math.sign(v) * 3.2;
    m.oval(
      v > 0 ? "#abbe88" : "#84b685",
      [x, 0.07, edge],
      [0.55, 0.29, 0.45],
      [0, 0, 0],
      6,
    );
    if (Math.abs(v) > 0.65)
      for (const d of [-1, 0, 1])
        m.box(
          "#67ad54",
          [x + 0.5 + d * 0.13, 0.31, edge],
          [0.1, 0.76 + d * 0.2, 0.12],
          0,
          [0, 0, -d * 0.32],
        );
  }
  for (let i = -195; i <= 195; i += 4) {
    const h = 3 + Math.cos(i * 13) * 1.5;
    for (const s of [-1, 1]) {
      m.oval("#72bc69", [s * 194, -0.4, i], [5, h, 5], [0, 0, 0], 7);
      m.oval(
        s < 0 ? "#bddddd" : "#6dbf67",
        [i, -0.4, s < 0 ? -193 : 164],
        [5, h, 5],
        [0, 0, 0],
        7,
      );
    }
  }
  return m.finish();
}
function cloudGate() {
  const m = new Model();
  for (let i = 0; i < 126; i += 1.75) {
    const h = 1.85 + Math.sin(i * 2) * 0.7;
    for (const [x, z] of [
      [-68 - i, -66],
      [-68, -66 - i],
    ]) {
      m.oval("#bb95ee", [x, 0, z], [1.8, h, 1.8], [0, 0, 0], 7);
      m.oval(
        "#ffedac",
        [x + 0.7, h, z + 0.7],
        [0.18, 0.29, 0.18],
        [0, 0, 0],
        5,
      );
    }
  }
  return m.finish();
}
export function Footpaths({ anchor }: { anchor: number }) {
  const origin = zone(anchor),
    open = useBook((s) => s.found.length >= DREAM_COST);
  const art = useMemo(() => [meadow(), trails(), banks(), cloudGate()], []);
  useEffect(() => () => art.forEach((g) => g.dispose()), [art]);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      <mesh geometry={art[0]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={art[1]}>
        <meshBasicMaterial vertexColors side={T.DoubleSide} />
      </mesh>
      <mesh geometry={art[2]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {!open && (
        <mesh geometry={art[3]}>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, -0.5, -14]} args={[193, 0.5, 177]} />
        {[-1, 1].map((s) => (
          <CuboidCollider
            key={s}
            position={[s * 191, 10, -14]}
            args={[1, 30, 177]}
          />
        ))}
        {[-190, 161].map((z) => (
          <CuboidCollider key={z} position={[0, 10, z]} args={[192, 30, 1]} />
        ))}
        {!open && (
          <CuboidCollider position={[-129, 10, -128]} args={[62, 30, 63]} />
        )}
      </RigidBody>
      <BridgeStars anchor={anchor} open={open} />
      {crossings.map((c) => {
        const lock = c.a.id === -2 && !open,
          turn = c.east ? Math.PI / 2 : Math.PI;
        return (
          <group key={c.a.id + ":" + c.b.id}>
            <Sign
              x={c.ax + (c.east ? -1 : 4)}
              z={c.az + (c.east ? -4 : -1)}
              dir={turn}
              lock={false}
              to={c.b}
            />
            <Sign
              x={c.bx + (c.east ? 1 : 4)}
              z={c.bz + (c.east ? -4 : 1)}
              dir={turn - Math.PI}
              lock={lock}
              to={c.a}
            />
          </group>
        );
      })}
    </group>
  );
}
