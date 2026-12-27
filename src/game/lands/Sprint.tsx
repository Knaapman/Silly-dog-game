import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { playBell, playCheer } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { PLAYER_COLORS } from '../config';
import { hintLayer } from '../views';
import { makeToys, type Toys } from './sprint-toys';
import { aimIndex, comet, craneX, duet, hatchAt, newRound, playLeg, showCollection, swell } from './sprint-play';
import { bestTime, courses, finish, inside, sprintStats } from './courses';
import { useGame } from '../store';
import { racing } from '../play/busy';
import { Model } from '../village/market-models';

function startFlag() {
  const m = new Model();
  const pole = '#393354';
  m.rod(pole, [-1.42, 0, 0], [-1.42, 2.95, 0], 0.083);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 3; j++) m.box((i + j) % 2 ? pole : '#fff8d8', [-1.27 + 0.29 * i, 2.82 - j * 0.29, 0], [0.293, 0.294, 0.096]);
  for (const r of [1.64, 1.3])
    m.add(r > 1.5 ? '#ffb920' : '#324280', new T.CylinderGeometry(r, r, 0.06, 28), [0, r > 1.5 ? 0.046 : 0.086, 0], [0, 0, 0]);
  m.box('#fff7d9', [0, 0.139, 0.24], [0.24, 0.04, 0.84]);
  for (const side of [-1, 1]) m.box('#fff7d9', [side * 0.3, 0.139, -0.29], [0.92, 0.045, 0.24], 0, [0, -side * 0.75, 0]);
  return m.finish();
}
function badge() {
  const c = document.createElement('canvas');
  c.width = 448;
  c.height = 100;
  const ctx = c.getContext('2d')!,
    map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  let prev = '';
  function paint(text: string, border: string) {
    if (text + border === prev) return;
    prev = text + border;
    ctx.clearRect(0, 0, 448, 100);
    ctx.fillStyle = '#192d51';
    ctx.strokeStyle = border;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(6, 7, 436, 86, 42);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'white';
    ctx.font = 'bold 45px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 224, 51, 394);
    map.needsUpdate = true;
  }
  return { map, paint };
}
const format = (v: number) => v.toFixed(1).replace('.', ',');

type Props = { id: number; toys: Toys; running: Set<number> };

// Alternate paths in the demonstration. A child who approaches the eggs
// from the far side can play with them even without starting a timed run.
function Invitation({ id, toys, running }: Props) {
  const root = useRef<T.Group>(null);
  const ready = useRef([0, 0]);
  const c = courses[id],
    [x, y, z] = c.points[0],
    [a, b, d] = c.points[1];
  const fork = c.forks?.[1];
  const pair = duet(c);
  useGameFrame((_, dt) => {
    const g = root.current!;
    const t = gameClock.time;
    const phase = t * 0.36;
    const u = phase % 1;
    const other = Math.floor(phase) % 2 === 1;
    const [ball, first, second] = g.children;
    first.visible = t >= ready.current[0];
    if (fork) second.visible = t >= ready.current[1];
    if (c.game === 'robot') second.position.x = a + craneX(t);
    const aim = (fork || pair) && second.visible && (other || !first.visible) ? second : first;
    ball.visible = aim.visible;
    ball.position.set(
      x + (aim.position.x - x) * u,
      y + (aim.position.y + 0.36 - y) * u + Math.abs(Math.sin(u * Math.PI * 3)) * 1.5,
      z + (aim.position.z - z) * u
    );
    first.rotation.z = 0.18 * Math.sin(t * 5);
    first.scale.setScalar(aim === first && u > 0.87 ? 0.72 : 1);
    if (fork || pair) second.scale.setScalar(aim === second && u > 0.87 ? 0.72 : 1);
    g.visible = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || running.has(p.slot) || Math.hypot(p.position.x - x, p.position.z - z) >= 18) continue;
      g.visible = true;
      if (!dt || !fork || !canBoard(p) || useGame.getState().players.some((child) => child.slot === p.slot && child.picking)) continue;
      const twin = inside(fork, p.position);
      const shell = twin ? second : first;
      if (!shell.visible || (!twin && !inside(c.points[1], p.position))) continue;
      hatchAt(p, twin ? fork : c.points[1], twin);
      ready.current[Number(twin)] = t + 6;
      shell.visible = false;
    }
  });
  return (
    <group ref={root}>
      <mesh>
        <sphereGeometry args={[0.38, 10, 8]} />
        <meshBasicMaterial color="#fff881" />
      </mesh>
      <mesh position={[a - (c.game === 'choir' ? 0.68 : 0), b - 0.36, d]} geometry={toys.target}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {pair && (
        <mesh position={[a + 0.68, b + (c.game === 'robot' ? 0.81 : -0.36), d]} geometry={toys.extra}>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      {fork && (
        <mesh position={[fork[0], fork[1] - 0.36, fork[2]]} geometry={toys.extra}>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
      {[0.22, 0.39, 0.56, 0.73].map((k) => (
        <mesh key={k} position={[x + (a - x) * k, y + (b - y) * k - 0.25, z + (d - z) * k]}>
          <sphereGeometry args={[0.17, 8, 6]} />
          <meshBasicMaterial color="#fff6bd" />
        </mesh>
      ))}
    </group>
  );
}

function Racer({ id, slot, toys, running }: Props & { slot: number }) {
  const course = courses[id],
    points = course.points,
    [sx, , sz] = points[0];
  const group = useRef<T.Group>(null),
    timer = useRef<T.Sprite>(null),
    pointer = useRef<T.Mesh>(null),
    target = useRef<T.Mesh>(null),
    pad = useRef<T.Mesh>(null),
    extra = useRef<T.Mesh>(null),
    preview = useRef<T.Mesh>(null);
  const collection = useRef<T.Group>(null),
    field = useRef<T.Group>(null);
  const label = useMemo(badge, []);
  const stats = useMemo(() => sprintStats(course), [course]);
  useEffect(
    () => () => {
      stats.end();
      label.map.dispose();
    },
    [stats, label]
  );
  const run = useRef({
    index: 0,
    start: 0,
    finish: 0,
    message: '',
    armed: true,
    owner: undefined as PlayerRuntime | undefined,
    round: newRound(),
    closest: Infinity,
    away: 0
  });
  const color = PLAYER_COLORS[slot];
  useEffect(() => {
    const state = run.current;
    return () => { if (state.owner) racing.delete(state.owner); };
  }, []);
  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const p = players.get(slot),
      s = run.current,
      now = gameClock.time;
    const root = group.current;
    running.delete(slot);
    root.visible = false;
    root.userData.next = 0;
    if (!p || p.bot || p.asleep || s.owner !== p) {
      if (s.owner) racing.delete(s.owner);
      if (s.index) stats.end();
      s.index = s.finish = 0;
      s.armed = true;
      s.owner = p;
      return;
    }
    const pos = p.position;
    if (Math.hypot(pos.x - sx, pos.z - sz) > 3) s.armed = true;
    const free = canBoard(p) && !useGame.getState().players.some((child) => child.slot === slot && child.picking);
    if (s.armed && free && inside(points[0], pos)) {
      stats.start();
      racing.add(p);
      Object.assign(s, { message: '', start: now, index: 1, finish: 0, armed: false, round: newRound(), closest: Infinity, away: 0 });
      ring(pos, { color, radius: 3 });
      playBell(pos);
    }
    if (!s.index && now >= s.finish) return;
    const round = s.round;
    const advance = s.index && free ? playLeg(course, round, s.index, p, now, dt) : 0;
    if (advance) {
      emit('chunk', pos, { color: [color, '#fff6b8'], count: 12, up: 5 });
      s.closest = Infinity;
      s.index = advance;
      if (s.index === points.length) {
        const score = finish(id, slot, now - s.start);
        stats.end(score);
        racing.delete(p);
        s.index = 0;
        s.finish = now + 5;
        s.message = (score.gold ? '★ ' : '⚑ ') + format(score.time) + ' s   ' + (score.best ? 'Nieuw!' : '↑ ' + format(bestTime(id, slot)));
        burstConfetti(pos, score.gold ? 64 : 30, 4);
        playCheer();
      }
    }
    const aim = aimIndex(course, round, s.index);
    const [x, y, z, r] = points[aim];
    const distance = Math.hypot(pos.x - x, pos.z - z);
    s.closest = Math.min(distance, s.closest);
    if (s.index) s.away = distance > 31 ? s.away + dt : 0;
    if (s.index && s.away > 3) {
      racing.delete(p);
      stats.end();
      s.index = 0;
      s.round = newRound();
      s.message = '↶  Terug naar ⚑';
      s.finish = now + 4;
    }
    if (s.index) running.add(slot);
    root.visible = true;
    root.userData.next = s.index;
    root.userData.bonus = s.round.bonus;
    root.userData.picks = s.round.picks;
    root.userData.message = s.message;
    const parts = collection.current!.children;
    showCollection(course, s.round, p, parts, now, s.finish);
    for (const obj of parts) {
      obj.layers.set(hintLayer(slot));
      (obj as T.Mesh).geometry = obj.userData.right ? toys.extra : toys.target;
    }
    field.current!.children.forEach((obj, i) => {
      obj.layers.set(hintLayer(slot));
      obj.visible = s.index > 0 && s.index <= 3 && i + 1 !== aim && !round.picks.includes(i + 1);
    });
    const sign = timer.current!,
      arrow = pointer.current!,
      toy = target.current!,
      base = pad.current!,
      alt = extra.current!,
      next = preview.current!;
    for (const obj of root.children) obj.layers.set(hintLayer(slot));
    const lost = distance > s.closest + 5 || distance > 23;
    sign.visible = !s.index || lost;
    sign.position.set(pos.x, pos.y + (course.game === 'choir' ? 3.35 : 2.55), pos.z);
    arrow.visible = toy.visible = base.visible = !!s.index;
    alt.visible = next.visible = false;
    if (!s.index) {
      if (s.away > 3) {
        const back = Math.atan2(sx - pos.x, sz - pos.z);
        arrow.visible = true;
        arrow.position.set(pos.x + Math.sin(back) * 1.8, pos.y + 0.72, pos.z + Math.cos(back) * 1.8);
        arrow.rotation.set(Math.PI / 2, back, 0, 'YXZ');
      }
      label.paint(s.message, color);
      return;
    }
    if (lost) label.paint(s.away ? '↶  ' + Math.ceil(3 - s.away) : '↶  ' + s.index + ' / ' + (points.length - 1), color);
    // If the child falls off a climb, point back to a reachable step
    // without erasing any of the collected toys.
    let step = aim;
    while (step > 1 && y > pos.y + 2.7 && points[step][1] > pos.y + 1.85) step--;
    // A diagonal straight to the last ghost drops a child beside
    // the ramp. Show the turn on stage without adding a mandatory gate.
    const ramp = course.game === 'choir' && aim === points.length - 1 && pos.y > 2.7 && pos.x > -31.6;
    const [tx, ty, tz] = ramp ? [-33, 3.7, 18] : points[step];
    const a = Math.atan2(tx - pos.x, tz - pos.z);
    if (step !== aim) {
      alt.visible = true;
      alt.position.set(tx, ty - 0.36, tz);
      alt.scale.setScalar(0.72);
    } else alt.scale.setScalar(1);
    arrow.position.set(pos.x + Math.sin(a) * 1.8, pos.y + 0.72, pos.z + Math.cos(a) * 1.8);
    arrow.rotation.set(Math.PI / 2 - Math.atan2(ty - pos.y, Math.hypot(tx - pos.x, tz - pos.z)), a, 0, 'YXZ');
    toy.position.set(x, y - 0.36 + 0.11 * Math.sin(now * 5), z);
    toy.rotation.z = 0.15 * Math.sin(now * 5);
    base.position.set(x, y - 0.43 + slot * 0.018, z);
    base.scale.setScalar(r * (0.84 + 0.07 * Math.sin(now * 5)));
    const choice = course.forks?.[s.index];
    if (choice) {
      alt.visible = true;
      alt.position.set(choice[0], choice[1] - 0.36, choice[2]);
    }
    if (course.game === 'flock') {
      toy.geometry = s.index <= 3 ? toys.target : toys.extra;
      next.geometry = toys.extra;
    }
    if (course.game === 'robot') {
      alt.visible = true;
      alt.position.set(x + craneX(now), y + 0.81, z);
    }
    if (ramp) {
      next.visible = true;
      next.scale.setScalar(0.8);
      next.position.set(tx, ty, tz);
    }
    if (course.game === 'choir') {
      toy.position.x -= 0.68;
      alt.visible = true;
      alt.position.copy(toy.position);
      alt.position.x += 1.36;
      alt.rotation.z = -toy.rotation.z;
    }
    if (course.game === 'bowling' && s.index <= 4) {
      alt.visible = true;
      alt.position.copy(round.ball);
      alt.scale.setScalar(0.3 + round.roll);
      alt.rotation.x = now * 6;
    }
    if (course.game === 'comets' && round.comet !== s.index) {
      alt.visible = true;
      alt.position.set(...comet(points[s.index - 1], points[s.index], now));
      alt.rotation.z = 0.2 * Math.sin(now * 4);
    }
    if (course.game === 'tide' && s.index >= 3 && s.index <= 6) {
      const high = swell(now);
      toy.scale.setScalar(high ? 1.22 : 0.75);
      if (high && Math.floor(now * 10) !== Math.floor((now - dt) * 10))
        emit('drop', [x, y, z], { color: ['#25dfff', '#fffaff'], count: 6, up: 6, speed: 1.4 });
    } else toy.scale.setScalar(1);
    if (s.index + 1 < points.length && course.game !== 'hatch' && !(course.game === 'flock' && s.index <= 3)) {
      const [u, v, w] = points[s.index + 1];
      next.visible = true;
      next.scale.setScalar(round.skip === s.index ? 1 : 0.48);
      next.position.set(u, v - 0.4, w);
    }
  });
  return (
    <group name={'Sprint ' + slot} ref={group} visible={false}>
      <group ref={collection}>
        {(duet(course) || course.game === 'flock' || course.game === 'comets') &&
          Array.from({ length: course.game === 'flock' ? 3 : points.length - 1 }, (_, i) => (
            <mesh key={i} geometry={toys.target}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
      </group>
      <group ref={field}>
        {course.game === 'flock' &&
          points.slice(1, 4).map(([x, y, z], i) => (
            <mesh key={i} geometry={toys.target} position={[x, y - 0.35, z]}>
              <meshLambertMaterial vertexColors />
            </mesh>
          ))}
      </group>
      <sprite ref={timer} scale={[3.8, 0.85, 1]} renderOrder={30}>
        <spriteMaterial map={label.map} depthTest={false} depthWrite={false} toneMapped={false} />
      </sprite>
      <mesh ref={pointer} renderOrder={20}>
        <coneGeometry args={[0.32, 0.81, 5]} />
        <meshBasicMaterial color={color} depthTest={false} transparent />
      </mesh>
      <mesh ref={pad} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.72, 1, 24]} />
        <meshBasicMaterial color={color} side={T.DoubleSide} />
      </mesh>
      <mesh ref={target} geometry={toys.target}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={extra} geometry={toys.extra}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={preview} geometry={toys.target} scale={0.48}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </group>
  );
}

export function Sprint({ id }: { id: number }) {
  const running = useMemo(() => new Set<number>(), [id]);
  const flag = useMemo(startFlag, []);
  const banner = useMemo(badge, []);
  const toys = useMemo(() => makeToys(courses[id].game), [id]);
  useEffect(
    () => () => {
      banner.map.dispose();
      flag.dispose();
      toys.target.dispose();
      toys.extra.dispose();
    },
    [flag, banner, toys]
  );
  const course = courses[id],
    [x, , z] = course.points[0],
    [a, , b] = course.points[1];
  banner.paint(course.name, '#ffb329');
  return (
    <group name={course.name}>
      <mesh position={[x, 0, z]} rotation-y={Math.atan2(x - a, z - b)} geometry={flag}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <sprite position={[x, 3.55, z]} scale={[4.45, 1, 1]}>
        <spriteMaterial map={banner.map} toneMapped={false} />
      </sprite>
      <Invitation id={id} toys={toys} running={running} />
      {[0, 1, 2, 3].map((slot) => (
        <Racer key={slot} slot={slot} id={id} toys={toys} running={running} />
      ))}
    </group>
  );
}
