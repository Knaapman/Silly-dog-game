import { useEffect, useMemo, useRef } from 'react';
import { Group, Vector3 } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { playGiggle, playBoing, playPop } from '../audio';
import { emit, burstConfetti, ring } from '../fx';
import { hintLayer, viewFor } from '../views';
import { LabelSprite } from '../nameplates';
import { makeCue } from '../noiseCue';
import type { SourceId } from '../input';
import { controls, take, playing } from './Interactions';
import { Parts, sea, cherry, milk, ink, gold, sky } from '../yard/toys';
import { decor, resident } from './gardenArt';
import { makeToy } from './toyArt';
import { hiddenKids } from './hidden';
import { inPlaySession } from './busy';

const colors = [cherry, '#ff589c', gold, sea];
const seats = [-6, -2, 2, 6];
const islands = Array.from({ length: 8 }, (_, i) => new Vector3(Math.sin((i * Math.PI) / 4) * 5.8, 0, Math.cos((i * Math.PI) / 4) * 5.8));
islands.push(new Vector3());
function invitation(game: number) {
  if (game === 1) return makeToy('balloon');
  if (game === 3) return decor(10);
  const m = new Parts();
  if (!game) {
    m.disc(cherry, [0, 0, 0], 0.84, 0.22);
    for (const d of [-1, 0, 1]) m.oval(gold, [0.38 * d, 0.36, 0], [0.23, d ? 0.36 : 0.68, 0.21]);
  } else {
    m.oval(milk, [0, 0.33, 0], [0.65, 0.53, 0.57]);
    m.oval(cherry, [0, 0.83, 0], [0.17, 0.23, 0.26]);
    m.oval(gold, [0, 0.29, 0.55], [0.23, 0.13, 0.19]);
    for (const x of [-0.26, 0.26]) m.oval(ink, [x, 0.45, 0.51], [0.068, 0.085, 0.066]);
  }
  return m.merge();
}
function cover(i: number) {
  const m = new Parts();
  if (i % 3 === 0) {
    for (const x of [-0.62, 0, 0.62]) m.oval(x ? sea : '#78c437', [x, 0.79, 0], [0.88, x ? 0.84 : 1.28, 1]);
  } else {
    const h = i % 3 === 1 ? 1.7 : 2.55;
    m.box(i % 3 === 1 ? '#bd774a' : sky, [0, h / 2, 0], [2.12, h, 1.58], 0.12);
    for (const d of [-1, 1]) {
      if (h < 2) m.rod(milk, [-0.93, 0.84 + d * 0.7, 0.83], [0.93, 0.84 - d * 0.7, 0.83], 0.089);
      else {
        m.box(milk, [0.49 * d, 1.26, 0.8], [0.9, 2.29, 0.1], 0.04);
        m.oval(gold, [d * 0.21, 1.28, 0.92], [0.13, 0.13, 0.12]);
      }
    }
  }
  return m.merge();
}
function session() {
  return {
    mode: -1,
    start: 0,
    end: 0,
    join: new Set<PlayerRuntime>(),
    last: new Map<PlayerRuntime, number>(),
    mask: new Map<PlayerRuntime, number>(),
    seeker: 0,
    hat: -1,
    ready: true,
    bot: new Vector3(),
    points: 0,
    found: new Set<number>(),
    round: 0,
    ball: [0, 1].map(() => ({ at: new Vector3(), vel: new Vector3(), wait: 0 }))
  };
}
function release(p: PlayerRuntime) {
  if (hiddenKids.delete(p)) p.hold(null);
}
function leave(p: PlayerRuntime) {
  inPlaySession.delete(p);
  release(p);
}
export function PlaySessions({ area }: { area: number }) {
  return area === -1 ? (
    <Field x={38} z={14} area={area} />
  ) : area === -3 ? (
    <Field x={49} z={-13} area={area} />
  ) : area === -9 ? (
    <Field x={-46} z={-33} area={area} />
  ) : null;
}
function Field({ x, z, area }: { x: number; z: number; area: number }) {
  const root = useRef<Group>(null),
    s = useMemo(session, []);
  const cues = useMemo(() => [0, 1, 2, 3].map(() => makeCue()), []);
  const art = useMemo(() => [...seats.map((_, i) => invitation(i)), resident(gold), ...Array.from({ length: 3 }, (_, i) => cover(i))], []);
  const veil = useMemo(() => document.createElement('div'), []);
  useEffect(() => {
    veil.style.cssText =
      'display:none;pointer-events:none;position:fixed;place-items:center;background:#314362;color:white;font:900 12vmin sans-serif;z-index:2';
    document.body.append(veil);
    return () => {
      s.join.forEach(leave);
      veil.remove();
      cues.forEach(cue => cue.map.dispose());
      art.forEach((a) => a.dispose());
    };
  }, [art, cues, s, veil]);
  const spots = useMemo(() => islands.map((v) => v.clone().add(new Vector3(x, 0, z))), [x, z]);
  useGameFrame((_, dt) => {
    if (!root.current) return;
    const [signs, hints, lava, rocks, balls, hat, bot, hides, meter] = root.current.children;
    const t = gameClock.time;
    if (veil.style.display !== 'none') veil.style.display = 'none';
    if (!dt) return;
    if (s.mode < 0 && !players.size) {
      root.current.visible = false;
      return;
    }
    root.current.visible = true;
    for (const hint of hints.children) hint.visible = false;
    const showHint = (p: PlayerRuntime, dx: number, dz: number) => {
      const hint = hints.children[p.slot];
      hint.position.set(dx, 3, dz);
      hint.visible = true;
      cues[p.slot].paint(p.source as SourceId, p.slot);
    };
    for (const p of s.join) {
      if (players.get(p.slot) !== p || !playing(p) || Math.hypot(p.position.x - x, p.position.z - z) > 14) {
        leave(p);
        s.join.delete(p);
        s.mask.delete(p);
        s.last.delete(p);
        s.found.delete(p.slot);
      }
    }
    if (s.mode >= 0 && (!s.join.size || t > s.end)) {
      for (const p of s.join) {
        leave(p);
        burstConfetti(p.position, 16, 4);
      }
      const next = s.seeker + 1;
      Object.assign(s, session(), { seeker: next });
    }
    for (const p of players.values()) {
      if (!playing(p) || !canBoard(p) || s.join.has(p)) continue;
      const n = seats.findIndex((dx) => Math.hypot(p.position.x - x - dx, p.position.z - z - 8) < 2.05);
      if (n < 0 || (area !== -1 && n !== 0)) continue;
      showHint(p, seats[n], 8);
      if (!take(p, 'noise')) continue;
      if (s.mode < 0) {
        s.mode = n;
        s.start = t;
        s.end = t + [60, 90, 90, 100][n];
        s.hat = p.slot;
        s.bot.set(x, 0, z);
        s.round = t;
        s.ball.forEach((b, j) => {
          b.at.set(x + (j ? 2 : -2), 2, z + 6);
          b.vel.set(0, 4, -0.68);
        });
      }
      s.join.add(p);
      inPlaySession.add(p);
      playPop(p.position);
      emit('heart', p.position, { count: 6 });
    }
    const kids = [...s.join];
    signs.children.forEach((g, j) => {
      g.visible = !j || area === -1;
      g.children[1].position.y = 0.86 + 0.36 * Math.abs(Math.sin(t * 2 + j));
      g.scale.setScalar(s.mode === j ? 1.26 : s.mode < 0 ? 1 : 0.64);
    });
    lava.visible = rocks.visible = s.mode === 0;
    balls.visible = s.mode === 1;
    hat.visible = s.mode === 2;
    bot.visible = kids.length === 1 && s.mode === 2;
    hides.visible = s.mode === 3;
    meter.visible = s.mode >= 0;
    root.current.userData = { mode: s.mode, score: s.points, kids: kids.length, hat: s.hat, hidden: s.mask.size };
    if (s.mode < 0) return;
    meter.scale.x = Math.max(0.01, (s.end - t) / (s.end - s.start));
    const reward = (v: Vector3) => {
      s.points++;
      ring(v, { radius: 1.6, color: gold });
      if (s.points % 5 === 0) burstConfetti(v, 18, 4);
    };
    if (s.mode === 0) {
      for (const p of kids) {
        if (!p.grounded || !canBoard(p)) continue;
        const n = spots.findIndex(
          (v, i) => Math.hypot(v.x - p.position.x, v.z - p.position.z) < (area === -3 ? 1.72 : 2.1) + 0.14 * Math.sin(i + 2 * t)
        );
        if (n >= 0 && s.last.get(p) !== n) {
          s.last.set(p, n);
          reward(p.position);
          if (area === -9) p.hop(11);
        } else if (n < 0 && Math.hypot(p.position.x - x, p.position.z - z) < 8.15 && s.last.get(p) !== -1) {
          s.last.set(p, -1);
          playBoing(p.position);
          p.hop(9);
          emit('star', p.position, { count: 6, color: gold });
        }
      }
      rocks.children.forEach((o, j) => o.scale.setScalar((area === -3 ? 1.72 : 2.1) + 0.14 * Math.sin(j + 2 * t)));
    }
    if (s.mode === 1)
      s.ball.forEach(({ at, vel }, j) => {
        const b = s.ball[j],
          o = balls.children[j];
        o.visible = !j || s.points >= 10;
        if (!o.visible) return;
        vel.y -= 6 * dt;
        at.addScaledVector(vel, dt);
        if (at.y < 0.59) {
          at.y = 0.59;
          vel.y = 4.8;
          vel.x = (x - at.x) * 0.55;
          vel.z = (z - at.z) * 0.55;
        }
        if (Math.hypot(at.x - x, at.z - z) > 7) {
          vel.x = (x - at.x) * 0.58;
          vel.z = (z - at.z) * 0.58;
        }
        for (const p of kids) {
          if (
            t < b.wait ||
            at.y > p.position.y + 2.25 ||
            at.y < p.position.y - 0.5 ||
            Math.hypot(at.x - p.position.x, at.z - p.position.z) > 1.92
          )
            continue;
          b.wait = t + 0.72;
          vel.set(2 * Math.sin(p.facing), 7.2, 2 * Math.cos(p.facing));
          reward(at);
          playBoing(at);
          break;
        }
        o.position.copy(at);
        o.position.x -= x;
        o.position.z -= z;
      });
    if (s.mode === 2) {
      const solo = kids.length === 1;
      if (solo) {
        const dest = s.hat === -1 ? kids[0].position : spots[Math.floor((t - s.start) / 3) % 8];
        s.bot.addScaledVector(dest.clone().sub(s.bot).normalize(), dt * 3.1);
        bot.position.set(s.bot.x - x, 0, s.bot.z - z);
      }
      const all = kids.map((p) => ({ slot: p.slot, pos: p.position }));
      if (solo) all.push({ slot: -1, pos: s.bot });
      const it = all.find((p) => p.slot === s.hat) ?? all[0];
      s.hat = it.slot;
      hat.position.set(it.pos.x - x, it.pos.y + 1.65, it.pos.z - z);
      const touched = all.find((q) => q !== it && it.pos.distanceTo(q.pos) < 2.15);
      if (!touched) s.ready = true;
      if (touched && s.ready) {
        s.hat = touched.slot;
        s.ready = false;
        reward(touched.pos);
        playGiggle(touched.pos);
      }
    }
    if (s.mode === 3) {
      const seeker = kids[s.seeker % kids.length],
        age = t - s.round;
      const view = viewFor(seeker.slot);
      hat.visible = kids.length > 1;
      hat.position.set(seeker.position.x - x, seeker.position.y + 1.6, seeker.position.z - z);
      if (age < 10 && kids.length > 1 && view && view.members.length <= 1) {
        const r = view.rect;
        Object.assign(veil.style, {
          display: 'grid',
          left: r.x * 100 + '%',
          top: r.y * 100 + '%',
          width: r.w * 100 + '%',
          height: r.h * 100 + '%'
        });
        veil.textContent = String(Math.ceil(10 - age));
      }
      if (age < 10 && Math.floor(age) !== Math.floor(age - dt)) ring(seeker.position, { radius: 1.6, color: gold });
      if (s.mask.has(seeker)) {
        release(seeker);
        s.mask.delete(seeker);
      }
      for (const p of kids) {
        if (p === seeker || s.found.has(p.slot)) continue;
        const n = s.mask.get(p);
        if (n === undefined) {
          const i = spots.findIndex((v) => p.position.distanceTo(v) < 2.05);
          if (i >= 0 && canBoard(p)) {
            showHint(p, spots[i].x - x, spots[i].z - z);
          }
          if (i >= 0 && canBoard(p) && take(p, 'noise')) {
            s.mask.set(p, i);
            hiddenKids.add(p);
            p.hold(spots[i], true);
          }
        } else if (controls(p).pressed.jump) {
          release(p);
          s.mask.delete(p);
        } else if (age > 10 && spots[n].distanceTo(seeker.position) < 2.25) {
          release(p);
          s.mask.delete(p);
          s.found.add(p.slot);
          reward(spots[n]);
          playGiggle(spots[n]);
        } else if (age > 30 && take(p, 'noise')) emit('star', spots[n], { count: 9, up: 6 });
      }
      if (kids.length === 1) {
        const v = spots[(s.seeker * 5 + 2) % spots.length];
        if (Math.floor(age * 2) !== Math.floor((age - dt) * 2)) emit('star', v, { count: 2, up: 4 });
        if (seeker.position.distanceTo(v) < 2.2) {
          s.seeker++;
          reward(v);
          playGiggle(v);
        }
      } else if (s.found.size === kids.length - 1 || age >= 45) {
        kids.forEach(release);
        s.mask.clear();
        s.found.clear();
        s.seeker++;
        s.round = t;
      }
    }
  }, -2);
  return (
    <group name="Speelveld" ref={root} position={[x, 0, z]}>
      <group>
        {seats.map((dx, i) => (
          <group position={[dx, 0, 8]} key={i}>
            <mesh position-y={0.09}>
              <cylinderGeometry args={[1.49, 1.61, 0.14, 18]} />
              <meshLambertMaterial color={colors[i]} />
            </mesh>
            <mesh geometry={art[i]}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <group>
        {cues.map((cue, slot) => (
          <LabelSprite key={slot} visible={false} scale={[1.4, 1.4, 1]} layers-mask={1 << hintLayer(slot)}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
          </LabelSprite>
        ))}
      </group>
      <mesh visible={false} position-y={0.05}>
        <cylinderGeometry args={[8.2, 8.2, 0.06, 36]} />
        <meshBasicMaterial color="#ff793a" />
      </mesh>
      <group visible={false}>
        {islands.map((v, i) => (
          <mesh key={i} position={[v.x, 0.11, v.z]}>
            <cylinderGeometry args={[1, 1, 0.05, 12]} />
            <meshLambertMaterial color={area === -3 ? gold : area === -9 ? sea : sky} />
          </mesh>
        ))}
      </group>
      <group visible={false}>
        {s.ball.map((_, i) => (
          <mesh key={i} geometry={art[1]} scale={1.4}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh geometry={art[2]} visible={false}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={art[4]} visible={false}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group visible={false}>
        {islands.map((v, i) => (
          <mesh key={i} position={v} geometry={art[5 + (i % 3)]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.22, 10]} visible={false}>
        <boxGeometry args={[14, 0.12, 0.32]} />
        <meshBasicMaterial color={gold} />
      </mesh>
    </group>
  );
}
