import { LabelSprite } from '../nameplates';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard, vehicleOf, type PlayerRuntime } from '../runtime';
import { playBell, playCheer } from '../audio';
import { burstConfetti, emit, ring } from '../fx';
import { PLAYER_COLORS } from '../config';
import { hintLayer, viewFor } from '../views';
import { collectionToy, makeToys, type Toys } from './sprint-toys';
import { aimIndex, choirOffset, comet, craneX, duet, finaleSeconds, hatchAt, newRound, playLeg, showCollection, swell } from './sprint-play';
import {finishRace} from '../campaign/state';
import { bestTime, courses, finish, inside, sprintStats } from './courses';
import { inPlaySession, racing, sprintInvitation } from '../play/busy';
import { controls, playing, take } from '../play/Interactions';
import { useSky } from '../sky/state';
import { rumble, type SourceId } from '../input';
import { callKey } from '../noiseCue';
import { cheers, sprintCue } from './sprint-cue';
import { SprintHost, stageOffset } from './SprintHost';
import { SprintFinale } from './SprintFinale';

const format = (v: number) => v.toFixed(1).replace('.', ',');
type Props = { id: number; toys: Toys; running: Set<number> };

// Start with an unbroken visual link between the demonstration and the
// first real targets. The pads stay put, even if a quick player sets off.
function leapFromStage(actor: T.Object3D, x: number, z: number, offset: number, age: number) {
  const u = T.MathUtils.smoothstep(age, 0, .78);
  actor.position.set(
    T.MathUtils.lerp(x + stageOffset(x) + offset, actor.position.x, u),
    T.MathUtils.lerp(.62, actor.position.y, u) + 1.52 * Math.sin(Math.PI * u),
    T.MathUtils.lerp(z, actor.position.z, u)
  );
}

// On a shared camera two children can stand shoulder to shoulder on
// the same star. Give each action badge its own space and player colour.
function placeCue(sign: T.Sprite, p: PlayerRuntime, height: number, pulse: number) {
  const { x, y, z } = p.position;
  let shift = 0, scale = 1;
  for (const other of players.values()) {
    if (p === other || viewFor(p.slot) !== viewFor(other.slot) ||
      (!racing.has(other) && !sprintInvitation.has(other))) continue;
    const dx = x - other.position.x;
    const overlap = Math.min(3.9 - Math.abs(dx), 3.2 - Math.abs(z - other.position.z));
    if (overlap <= 0) continue;
    shift += (dx === 0 ? Math.sign(p.slot - other.slot) : Math.sign(dx)) * Math.min(3.9 - Math.abs(dx), 2 * overlap) / 2;
    scale = .84;
  }
  scale *= 1 + .13 * Math.sin(Math.PI * pulse);
  sign.position.set(x + shift, y + height, z);
  sign.scale.set(4.4 * scale, 1.34 * scale, 1);
}

// Keep the two eggs playable from the other side of the valley, even
// for a sibling who didn't join. Never hatch a second copy for a runner.
function LooseEggs({ id, toys, running }: Props) {
  const root = useRef<T.Group>(null!);
  const gates = useMemo(() => [courses[id].points[1], courses[id].forks![1]], [id]);
  const ready = useRef([0, 0]);
  useGameFrame((_, dt) => {
    const now = gameClock.time;
    for (const [i, shell] of root.current.children.entries()) {
      shell.layers.disableAll();
      shell.rotation.z = .14 * Math.sin(now * 4 + i);
      shell.visible = now >= ready.current[i];
      if (!shell.visible) continue;
      for (const p of players.values()) {
        if (!playing(p) || running.has(p.slot)) continue;
        shell.layers.enable(hintLayer(p.slot));
        if (!dt || !canBoard(p) || !inside(gates[i], p.position)) continue;
        hatchAt(p, gates[i], i === 1);
        ready.current[i] = now + 6;
        shell.visible = false;
        break;
      }
    }
  });
  return (
    <group ref={root}>
      {gates.map(([x, y, z], i) => (
        <mesh key={i} position={[x, y - .36, z]} geometry={i ? toys.extra : toys.target}>
          <meshLambertMaterial vertexColors />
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
  const voices = useRef<T.Group>(null);
  const lights = useRef<T.Group>(null!);
  const color = PLAYER_COLORS[slot];
  const cue = useMemo(() => sprintCue(color), [color]);
  const stats = useMemo(() => sprintStats(course), [course]);
  const run = useRef({
    index: 0, start: 0, finish: 0, message: '', won: false,
    owner: undefined as PlayerRuntime | undefined,
    round: newRound(), closest: Infinity, away: 0, stop: 0, pulse: 0
  });
  const showFinale = useCallback(() => {
    const s = run.current;
    if (!s.won || s.finish <= gameClock.time) return null;
    return { round: s.round, elapsed: gameClock.time - s.finish + finaleSeconds };
  }, []);
  useEffect(() => {
    const state = run.current;
    return () => {
      if (state.index && state.owner) racing.delete(state.owner);
      if (state.owner) sprintInvitation.delete(state.owner);
      running.delete(slot);
      stats.end();
      cue.map.dispose();
    };
  }, [stats, cue, running, slot]);

  // Claim the call after other activities, before ordinary player actions.
  // This also keeps a held start button from immediately cancelling the run.
  useGameFrame((_, dt) => {
    const p = players.get(slot), s = run.current;
    if (!dt || !p || !playing(p) || p !== s.owner) return;
    if (s.index) {
      if (take(p, 'noise')) s.stop = dt;
      else if (s.stop) s.stop = controls(p).held.noise ? s.stop + dt : 0;
      return;
    }
    if (!sprintInvitation.has(p) || !canStart(p) || !take(p, 'noise')) return;
    stats.start();
    racing.add(p);
    running.add(slot);
    Object.assign(s, { message: '', start: gameClock.time, pulse: gameClock.time, index: 1, finish: 0,
      won: false, stop: 0, round: newRound(), closest: Infinity, away: 0 });
    ring(p.position, { color, radius: 3.2, duration: .65 });
    ring(p.position, { color: '#ffda54', radius: 2.4 });
    emit('star', p.position, { color: ['#ffda54', '#fff9e5', color], count: 16, up: 6, speed: 3 });
    playBell(p.position);
    rumble(p.source as SourceId, .12, .36, 110);
  }, -.5);

  function canStart(p: PlayerRuntime) {
    return Math.hypot(p.position.x - sx, p.position.z - sz) <= 2.8 && Math.abs(p.position.y - points[0][1]) < 1.2 &&
      canBoard(p) && !vehicleOf.has(p) && !inPlaySession.has(p) && !racing.has(p) && !useSky.getState().slots[slot];
  }

  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const p = players.get(slot),
      s = run.current,
      now = gameClock.time;
    const root = group.current;
    root.visible = false;
    root.userData.next = 0;
    root.userData.invited = false;
    root.userData.won = false;
    if (!p || p.bot || p.asleep || s.owner !== p) {
      if (s.index && s.owner) racing.delete(s.owner);
      if (s.owner) sprintInvitation.delete(s.owner);
      if (s.index) stats.end();
      running.delete(slot);
      s.index = s.finish = 0;
      s.won = false;
      s.owner = p;
      return;
    }
    const pos = p.position, source = p.source as SourceId;
    const invitation = !s.index && playing(p) && canStart(p);
    if (invitation) sprintInvitation.add(p);
    else sprintInvitation.delete(p);
    if (!s.index && (invitation || now >= s.finish) && (s.won || s.message)) {
      s.won = false;
      s.finish = 0;
      s.message = '';
      s.round = newRound();
    }
    if (!s.index && now >= s.finish && !invitation) return;
    const round = s.round;
    if (s.index && (s.stop >= .7 || !racing.has(p) || inPlaySession.has(p) || vehicleOf.has(p) || useSky.getState().slots[slot])) {
      stats.end();
      racing.delete(p);
      running.delete(slot);
      s.index = s.finish = 0;
      s.round = newRound();
      ring(pos, { color, radius: 1.7 });
      return;
    }
    const advance = s.index && playing(p) && canBoard(p) ? playLeg(course, round, s.index, p, now, dt) : 0;
    if (advance) {
      emit('chunk', pos, { color: [color, '#fff6b8'], count: 12, up: 5 });
      s.closest = Infinity;
      s.pulse = now;
      s.index = advance;
      rumble(source, .12, .24, 70);
      if (s.index === points.length) {
        const score = finish(id, slot, now - s.start);
        finishRace(slot, id, s.round.picks);
        stats.end(score);
        racing.delete(p);
        running.delete(slot);
        s.index = 0;
        s.won = true;
        s.finish = now + finaleSeconds;
        s.message = (score.gold ? '★ ' : '') + format(score.time) + ' s   ' + (score.best ? 'Nieuw!' : '↑ ' + format(bestTime(id, slot)));
        burstConfetti(pos, score.gold ? 64 : 36, 4);
        playCheer();
        rumble(source, .36, .55, 240);
      }
    }
    const aim = aimIndex(course, round, s.index);
    const [x, y, z, r] = points[aim];
    const distance = Math.hypot(pos.x - x, pos.z - z);
    s.closest = Math.min(distance, s.closest);
    if (s.index) s.away = distance > 31 ? s.away + dt : 0;
    if (s.index && s.away > 3) {
      racing.delete(p);
      running.delete(slot);
      stats.end();
      s.index = 0;
      s.round = newRound();
      s.message = '↶  Terug naar de ster';
      s.finish = now + 2;
    }
    root.visible = true;
    root.userData.invited = invitation;
    root.userData.won = s.won;
    root.userData.next = s.index;
    root.userData.bonus = s.round.bonus;
    root.userData.picks = s.round.picks;
    root.userData.message = s.message;
    const parts = collection.current!.children;
    collection.current!.visible = !!s.index || s.won;
    if (collection.current!.visible) showCollection(course, s.round, p, parts, now, s.finish);
    for (const obj of parts) {
      obj.layers.set(hintLayer(slot));
      (obj as T.Mesh).geometry = collectionToy(toys, obj);
    }
    field.current!.children.forEach((obj, i) => {
      obj.layers.set(hintLayer(slot));
      obj.visible = s.index > 0 && s.index <= 3 && i + 1 !== aim && !round.picks.includes(i + 1);
      if (obj.visible) {
        const [fx, fy, fz] = points[i + 1];
        obj.position.set(fx, fy - .35, fz);
        if (s.index === 1 && now - s.start < 1.1) leapFromStage(obj, sx, sz, (i - 1) * .77, now - s.start - i * .12);
      }
    });
    const sign = timer.current!,
      arrow = pointer.current!,
      toy = target.current!,
      base = pad.current!,
      alt = extra.current!,
      next = preview.current!;
    for (const obj of root.children) obj.layers.set(hintLayer(slot));
    const lost = distance > s.closest + 5 || distance > 23;
    const pulse = Math.max(0, 1 - (now - s.pulse) / .38);
    placeCue(sign, p, invitation ? 2.04 : s.won ? 4.5 : course.game === 'choir' ? 3.48 : 2.62, pulse);
    lights.current.visible = !!s.index;
    arrow.visible = toy.visible = base.visible = !!s.index;
    alt.visible = next.visible = false;
    if (voices.current) voices.current.visible = !!s.index;
    if (!s.index) {
      if (invitation) cue.paint('Speel mee!', callKey(source));
      else if (s.won) cue.paint(cheers[course.game], '', 0, 0, undefined, s.message);
      else cue.paint(s.message);
      return;
    }
    if (s.stop > 0) cue.paint('Stoppen', callKey(source), Math.ceil(s.stop * 10), 7);
    else if (lost) cue.paint('Vasthouden = stop', callKey(source));
    else if (now - s.start < .65) cue.paint('Daar gaan we!');
    else cue.task(course, s.index, round, source, distance < 6.5 && y > pos.y + .46);
    // If the child falls off a climb, point back to a reachable step
    // without erasing any of the collected toys.
    let step = aim;
    while (step > 1 && y > pos.y + 2.7 && points[step][1] > pos.y + 1.85) step--;
    // A diagonal straight to the last ghost drops a child beside
    // the ramp. Show the turn on stage without adding a mandatory gate.
    const ramp = course.game === 'choir' && aim === points.length - 1 && pos.y > 2.7 && pos.x > -31.6;
    const [tx, ty, tz] = ramp ? [-33, 3.7, 18] : points[step];
    const a = Math.atan2(tx - pos.x, tz - pos.z);
    // A ripple leads out of the picture when the next toy is behind
    // the camera. Stop short of the target so both choices stay clear.
    const gap = Math.hypot(tx - pos.x, tz - pos.z);
    lights.current.children.forEach((light, i) => {
      const d = 2.63 + i * .82;
      light.visible = d + 1.3 < gap;
      if (!light.visible) return;
      light.layers.set(hintLayer(slot));
      const wave = .5 + .5 * Math.cos(i * 1.34 - now * 7);
      light.position.set(pos.x + d * Math.sin(a), pos.y + .32 + .23 * wave + (ty - pos.y) * d / gap, pos.z + d * Math.cos(a));
      light.scale.setScalar(.095 + .12 * wave);
    });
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
      if (s.index === 1 && now - s.start < .78) leapFromStage(toy, sx, sz, -.77, now - s.start);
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
      const [dx, dz] = choirOffset(course, aim);
      base.visible = false;
      alt.visible = true;
      toy.position.x -= dx;
      toy.position.z -= dz;
      alt.position.set(x + dx, toy.position.y + .18, z + dz);
      voices.current!.children.forEach((circle, side) => {
        const spot = side ? alt : toy;
        circle.layers.set(hintLayer(slot));
        circle.position.set(spot.position.x, y - .43 + slot * .018, spot.position.z);
        circle.scale.setScalar(.85 + .07 * Math.sin(now * 5 + side * Math.PI));
      });
      alt.rotation.z = -toy.rotation.z;
      if (s.index === 1 && now - s.start < .88) {
        leapFromStage(toy, sx, sz, -.62, now - s.start);
        leapFromStage(alt, sx, sz, .62, now - s.start - .1);
      }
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
    <>
      <SprintFinale course={course} slot={slot} toys={toys} show={showFinale} />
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
        {course.game === 'choir' && (
          <group ref={voices}>
            {['#26cef4', '#ff5887'].map(tint => (
              <mesh key={tint} rotation-x={-Math.PI / 2}>
                <ringGeometry args={[.70, 1, 24]} />
                <meshBasicMaterial color={tint} side={T.DoubleSide} />
              </mesh>
            ))}
          </group>
        )}
        <LabelSprite ref={timer} renderOrder={30}>
          <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} toneMapped={false} />
        </LabelSprite>
        <mesh ref={pointer} renderOrder={20}>
          <coneGeometry args={[0.39, 1, 5]} />
          <meshBasicMaterial color={color} depthTest={false} transparent />
        </mesh>
        <group ref={lights}>
          {[0, 1, 2, 3, 4].map(i => (
            <mesh key={i} renderOrder={19}>
              <sphereGeometry args={[1, 7, 5]} />
              <meshBasicMaterial color={i % 2 ? color : '#fff18b'} transparent depthTest={false} depthWrite={false} />
            </mesh>
          ))}
        </group>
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
    </>
  );
}

export function Sprint({ id }: { id: number }) {
  const running = useMemo(() => new Set<number>(), [id]);
  const course = courses[id];
  const toys = useMemo(() => makeToys(course.game), [course]);
  useEffect(() => () => Object.values(toys).forEach(toy => toy.dispose()), [toys]);
  return (
    <group name={course.name}>
      <SprintHost course={course} toys={toys} running={running} />
      {course.game === 'hatch' && <LooseEggs id={id} toys={toys} running={running} />}
      {[0, 1, 2, 3].map((slot) => (
        <Racer key={slot} slot={slot} id={id} toys={toys} running={running} />
      ))}
    </group>
  );
}
