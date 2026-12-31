import { LabelSprite } from '../nameplates';
import { finishClassic, onQuest } from '../campaign/state';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { advanceBeacon, useBeacon } from './BeaconProgress';
export { startBeacon, pauseBeacon, resetBeacon, useBeacon, beaconHints } from './BeaconProgress';
import { gameClock, useGameFrame } from '../clock';
import { makeCompass } from '../lands/park-guide';
import { zone, type Point } from '../worldspace';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { racing } from '../play/busy';
import { useGame } from '../store';
import { playBell, playCheer, playXylo } from '../audio';
import { emit, burstConfetti, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { PLAYER_COLORS } from '../config';
import { callKey } from '../noiseCue';
import { hintLayer } from '../views';

const route = [
  { id: -7, x: 40.5, y: 6.8, z: -22.67, color: '#34ecff' },
  { id: -8, x: -27, y: 3.7, z: 18, color: '#ff74ca' },
  { id: -4, x: 30, y: 7.65, z: -31.9, color: '#ffca33' }
];
function ready(p: PlayerRuntime, t: Point) {
  return p.grounded && canBoard(p) && Math.abs(p.position.y - t.y) < 1.15 && Math.hypot(p.position.x - t.x, p.position.z - t.z) < 1.8;
}

function guideTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
function Guide({ slot, target, anchor }: { slot: number; target: Point; anchor: number }) {
  const heading = useMemo(() => makeCompass(zone(anchor), target), [anchor, target]);
  const ref = useRef<THREE.Group>(null!);
  const arrow = useRef<THREE.Group>(null!);
  const button = useRef<THREE.Sprite>(null!);
  const last = useRef('');
  const icon = useMemo(guideTexture, []);
  useEffect(() => () => icon.dispose(), [icon]);
  useGameFrame(() => {
    const p = players.get(slot);
    ref.current.visible = !!p && onQuest(slot,'lights') && !p.asleep && !racing.has(p) && useGame.getState().mapSlot!==slot;
    if (!ref.current.visible || !p) return;
    ref.current.position.copy(p.position);
    const close = ready(p, target);
    arrow.current.visible = !close;
    button.current.visible = close;
    if (!close) {
      const dx = target.x - p.position.x,
        dz = target.z - p.position.z;
      // Standing under a balcony calls for an upward cue, not a spinning compass.
      arrow.current.rotation.set(
        Math.hypot(dx, dz) < 1.8 && target.y - p.position.y > 1.15 ? -Math.PI / 2 : 0,
        heading(p.position),
        0,
        'YXZ'
      );
      arrow.current.position.y = 0.35 + 0.09 * Math.sin(gameClock.time * 4);
      return;
    }
    const source = p.source as SourceId;
    const text = callKey(source);
    button.current.position.y = 2 + 0.13 * Math.sin(gameClock.time * 5);
    if (last.current === text) return;
    last.current = text;
    const ctx = icon.image.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.beginPath();
    ctx.arc(64, 64, 57, 0, Math.PI * 2);
    ctx.fillStyle = '#ffdc49';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 83px sans-serif';
    ctx.fillStyle = '#372553';
    ctx.fillText(text, 64, 67);
    icon.needsUpdate = true;
  });
  return (
    <group ref={ref} visible={false}>
      <group ref={arrow}>
        <mesh position={[0, 0, 1.45]} rotation={[Math.PI / 2, 0, 0]} layers-mask={1 << hintLayer(slot)}>
          <coneGeometry args={[0.34, 0.72, 5]} />
          <meshBasicMaterial color="#fff4b1" />
        </mesh>
        <mesh position={[0, 0, 1.19]} rotation={[Math.PI / 2, 0, 0]} layers-mask={1 << hintLayer(slot)}>
          <cylinderGeometry args={[0.31, 0.31, 0.26, 5]} />
          <meshBasicMaterial color={PLAYER_COLORS[slot]} />
        </mesh>
      </group>
      <LabelSprite ref={button} scale={[1.36, 1.36, 1]} renderOrder={12} layers-mask={1 << hintLayer(slot)}>
        <spriteMaterial map={icon} depthTest={false} depthWrite={false} />
      </LabelSprite>
    </group>
  );
}

function Lantern({ color, lit }: { color: string; lit: boolean }) {
  return (
    <group>
      <mesh>
        <octahedronGeometry args={[0.57]} />
        <meshBasicMaterial color={lit ? color : '#fff8ca'} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 4]}>
        <torusGeometry args={[0.78, 0.09, 6, 4]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.42} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, side * 0.6, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.15, 8]} />
          <meshStandardMaterial color="#54365f" />
        </mesh>
      ))}
    </group>
  );
}

export function BeaconQuest({ anchor }: { anchor: number }) {
  const stage = useBeacon((s) => (s.paused ? 0 : s.stage));
  const roster = useGame((s) => s.players);
  const lights = useRef<THREE.Group>(null!);
  const finale = useRef<THREE.Group>(null!);
  const points = useMemo(
    () => route.map((t) => ({ ...t, x: zone(t.id).x + t.x - zone(anchor).x, z: zone(t.id).z + t.z - zone(anchor).z })),
    [anchor]
  );
  const pulse = useRef(0);
  const target = points[stage - 1];
  useGameFrame((_, dt) => {
    if (!stage || !dt || !lights.current) return;
    const time = gameClock.time;
    lights.current.children.forEach((g, i) => {
      const lamp = g.children[1];
      lamp.position.y = 2.7 + 0.23 * Math.sin(time * 3 + i);
      lamp.rotation.y = time * 1.6;
    });
    if (stage === 4) {
      finale.current.rotation.y = time * 1.6;
      finale.current.position.y = 3.9 + 0.44 * Math.sin(time * 3);
      if (pulse.current > 0) {
        const before = Math.ceil(pulse.current * 2);
        pulse.current -= dt;
        if (Math.ceil(pulse.current * 2) < before) {
          playXylo(7 - before);
          for (const p of players.values())
            if (!p.asleep) emit('star', p.position, { color: route[before % 3].color, count: 8, up: 4 });
        }
      }
      return;
    }
    if (stage !== useBeacon.getState().stage || useBeacon.getState().paused) return;
    for (const child of roster) {
      const p = players.get(child.slot);
      if (!onQuest(child.slot,'lights')||useGame.getState().mapSlot===child.slot) continue;
      if (!p || child.bot || child.picking || p.asleep || racing.has(p) || !ready(p, target) || !getInput(p.source as SourceId).pressed.noise) continue;
      ring(target, { color: target.color, radius: 4 });
      playBell(p.position);
      for (const friend of players.values()) if (!friend.asleep) burstConfetti(friend.position, stage === 3 ? 36 : 14, 4);
      if (stage === 3) {
        pulse.current = 3.5;
        playCheer();
      }
      advanceBeacon(stage);
      if(stage===3) finishClassic('lights');
      break;
    }
  });
  if (!stage) return null;
  return (
    <group name="Lichttocht" userData={{ stage }}>
      <group ref={lights}>
        {points.slice(0, stage).map((p, i) => (
          <group position={[p.x, p.y - 0.48, p.z]} key={p.id}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[1.65, 0.075, 6, 28]} />
              <meshBasicMaterial color={p.color} />
            </mesh>
            <group>
              <Lantern color={p.color} lit={stage > i + 1} />
            </group>
            <mesh position={[0, 5, 0]}>
              <cylinderGeometry args={[0.38, 0.22, 10, 12, 1, true]} />
              <meshBasicMaterial color={p.color} transparent opacity={0.21} depthWrite={false} />
            </mesh>
          </group>
        ))}
      </group>
      {target ? (
        roster.filter((c) => !c.bot && !c.picking).map((c) => <Guide anchor={anchor} key={c.slot} slot={c.slot} target={target} />)
      ) : (
        <group position={[points[2].x, points[2].y, points[2].z]}>
          <group name="Lichtdans" ref={finale}>
            {points.map((p, i) => (
              <group key={p.id} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
                <group position={[0, 0, 2.4]}>
                  <Lantern color={p.color} lit />
                </group>
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  );
}
