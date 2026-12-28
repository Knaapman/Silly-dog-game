import { DistrictModels } from '../DistrictModels';
import {
  adventures,
  fresh,
  hubX,
  lift,
  setRun,
  skyAt,
  titleFor,
  useSky,
  levels,
  levelAt,
  levelX,
  scoreKey,
  unlocked,
  laneFor
} from '../sky/state';
import { Station, Lift, LevelLanes } from '../sky/Station';
import { requestReplay } from '../sky/replay';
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
import { canEnter, useCampaign } from '../campaign/state';
import { requestTrip } from '../player/rescue';
import { playTwinkle } from '../audio';
import { emit, type ParticleKind } from '../fx';
import { useSettings } from '../settings';
import { zone } from '../worldspace';
import { crossing, districtGates, gates, type Doorway } from './gates';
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
      <mesh position={[0, 0, -0.87]} rotation-x={-Math.PI / 2}>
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
  const best = useSky((s) => s.best);
  const count = unlocked(best, g.to);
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
    <group name={(districtGates.includes(g) ? 'Wijkpoort ' : 'Portal ') + titleFor(g.to)} ref={group} position={[x, 0, z]}>
      {!locked && <LevelLanes count={count} scores={levels.map((n) => best[scoreKey(g.to, n)] ?? 0).join('')} />}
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
export function personalTrip(p: PlayerRuntime, to: number) {
  if (useSettings.getState().split && useGame.getState().players.filter((k) => !k.bot && !k.asleep).length > 1) {
    requestTrip(p, to, (p.slot % 2 ? 1 : -1) * .92, 6 + Math.floor(p.slot / 2) * 1.5);
    return true;
  }
  return false;
}
export function Portals({ anchor }: { anchor: number }) {
  useCampaign(s => s.chapter);
  const a = zone(anchor);
  const returns = useMemo(() => new WeakMap<PlayerRuntime, Doorway>(), []);
  const [active, show] = useState(false);
  const [extra, setExtra] = useState(0);
  const history = useMemo(() => new WeakMap<PlayerRuntime, { x: number; z: number }>(), []);
  useLayoutEffect(
    () => () => {
      for (const slot of Object.keys(useSky.getState().slots)) setRun(+slot);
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
    let mask = 0;
    const scores = useSky.getState().best;
    // The first four courses supply the live windows. Stream the others on
    // approach, and keep each child's separate checkpoint world alive.
    const retain = (id: number, level: number) => {
      if (level > 1) mask |= 1 << (-id + (level - 2) * 10);
    };
    for (const slot of Object.keys(useSky.getState().slots)) if (!players.has(+slot)) setRun(+slot);
    for (const p of players.values()) {
      const body = p.getBody();
      const current = skyAt(p.position.x + a.x);
      if (!p.bot && current) {
        needed = true;
        retain(current, levelAt(p.position.x + a.x));
      }
      if (!body || p.bot || p.asleep || game.players.find((k) => k.slot === p.slot)?.picking) {
        history.delete(p);
        continue;
      }
      const pos = body.translation(),
        x = pos.x + a.x,
        z = pos.z + a.z,
        prev = history.get(p);
      const area = skyAt(x);
      if (area && !canEnter(area)) {
        moveTo(p, hubX - a.x, 5 - a.z);
        history.delete(p);
        returns.delete(p);
        continue;
      }
      if (!area) {
        returns.delete(p);
        for (const g of districtGates) if (canEnter(g.to) && Math.hypot(x - g.x, z - g.z) < (active ? 17 : 11)) {
          needed = true;
          for (let n = 2; n <= unlocked(scores, g.to); n++) retain(g.to, n);
        }
      }
      if (area || Math.hypot(x - lift.x, z - lift.z) < (active ? 9 : 5)) needed = true;
      if (area === -1 && (pos.y < -2 || Math.abs(x - hubX) > 18 || z < -10 || z > 14)) {
        moveTo(p, hubX - a.x, 5 - a.z);
        history.delete(p);
        continue;
      }
      const run = useSky.getState().slots[p.slot];
      const level = levelAt(x);
      if (run?.id !== area || (area && run?.level !== level)) setRun(p.slot, area ? fresh(area, level) : undefined);
      if (area === -1) {
        for (const g of gates)
          if (g.to !== -1 && canEnter(g.to) && Math.hypot(x - g.x, z - g.z) < 7) {
            for (let n = 2; n <= unlocked(scores, g.to); n++) retain(g.to, n);
          }
      } else if (area) {
        retain(area, level);
        if (z < -68 && level < 3) retain(area, level + 1);
      }
      if (area === -1 && z > 7) approach.add(-1);
      const shift = levelX(0, level);
      const gate = prev && crossing(prev.x - shift, prev.z, x - shift, z, pos.y, area ? gates : districtGates);
      const hitX = gate && prev ? prev.x + ((x - prev.x) * (gate.z - prev.z)) / (z - prev.z) : x;
      if (prev) {
        prev.x = x;
        prev.z = z;
      } else history.set(p, { x, z });
      const near = (cx: number, cz: number) => pos.y < 2 && pos.y > 0 && Math.hypot(x - cx, z - cz) < 1.7;
      const enter = near(lift.x, lift.z);
      const leave = near(hubX, 10);
      const home = run?.finished && run.id === area && run.level === level && adventures.find((d) => d.id === area);
      const next = home && level < 3 && near(home.x + shift + 3, -86);
      const replay = home && !next && requestReplay(p, run, dt);
      const finish = next || replay || (home && near(home.x + shift - (level < 3 ? 3 : 0), -86));
      if (!gate && !enter && !leave && !finish) continue;
      if (gate && !canEnter(gate.to)) continue;
      const group = useSettings.getState().split ? [p] : [...players.values()].filter((q) => !q.bot && !q.asleep);
      if (group.some(q => q !== p && Math.hypot(q.position.x - pos.x, q.position.z - pos.z) > 5)) continue;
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
      const sameCourse = next || replay;
      const localExit = (gate?.to === -1 || (finish && !sameCourse)) && returns.get(p);
      const target = leave || localExit ? undefined : sameCourse ? area : (gate?.to ?? -1);
      const entryLevel = gate && gate.to !== -1 ? laneFor(hitX - gate.x, unlocked(scores, gate.to)) : 1;
      const targetLevel = replay ? level : next ? level + 1 : entryLevel;
      if (target) retain(target, targetLevel);
      const tx = localExit ? localExit.x : leave ? lift.x : levelX(sameCourse ? home.x : (gate?.exitX ?? hubX), targetLevel);
      const landing = gate?.to === -1 ? -2.8 : 0.35;
      const tz = localExit ? localExit.z + 3.2 : leave ? lift.z + 3.5 : replay || gate ? landing : enter ? 6 : 1;
      needed = true;
      if (leave) approach.add(-1);
      for (const [i, q] of group.entries()) {
        if (gate && districtGates.includes(gate)) returns.set(q, gate);
        else if (!sameCourse) returns.delete(q);
        const taken =
          group.length === 1 &&
          [...players.values()].some((other) => other !== q && Math.hypot(other.position.x + a.x - tx, other.position.z + a.z - tz) < 1.25);
        const off = group.length === 1 ? (taken ? (q.slot % 2 ? 1.65 : -1.65) : 0) : (i % 2 ? 1 : -1) * 0.92;
        moveTo(q, tx - a.x + off, tz - a.z + Math.floor(i / 2) * 1.5);
        setRun(q.slot, target ? fresh(target, targetLevel) : undefined);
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
    if (mask !== extra) setExtra(mask);
  }, -2);
  return (
    <>
      <group position={[lift.x - a.x, 0, lift.z - a.z]}>
        <Lift home={false} />
      </group>
      {districtGates.filter(g => canEnter(g.to)).map(g => (
        <Arch key={g.to} door={g} anchor={anchor} locked={false} />
      ))}
      {active && (
        <DistrictModels name="Sky" x={0} z={0}>
          <group position={[hubX - a.x, 0, -a.z]} name="Sky Wolkenhaven">
            <Station />
            <group position={[0, 0, 10]}>
              <Lift home />
            </group>
          </group>
          {adventures.map(({ id, name, x }, i) => {
            if (!canEnter(id)) return null;
            const Challenge = [Forest, Temple, Mine, Fair][i];
            return levels.map((level) => {
              if (level !== 1 && !(extra & (1 << (-id + (level - 2) * 10)))) return null;
              const cx = levelX(x, level) - a.x;
              return (
                <DistrictModels key={scoreKey(id, level)} name={'Sky ' + name + (level === 1 ? '' : ' ' + level)} x={cx} z={-a.z}>
                  <Course id={id} x={cx} z={-a.z} level={level}>
                    <Challenge level={level} />
                  </Course>
                  <Exit x={0} z={3} />
                </DistrictModels>
              );
            });
          })}
          {gates
            .filter((g) => g.to !== -1)
            .map((g) => (
              <Arch key={g.to} door={g} anchor={anchor} locked={!canEnter(g.to)} />
            ))}
        </DistrictModels>
      )}
    </>
  );
}
