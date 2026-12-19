import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard } from '../runtime';
import { playXylo, playBell, playCheer } from '../audio';
import { burstConfetti } from '../fx';
import { PLAYER_COLORS } from '../config';
import { getInput, type SourceId } from '../input';
import { bestTime, courses, finish, inside, sprintStats } from './courses';
import { useGame } from '../store';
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
function Racer({ id, slot }: { id: number; slot: number }) {
  const course = courses[id],
    [sx, , sz] = course.points[0];
  const group = useRef<T.Group>(null),
    timer = useRef<T.Sprite>(null),
    pointer = useRef<T.Group>(null),
    hoop = useRef<T.Mesh>(null),
    preview = useRef<T.Mesh>(null);
  const label = useMemo(badge, []);
  const stats = useMemo(() => sprintStats(course), [course]);
  useEffect(() => () => stats.end(), [stats]);
  const run = useRef({ index: 0, start: 0, finish: 0, message: '', armed: true });
  const color = PLAYER_COLORS[slot];
  useEffect(() => () => label.map.dispose(), [label]);
  useGameFrame((_, dt) => {
    if (!dt || !group.current || !timer.current || !pointer.current || !hoop.current || !preview.current) return;
    const p = players.get(slot),
      s = run.current,
      now = gameClock.time;
    const root = group.current;
    root.visible = false;
    if (!p || p.bot || p.asleep) {
      if (s.index) stats.end();
      s.index = 0;
      s.finish = 0;
      return;
    }
    const pos = p.position;
    const near = inside(course.points[0], pos);
    if (Math.hypot(pos.x - sx, pos.z - sz) > 3) s.armed = true;
    const free = canBoard(p) && !useGame.getState().players.some((child) => child.slot === slot && child.picking);
    if (near && s.armed && free && getInput(p.source as SourceId).pressed.jump) {
      stats.start();
      s.start = now;
      s.index = 1;
      s.finish = 0;
      s.armed = false;
      playBell(pos);
    }
    if (s.index && free && inside(course.points[s.index], pos)) {
      playXylo((s.index - 1) % 8, pos);
      if (++s.index === course.points.length) {
        const score = finish(id, slot, now - s.start);
        stats.end(score);
        s.index = 0;
        s.finish = now + 5;
        s.message = (score.gold ? '★ ' : '⚑ ') + format(score.time) + ' s' + (score.best ? '  ↑' : '');
        burstConfetti(pos, score.gold ? 64 : 30, 4);
        playCheer();
      }
    }
    if (s.index && Math.hypot(pos.x - course.points[s.index][0], pos.z - course.points[s.index][2]) > 31) {
      stats.end();
      s.index = 0;
    }
    if (!s.index && now >= s.finish && !near) return;
    root.visible = true;
    root.userData.next = s.index;
    timer.current.position.set(pos.x + (s.index ? 2.36 : 0), pos.y + 2.45, pos.z);
    pointer.current.visible = hoop.current.visible = !!s.index;
    preview.current.visible = !!s.index && s.index + 1 < course.points.length;
    if (!s.index) {
      const pb = bestTime(id, slot);
      label.paint(
        now < s.finish
          ? s.message
          : Number.isFinite(pb)
            ? '↑ ' + format(pb) + '  ★ ' + course.seconds + 's'
            : '↑ Start   ★ ' + course.seconds + 's',
        color
      );
      return;
    }
    const [x, y, z, r] = course.points[s.index];
    label.paint(s.index + '/' + (course.points.length - 1) + '   ' + format(now - s.start) + '  ★' + course.seconds, color);
    const a = Math.atan2(x - pos.x, z - pos.z);
    pointer.current.position.set(pos.x + Math.sin(a) * 1.88, pos.y + 0.72, pos.z + Math.cos(a) * 1.88);
    pointer.current.rotation.y = a;
    hoop.current.position.set(x, y + 0.3, z);
    hoop.current.scale.setScalar(r * 0.73);
    if (preview.current.visible) {
      const [u, v, w] = course.points[s.index + 1];
      preview.current.position.set(u, v + 0.21, w);
    }
  });
  return (
    <group name={'Sprint ' + slot} ref={group} visible={false}>
      <sprite ref={timer} scale={[3.8, 0.85, 1]} renderOrder={30}>
        <spriteMaterial map={label.map} depthTest={false} depthWrite={false} toneMapped={false} />
      </sprite>
      <group ref={pointer}>
        <mesh rotation-x={Math.PI / 2} renderOrder={20}>
          <coneGeometry args={[0.32, 0.81, 5]} />
          <meshBasicMaterial color={color} depthTest={false} transparent />
        </mesh>
      </group>
      <mesh ref={hoop}>
        <torusGeometry args={[1, 0.115, 7, 32]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={preview}>
        <torusGeometry args={[0.72, 0.083, 6, 24]} />
        <meshBasicMaterial color="#fff4b7" />
      </mesh>
    </group>
  );
}
export function Sprint({ id }: { id: number }) {
  const flag = useMemo(startFlag, []);
  const banner = useMemo(badge, []);
  useEffect(
    () => () => {
      banner.map.dispose();
      flag.dispose();
    },
    [flag, banner]
  );
  const course = courses[id],
    [x, , z] = course.points[0];
  banner.paint(course.name, '#ffb329');
  return (
    <group name={course.name}>
      <mesh position={[x, 0, z]} geometry={flag}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <sprite position={[x, 3.55, z]} scale={[4.45, 1, 1]}>
        <spriteMaterial map={banner.map} toneMapped={false} />
      </sprite>
      {[0, 1, 2, 3].map((slot) => (
        <Racer key={slot} slot={slot} id={id} />
      ))}
    </group>
  );
}
