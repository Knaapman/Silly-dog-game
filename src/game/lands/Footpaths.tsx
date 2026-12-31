import { verges } from './verges';
import { BridgeStars } from './BridgeStars';
import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { Model } from '../village/market-models';
import { makeParkTexture, width, depth } from './landscape';
import { bridges, riverZ as river } from './park-plan';
import { crossings, zone, zones, type Zone } from '../worldspace';
import { canEnter, canFastTravel, noteVisit, useCampaign, whyLocked } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { insideDistrict, walkTo } from './access';
import { players } from '../runtime';
import { racing, inPlaySession } from '../play/busy';
import { hintLayer } from '../views';
import { arrow } from './farm-country';
import { makeCompass } from './park-guide';
import { playTwinkle } from '../audio';
import { PLAYER_COLORS } from '../config';
import { useGame } from '../store';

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
  c.fillStyle = lock ? '#26486a' : b.hue;
  c.beginPath();
  c.roundRect(17, 16, 446, 133, 30);
  c.fill();
  c.textAlign = 'center';
  if (lock) {
    // A closed path has a padlock and its opening condition, never a
    // directional arrow. Draw the lock even on devices without emoji fonts.
    c.strokeStyle = '#fff8de';
    c.lineWidth = 12;
    c.beginPath();
    c.arc(76, 68, 23, Math.PI, 2 * Math.PI);
    c.stroke();
    c.fillStyle = '#ffcb44';
    c.beginPath();
    c.roundRect(40, 65, 72, 60, 12);
    c.fill();
    c.fillStyle = '#683c31';
    c.beginPath();
    c.arc(76, 90, 8, 0, 2 * Math.PI);
    c.fill();
    c.fillRect(72, 94, 8, 14);
    c.fillStyle = '#fff';
    c.font = 'bold 43px system-ui';
    c.fillText(b.name, 285, 74, 308);
    c.fillStyle = '#ffdf76';
    c.font = 'bold 31px system-ui';
    c.fillText(whyLocked(b.id), 285, 121, 310);
  } else {
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.font = '76px "Noto Color Emoji","Segoe UI Emoji",sans-serif';
    c.fillText(icons[-b.id], 75, 84, 102);
    c.font = 'bold 44px system-ui';
    c.fillStyle = '#613e35';
    c.fillText(b.name, 255, 90, 246);
    c.fillStyle = 'white';
    c.fillText(b.name, 255, 86, 246);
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
  }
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
function Sign({ to, x, z, dir = 0, lock, atHedge = false }: { to: Zone; x: number; z: number; dir?: number; lock: boolean; atHedge?: boolean }) {
  const chapter = useCampaign(s => s.chapter);
  const map = useMemo(() => signArt(to, lock, dir), [to, dir, lock, chapter]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <group position={[x, 0, z]} name={atHedge ? 'Gesloten · ' + to.name : 'Wegwijzer · ' + to.name}>
      <mesh position-y={atHedge ? 1.68 : 1.12}>
        <cylinderGeometry args={[0.13, 0.19, atHedge ? 3.36 : 2.24, 7]} />
        <meshLambertMaterial color={timber} />
      </mesh>
      <sprite position-y={atHedge ? 3.46 : 2.32} scale={atHedge ? [5.4, 1.98, 1] : [3.64, 1.34, 1]} onBeforeRender={fadeSign}>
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
function hedges(locked: Zone[]) {
  const m = new Model();
  for (const b of locked) {
    const dream = b.id === -2;
    for (const horizontal of [true, false]) {
      const length = horizontal ? b.w : b.h;
      for (const side of [-1, 1]) for (let i = 0; i <= length; i += 3) {
        const x = b.x + (horizontal ? i - b.w/2 : side * (b.w/2 - 1));
        const z = b.z + (horizontal ? side * (b.h/2 - 1) : i - b.h/2);
        const h = 2.15 + Math.sin(i * 2 + b.id) * .55;
        m.oval(dream ? '#bb95ee' : i % 2 ? '#5cab73' : '#72c674', [x, .1, z],
          horizontal ? [2.4, h, 1.32] : [1.32, h, 2.4], [0, 0, 0], 6);
        if (i % 2) m.oval('#ffedac', [x, h, z], [.19, .29, .19], [0, 0, 0], 5);
      }
    }
  }
  return m.finish();
}
function OpenRoads({ anchor }: { anchor: number }) {
  const a = zone(anchor);
  const refs = useRef<T.Group>(null!);
  const chapter = useCampaign(s => s.chapter);
  const compass = useMemo(() => new Map(zones.filter(b => canEnter(b.id)).map(b =>
    [b.id, makeCompass(a, { x: b.x - a.x, z: b.z - a.z })] as const)), [a, chapter]);
  const pointer = useMemo(arrow, []);
  useEffect(() => () => pointer.dispose(), [pointer]);
  useGameFrame(() => {
    if (!refs.current || useGame.getState().phase !== 'play') return;
    for (const mesh of refs.current.children) mesh.visible = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || !p.getBody() || useGame.getState().players.some(k => k.slot === p.slot && k.picking)) continue;
      const x = p.position.x + a.x, z = p.position.z + a.z;
      if (x >= 500) continue;
      const b = insideDistrict(x, z, 1);
      if (b && canEnter(b.id) && !canFastTravel(b.id)) {
        noteVisit(b.id);
        playTwinkle(p.position);
      }
      const id = walkTo.get(p);
      if (id === undefined) continue;
      if (racing.has(p) || inPlaySession.has(p)) continue;
      const direction = compass.get(id);
      if (!direction || id === b?.id) {
        walkTo.delete(p);
        continue;
      }
      const marker = refs.current.children[p.slot];
      marker.visible = true;
      const yaw = direction(p.position);
      marker.rotation.y = yaw;
      marker.position.copy(p.position);
      marker.position.x += 1.8 * Math.sin(yaw);
      marker.position.z += 1.8 * Math.cos(yaw);
      marker.position.y += .44 + Math.sin(gameClock.time * 4) * .1;
    }
  });
  return <group name="Eerste bezoek" ref={refs}>{[0, 1, 2, 3].map(slot => (
    <mesh key={slot} geometry={pointer} visible={false} renderOrder={16} layers-mask={1 << hintLayer(slot)}>
      <meshBasicMaterial color={PLAYER_COLORS[slot]} depthTest={false} depthWrite={false} />
    </mesh>
  ))}</group>;
}
export function Footpaths({ anchor }: { anchor: number }) {
  const origin = zone(anchor);
  const chapter = useCampaign(s => s.chapter);
  const locked = useMemo(() => zones.filter(b => !canEnter(b.id)), [chapter]);
  const edge = useMemo(() => locked.length ? hedges(locked) : null, [locked]);
  useEffect(() => () => edge?.dispose(), [edge]);
  const art = useMemo(() => [banks(), verges()], []);
  const map = useMemo(makeParkTexture, []);
  useEffect(() => () => map.dispose(), [map]);
  useEffect(() => () => art.forEach((g) => g.dispose()), [art]);
  return (
    <>
    <OpenRoads anchor={anchor} />
    <group position={[-origin.x, 0, -origin.z]}>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.045, -15]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshLambertMaterial map={map} />
      </mesh>
      <mesh geometry={art[1]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={art[0]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {edge && (
        <mesh geometry={edge}>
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
        {locked.map(b => <CuboidCollider key={b.id} position={[b.x, 15, b.z]} args={[b.w/2, 35, b.h/2]} />)}
      </RigidBody>
      <BridgeStars anchor={anchor} />
      {crossings.map((c) => {
        const turn = c.east ? Math.PI / 2 : Math.PI;
        const openA = canEnter(c.a.id), openB = canEnter(c.b.id);
        return (
          <group key={c.a.id + ':' + c.b.id}>
            {openA && <Sign x={c.ax + (c.east ? -2 : -4.6)} z={c.az + (c.east ? -4.5 : -2)} dir={turn} lock={!openB} to={c.b} />}
            {openB && <Sign x={c.bx + (c.east ? 2 : 4.6)} z={c.bz + (c.east ? 4.5 : 2)} dir={turn - Math.PI} lock={!openA} to={c.a} />}
            {openA !== openB && <Sign atHedge lock to={openA ? c.b : c.a}
              x={openA ? c.bx - (c.east ? .5 : 0) : c.ax + (c.east ? .5 : 0)}
              z={openA ? c.bz - (c.east ? 0 : .5) : c.az + (c.east ? 0 : .5)} />}
          </group>
        );
      })}
    </group>
    </>
  );
}
