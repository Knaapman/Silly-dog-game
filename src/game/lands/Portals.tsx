import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { DREAM_COST, useBook } from '../village/book';
import { playTwinkle } from '../audio';
import { emit, type ParticleKind } from '../fx';
import { useSettings } from '../settings';
import { zone } from '../worldspace';
import { crossing, gates, type Doorway } from './gates';
import { cartouche, makeFrame, makeGlass } from './portal-art';
import { approach, cuts, forgetWindow, windows, type WindowView } from './portal-views';

const sparkle: ParticleKind[] = ['star', 'heart', 'star', 'chunk', 'feather', 'feather', 'puff', 'drop', 'confetti', 'feather'];

function Arch({ door: g, anchor, locked }: { door: Doorway; anchor: number; locked: boolean }) {
  const a = zone(anchor),
    x = g.x - a.x,
    z = g.z - a.z;
  const group = useRef<T.Group>(null),
    sign = useRef<T.MeshBasicMaterial>(null),
    bow = useRef<T.MeshLambertMaterial>(null);
  const art = useMemo(() => makeFrame(g.to), [g]);
  const signMap = useMemo(() => cartouche(g.to, locked), [g, locked]);
  const glass = useMemo(() => makeGlass(g.to), [g]);
  const view = useRef<WindowView | null>(null);
  const next = useRef(0);
  useLayoutEffect(() => {
    const w: WindowView = {
      root: group.current!,
      gate: g,
      pane: glass,
      camera: new T.PerspectiveCamera(54, 1, 0.25, 75),
      distance: Infinity,
      offset: 0,
      last: -Infinity
    };
    windows.add(w);
    view.current = w;
    return () => {
      forgetWindow(w);
      view.current = null;
    };
  }, [g, glass]);
  useEffect(() => () => signMap.dispose(), [signMap]);
  useEffect(
    () => () => {
      art.dispose();
      glass.dispose();
    },
    [art, glass]
  );
  useGameFrame((_, dt) => {
    const w = view.current;
    if (!w) return;
    const t = gameClock.time;
    let dist = Infinity,
      dx = 0,
      behind = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep) continue;
      const rx = p.position.x - x,
        rz = p.position.z - z,
        d = Math.hypot(rx, rz);
      if (d < dist) {
        dist = d;
        dx = rx;
      }
      if (rz < -0.1 && rz > -11 && Math.abs(rx) < 3.9) behind = true;
    }
    w.distance = locked ? Infinity : dist;
    w.offset = T.MathUtils.damp(w.offset, Math.min(3, Math.max(-3, dx)) * 0.82, 5, dt);
    const fade = behind ? 0.13 : 1;
    if (sign.current) sign.current.opacity = fade;
    if (bow.current) bow.current.opacity = fade;
    glass.uniforms.now.value = t;
    glass.uniforms.fade.value = fade;
    if (!locked && !behind && dist < 12 && t > next.current) {
      next.current = t + 0.16;
      const a = t * 3;
      emit(sparkle[-g.to], [x + 2.06 * Math.sin(a), 1.85 + 1.93 * Math.cos(a), z + 0.21], {
        count: 2,
        speed: 0.43,
        size: 0.13,
        up: 0.64,
        gravity: -0.32,
        life: 1.04,
        color: ['#fff8df', zone(g.to).hue, '#fff291']
      });
    }
  });
  return (
    <group name={'Portal ' + zone(g.to).name} ref={group} position={[x, 0, z]}>
      <mesh geometry={art}>
        <meshLambertMaterial ref={bow} vertexColors transparent />
      </mesh>
      <mesh name="Doorkijk" position={[0, 2.14, 0]} material={glass}>
        <planeGeometry args={[4.38, 4.32]} />
      </mesh>
      <mesh position={[0, 4.97, 0.45]} rotation-x={-0.24}>
        <planeGeometry args={[5.1, 1.59]} />
        <meshBasicMaterial ref={sign} map={signMap} transparent alphaTest={0.04} />
      </mesh>
    </group>
  );
}
// A home tile and the old rainbow arch remain accessible alternatives.
// In co-op their action belongs to the child standing there. The atlas
// is the explicit option to take the whole family along.
const personal = new WeakMap<PlayerRuntime, number>();
export function personalTrip(p: PlayerRuntime, to: -1 | -2) {
  if (useSettings.getState().split && useGame.getState().players.filter((k) => !k.bot && !k.asleep).length > 1) {
    personal.set(p, to);
    return true;
  }
  return false;
}
export function Portals({ anchor }: { anchor: number }) {
  const open = useBook((s) => s.found.length >= DREAM_COST),
    a = zone(anchor);
  const history = useMemo(() => new WeakMap<PlayerRuntime, { x: number; z: number }>(), []);
  useLayoutEffect(
    () => () => {
      cuts.clear();
      approach.clear();
    },
    []
  );
  // After input, before the camera rig. Use the actual swept movement, so
  // spawning into an area or standing near a door can never move a player.
  useGameFrame((_, dt) => {
    const game = useGame.getState();
    cuts.clear();
    if (!dt || game.phase !== 'play') return;
    approach.clear();
    for (const p of players.values()) {
      const body = p.getBody();
      if (!body || p.bot || p.asleep || game.players.find((k) => k.slot === p.slot)?.picking) {
        history.delete(p);
        continue;
      }
      const pos = body.translation(),
        x = pos.x + a.x,
        z = pos.z + a.z,
        prev = history.get(p);
      for (const g of gates) if ((g.to !== -2 || open) && (g.x - x) ** 2 + (g.z - z) ** 2 < 18 ** 2) approach.add(g.to);
      const destination = personal.get(p);
      if (destination) {
        personal.delete(p);
        if (canBoard(p) && (destination !== -2 || open)) {
          const b = zone(destination);
          approach.add(destination);
          p.position.set(b.x - a.x + (p.slot % 2 ? 1 : -1) * 0.92, 1.15, b.z - a.z + 6 + Math.floor(p.slot / 2) * 1.5);
          body.setTranslation(p.position, true);
          body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          history.delete(p);
          cuts.add(p.slot);
          continue;
        }
      }
      const gate = prev && crossing(prev.x, prev.z, x, z, pos.y, open);
      const record = prev ?? { x, z };
      record.x = x;
      record.z = z;
      if (!prev) history.set(p, record);
      if (!gate || !canBoard(p) || [...players.values()].some((q) => q.grabbedBy === p.slot)) continue;
      // Parents who opt out of split-screen have deliberately chosen
      // one shared camera. In that case keep everyone on its side.
      if (!useSettings.getState().split) {
        const companions = [...players.values()].filter((q) => q !== p && !q.bot && !q.asleep);
        if (companions.some((q) => !canBoard(q) || game.players.find((k) => k.slot === q.slot)?.picking)) continue;
        for (const [i, q] of companions.entries()) {
          q.position.set(gate.exitX - a.x + (i % 2 ? 1.65 : -1.65), 1.1, gate.exitZ - a.z + (z >= gate.z ? 1 : -1) * (2.4 + i * 0.65));
          q.getBody()?.setTranslation(q.position, true);
          q.getBody()?.setLinvel({ x: 0, y: 0, z: 0 }, true);
          history.delete(q);
          cuts.add(q.slot);
        }
      }
      const vx = x - gate.x,
        vz = z - gate.z;
      record.x = gate.exitX + vx;
      record.z = gate.exitZ + vz + (vz ? Math.sign(vz) : Math.sign(body.linvel().z) || -1) * 1.45;
      p.position.set(record.x - a.x, pos.y, record.z - a.z);
      body.setTranslation(p.position, true);
      cuts.add(p.slot);
      playTwinkle(p.position);
      emit('star', p.position, {
        color: ['#ffffff', '#fff48d', zone(gate.to).hue],
        speed: 3,
        count: 20,
        up: 3,
        life: 0.66,
        gravity: 6
      });
    }
  }, -2);
  return (
    <>
      {gates.map((gate, i) => (
        <Arch key={i} door={gate} anchor={anchor} locked={!open && gate.to === -2} />
      ))}
    </>
  );
}
