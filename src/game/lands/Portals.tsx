import { DistrictModels } from '../DistrictModels';
import { adventures, fresh, hubX, lift, setRun, skyAt, titleFor, useSky } from '../sky/state';
import { Station, Lift } from '../sky/Station';
import { Course, moveTo } from '../sky/course';
import { Forest } from '../sky/Forest';
import { Fair } from '../sky/Fair';
import { Mine } from '../sky/Mine';
import { Temple } from '../sky/Temple';
import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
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

// The return exit is behind the runner. Paint it onto the deck so a
// foreground arch never covers the takeoff or the player.
function Exit({ x, z }: { x: number; z: number }) {
  const sign = useMemo(() => cartouche(-1, false), []);
  useEffect(() => () => sign.dispose(), [sign]);
  return (
    <group position={[x, 0.04, z]}>
      <mesh position={[0,0,-0.87]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[3.98, 1.35]} />
        <meshBasicMaterial map={sign} transparent alphaTest={0.05} />
      </mesh>
      <mesh position={[0, 0, 0.04]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.21, 3, -Math.PI / 2]} />
        <meshBasicMaterial color="#fff4cc" />
      </mesh>
    </group>
  );
}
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
    <group name={'Portal ' + titleFor(g.to)} ref={group} position={[x, 0, z]}>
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
  const [active, show] = useState(false);
  const history = useMemo(() => new WeakMap<PlayerRuntime, { x: number; z: number }>(), []);
  useLayoutEffect(
    () => () => {
      useSky.setState({ slots: {} });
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
    let needed = false;
    for (const slot of Object.keys(useSky.getState().slots)) if (!players.has(+slot)) setRun(+slot);
    for (const p of players.values()) {
      const body = p.getBody();
      if (!p.bot && skyAt(p.position.x + a.x)) needed = true;
      if (!body || p.bot || p.asleep || game.players.find((k) => k.slot === p.slot)?.picking) {
        history.delete(p);
        continue;
      }
      const pos = body.translation(),
        x = pos.x + a.x,
        z = pos.z + a.z,
        prev = history.get(p);
      const area = skyAt(x);
      if (area || Math.hypot(x - lift.x, z - lift.z) < (active ? 9 : 5)) needed = true;
      if (area === -1 && (pos.y < -2 || Math.abs(x - hubX) > 18 || z < -10 || z > 14)) {
        moveTo(p, hubX - a.x, 5 - a.z);
        history.delete(p);
        continue;
      }
      const run = useSky.getState().slots[p.slot];
      if (run?.id !== area) setRun(p.slot, area ? fresh(area) : undefined);
      if (area === -1 && z > 7) approach.add(-1);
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
      const gate = prev && crossing(prev.x, prev.z, x, z, pos.y);
      if (prev) {
        prev.x = x;
        prev.z = z;
      } else history.set(p, { x, z });
      const near = (cx: number, cz: number) => pos.y < 2 && pos.y > 0 && Math.hypot(x - cx, z - cz) < 1.7;
      const enter = near(lift.x, lift.z);
      const leave = near(hubX, 10);
      const finish = run?.finished && adventures.some((d) => d.id === area && near(d.x, -86));
      if (!gate && !enter && !leave && !finish) continue;
      const group = useSettings.getState().split ? [p] : [...players.values()].filter((q) => !q.bot && !q.asleep);
      if (
        group.some(
          (q) =>
            !canBoard(q) ||
            game.players.find((k) => k.slot === q.slot)?.picking ||
            [...players.values()].some((child) => child.grabbedBy === q.slot)
        )
      )
        continue;
      if (finish && group.some((q) => !useSky.getState().slots[q.slot]?.finished)) continue;
      const target = leave ? undefined : (gate?.to ?? -1);
      const tx = leave ? lift.x : (gate?.exitX ?? hubX);
      const tz = leave ? lift.z + 3.5 : gate ? (gate.to === -1 ? -2.8 : 0.35) : enter ? 6 : 1;
      needed = true;
      if (leave) approach.add(-1);
      for (const [i, q] of group.entries()) {
        const off = group.length === 1 ? 0 : (i % 2 ? 1 : -1) * 0.92;
        moveTo(q, tx - a.x + off, tz - a.z + Math.floor(i / 2) * 1.5);
        setRun(q.slot, target ? fresh(target) : undefined);
        history.delete(q);
        playTwinkle(q.position);
        emit('star', q.position, {
          color: ['#ffffff', '#fff48d', zone(target ?? -1).hue],
          speed: 3,
          count: 20,
          up: 3,
          life: 0.66,
          gravity: 6
        });
      }
    }
    if (needed !== active) show(needed);
  }, -2);
  return (
    <>
      <group position={[lift.x - a.x, 0, lift.z - a.z]}>
        <Lift home={false} />
      </group>
      {active && (
        <DistrictModels name="Sky" x={0} z={0}>
          <group position={[hubX - a.x, 0, -a.z]} name="Sky Wolkenhaven">
            <Station />
            <group position={[0, 0, 10]}>
              <Lift home />
            </group>
          </group>
          {adventures.map(({ id, name, x }, i) => {
            const Challenge = [Forest, Temple, Mine, Fair][i];
            return (
              <group key={id} position={[x - a.x, 0, -a.z]} name={'Sky ' + name}>
                <Course id={id} x={x - a.x} z={-a.z}>
                  <Challenge />
                </Course>
              </group>
            );
          })}
          {gates.map((gate, i) =>
            gate.to === -1 ? (
              <Exit key={i} x={gate.x - a.x} z={gate.z - a.z} />
            ) : (
              <Arch key={i} door={gate} anchor={anchor} locked={false} />
            )
          )}
        </DistrictModels>
      )}
    </>
  );
}
