import { verges } from './verges';
import { BridgeStars } from './BridgeStars';
import { useEffect, useMemo } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { Model } from '../village/market-models';
import { makeParkTexture, width, depth } from './landscape';
import { bridges, riverZ as river } from './park-plan';
import { crossings, zone, type Zone } from '../worldspace';
import { useBook, DREAM_COST } from '../village/book';

const timber = '#a65839',
  cream = '#fff0c3';
const icons = ['', '🏡', '🌙', '🚜', '🦕', '🐮', '⛄', '🏝️', '🎡', '🌲'];
function signArt(b: Zone, lock: boolean, dir: number) {
  const tile = document.createElement('canvas');
  tile.width = 480;
  tile.height = 176;
  const c = tile.getContext('2d')!;
  c.fillStyle = '#65343c';
  c.beginPath();
  c.roundRect(6, 13, 468, 159, 38);
  c.fill();
  c.fillStyle = '#fffbdf';
  c.beginPath();
  c.roundRect(6, 5, 468, 155, 38);
  c.fill();
  c.fillStyle = b.hue;
  c.beginPath();
  c.roundRect(17, 16, 446, 133, 30);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '76px "Noto Color Emoji","Segoe UI Emoji",sans-serif';
  c.fillText(lock ? '🔒' : icons[-b.id], 75, 84, 102);
  c.font = 'bold 44px system-ui';
  c.fillStyle = '#613e35';
  c.fillText(lock ? '6 foto’s' : b.name, 255, 90, 246);
  c.fillStyle = 'white';
  c.fillText(lock ? '6 foto’s' : b.name, 255, 86, 246);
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
// Fade a nearby board per camera before it can cover a player or the HUD.
function fadeSign(this: T.Sprite, _gl: T.WebGLRenderer, _scene: T.Scene, camera: T.Camera) {
  const view = camera.matrixWorldInverse.elements,
    p = this.matrixWorld.elements;
  const depth = -(view[2] * p[12] + view[6] * p[13] + view[10] * p[14] + view[14]);
  this.material.opacity = T.MathUtils.smoothstep(depth, 5.8, 9);
}
function Sign({ to, x, z, dir, lock }: { to: Zone; x: number; z: number; dir: number; lock: boolean }) {
  const map = useMemo(() => signArt(to, lock, dir), [to, dir, lock]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[x, 0, z]}>
      <mesh position-y={1.12}>
        <cylinderGeometry args={[0.13, 0.19, 2.24, 7]} />
        <meshLambertMaterial color={timber} />
      </mesh>
      <sprite position-y={2.32} scale={[3.64, 1.34, 1]} onBeforeRender={fadeSign}>
        <spriteMaterial map={map} toneMapped={false} />
      </sprite>
    </group>
  );
}
// The three decks are centred on the waterline in the route plan.
function banks() {
  const m = new Model();
  for (const x of bridges) {
    const z = river(x);
    for (let i = -9; i <= 9; i++) m.box(i % 2 ? '#efaa62' : '#ffd18a', [x, -0.06, z + i * 0.61], [6.7, 0.18, 0.59]);
    for (const side of [-1, 1])
      for (const i of [-5, 0, 5]) {
        m.box(timber, [x + side * 3.09, 0.39, z + i], [0.35, 0.96, 0.35]);
        m.box(cream, [x + side * 3.09, 0.93, z + i], [0.52, 0.16, 0.52]);
      }
  }
  for (let x = -189; x <= 189; x += 3.72) {
    if (Math.abs(x - Math.round(x / 128) * 128) < 5) continue;
    const z = river(x),
      v = Math.sin(x * 54),
      edge = z + Math.sign(v) * 3.78;
    m.oval(v > 0 ? '#abbe88' : '#84b685', [x, 0.04, edge], [0.55, 0.29, 0.45], [0, 0, 0], 6);
    if (Math.abs(v) > 0.65)
      for (const d of [-1, 0, 1])
        m.box('#67ad54', [x + 0.5 + d * 0.13, 0.31, edge], [0.1, 0.76 + d * 0.2, 0.12], 0, [0, 0, -d * 0.32]);
  }
  for (let i = -195; i <= 195; i += 7) {
    const h = 3 + Math.cos(i * 13) * 1.5;
    for (const s of [-1, 1]) {
      m.add('#72bc69', new T.SphereGeometry(1, 7, 4).scale(6, h, 7), [s * 195, -0.4, i], [0, 0, 0]);
      m.add(s < 0 ? '#bddddd' : '#6dbf67', new T.SphereGeometry(1, 7, 4).scale(7, h, 6), [i, -0.4, s < 0 ? -194 : 165], [0, 0, 0]);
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
      [-68, -66 - i]
    ]) {
      m.oval('#bb95ee', [x, 0, z], [1.8, h, 1.8], [0, 0, 0], 7);
      m.oval('#ffedac', [x + 0.7, h, z + 0.7], [0.18, 0.29, 0.18], [0, 0, 0], 5);
    }
  }
  return m.finish();
}
export function Footpaths({ anchor }: { anchor: number }) {
  const origin = zone(anchor),
    open = useBook((s) => s.found.length >= DREAM_COST);
  const art = useMemo(() => [banks(), cloudGate(), verges()], []);
  const map = useMemo(makeParkTexture, []);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => () => art.forEach((g) => g.dispose()), [art]);
  return (
    <group position={[-origin.x, 0, -origin.z]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.045, -15]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshLambertMaterial map={map} />
      </mesh>
      <mesh geometry={art[2]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={art[0]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {!open && (
        <mesh geometry={art[1]}>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, -0.5, -14]} args={[193, 0.5, 177]} />
        {[-1, 1].map((s) => (
          <CuboidCollider key={s} position={[s * 191, 10, -14]} args={[1, 30, 177]} />
        ))}
        {[-190, 161].map((z) => (
          <CuboidCollider key={z} position={[0, 10, z]} args={[192, 30, 1]} />
        ))}
        {!open && <CuboidCollider position={[-129, 10, -128]} args={[62, 30, 63]} />}
      </RigidBody>
      <BridgeStars anchor={anchor} open={open} />
      {crossings.map((c) => {
        const lock = c.a.id === -2 && !open,
          turn = c.east ? Math.PI / 2 : Math.PI;
        return (
          <group key={c.a.id + ':' + c.b.id}>
            <Sign x={c.ax + (c.east ? -2 : -4.6)} z={c.az + (c.east ? -4.5 : -2)} dir={turn} lock={false} to={c.b} />
            <Sign x={c.bx + (c.east ? 2 : 4.6)} z={c.bz + (c.east ? 4.5 : 2)} dir={turn - Math.PI} lock={lock} to={c.a} />
          </group>
        );
      })}
    </group>
  );
}
