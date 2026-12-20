import * as T from 'three';
import { playCrack, playXylo } from '../audio';
import { emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { spawners, type PlayerRuntime } from '../runtime';
import { inside, type Course, type Gate } from './courses';

export function newRound() {
  return {
    bonus: 0,
    picks: [] as number[],
    replay: 0,
    comet: 0,
    skip: 0,
    ball: new T.Vector3(),
    roll: 0,
    shot: 0,
    aim: new T.Vector3()
  };
}
type Round = ReturnType<typeof newRound>;
export const duet = (c: Course) => c.game === 'robot' || c.game === 'choir';
// The loose piece rocks across the block. The fixed block always works.
export const craneX = (t: number) => 1.35 * Math.sin(3 * t);
export function comet(from: Gate, to: Gate, t: number): [number, number, number] {
  const dx = to[0] - from[0],
    dz = to[2] - from[2];
  const shift = (2.2 * Math.sin(1.7 * t)) / Math.hypot(dx, dz);
  return [from[0] + dx / 2 + shift * dz, (from[1] + to[1]) / 2 + 2.55, from[2] + dz / 2 - shift * dx];
}
export const swell = (time: number) => Math.sin(time * 4.2) > 0.05;
const pitch = (index: number, right: number) => [0, 2, 4, 3][index % 4] + 3 * right;

// A shot can miss. The ball grows back as soon as the runner moves, and
// walking all the way to the snowman is always a valid way to knock it over.
function snowball(s: Round, p: PlayerRuntime, dt: number) {
  const pos = p.position;
  if (s.shot > 0) {
    s.shot -= dt;
    s.ball.addScaledVector(s.aim, 16 * dt);
  } else {
    s.roll = Math.min(0.91, s.roll + dt * Math.hypot(p.velocity.x, p.velocity.z) * 0.075);
    s.aim.set(Math.sin(p.facing), 0, Math.cos(p.facing));
    s.ball.copy(pos).addScaledVector(s.aim, 1.1 + s.roll);
    s.ball.y = pos.y + s.roll * 0.55;
    if (getInput(p.source as SourceId).pressed.jump && s.roll > 0.18) s.shot = 0.72;
  }
}

// Birth at the shell, not the runner's feet (the runner may already be mid-jump).
export function hatchAt(p: PlayerRuntime, [x, y, z]: Gate, twin: boolean) {
  const spot = new T.Vector3(x, y + 0.4, z);
  playCrack(spot);
  emit('chunk', spot, { count: 15, color: ['#fffbea', twin ? '#ffc324' : '#ff5887'], up: 5, speed: 3 });
  if (twin) spot.x -= 0.51;
  spawners.babyDino(p.slot, spot);
  if (twin) spawners.babyDino(p.slot, spot.clone().add(new T.Vector3(1.02, 0, 0)));
}

// Return the actual object touched. Most games keep the existing climb;
// only the explicitly versioned courses may consume a gate out of order.
export function playLeg(c: Course, s: Round, i: number, p: PlayerRuntime, t: number, dt: number) {
  const pos = p.position,
    gate = c.points[i],
    kind = c.game;
  const [x, y, z] = gate;
  let hit = inside(gate, pos) ? i : 0;
  if (kind === 'flock' && i <= 3) {
    hit = [1, 2, 3].find((k) => !s.picks.includes(k) && inside(c.points[k], pos)) ?? 0;
    if (hit) s.picks.push(hit);
  }
  if (kind === 'bowling' && i <= 4) {
    snowball(s, p, dt);
    if (Math.hypot(x - s.ball.x, z - s.ball.z) < 0.9 + s.roll && Math.abs(y - s.ball.y) < 2 && s.roll > 0.18) {
      hit = i;
      if (s.shot > 0) s.bonus++;
      s.shot = s.roll = 0;
      emit('puff', [x, y, z], { count: 24, up: 6, speed: 5 });
    }
  }
  if (kind === 'comets' && s.comet !== i) {
    const [a, b, d] = comet(c.points[i - 1], gate, t);
    if (Math.hypot(pos.x - a, pos.z - d) < 1.46 && pos.y > b - 0.9 && pos.y < b + 2.3) {
      s.comet = i;
      s.picks.push(i);
      s.bonus++;
      emit('star', pos, { count: 20, color: ['#ffc534', '#ffffff'], up: 4 });
    }
  }
  if (kind === 'tide') {
    if (s.skip === i && inside(c.points[i + 1], pos)) hit = i + 1;
    if (hit) {
      s.skip = 0;
      if (hit >= 3 && hit <= 6 && swell(t) && getInput(p.source as SourceId).held.jump) {
        p.hop(13);
        s.skip = hit + 1;
        s.bonus++;
        emit('drop', pos, { count: 35, up: 12, speed: 3, color: ['#57eaff', '#ffffff'] });
      }
    }
  }
  if (kind === 'hatch') {
    const fork = c.forks?.[i];
    const twin = fork && inside(fork, pos);
    if (twin) hit = i;
    if (hit) {
      hatchAt(p, twin ? fork : gate, !!twin);
      s.bonus += twin ? 2 : 1;
    }
  }
  if (!hit) return 0;
  if (duet(c)) {
    const right = Number(kind === 'robot' ? Math.abs(pos.x - x - craneX(t)) < 0.67 : pos.x >= x);
    if (kind === 'robot') s.bonus += right;
    s.picks.push(right);
    ring(pos, { radius: 2.4, color: right ? '#ff5887' : '#26cef4' });
    playXylo(pitch(i - 1, right), pos);
  } else playXylo((i - 1) % 8, pos);
  return kind === 'flock' ? i + 1 : hit + 1;
}

export function aimIndex(c: Course, s: Round, i: number) {
  if (c.game === 'flock' && i > 0 && i <= 3) return [1, 2, 3].find((k) => !s.picks.includes(k))!;
  return i;
}

// The objects kept by the runner are also a wordless history of their choices.
export function showCollection(c: Course, s: Round, p: PlayerRuntime, parts: T.Object3D[], t: number, finished: number) {
  const { x, y, z } = p.position;
  if (c.game === 'choir' && finished && s.replay < s.picks.length && t >= finished - 4.9 + s.replay * 0.41) {
    playXylo(pitch(s.replay, s.picks[s.replay]), p.position);
    s.replay++;
  }
  parts.forEach((part, i) => {
    const choice = s.picks[i];
    part.visible = choice !== undefined;
    if (!part.visible) return;
    const beat = finished && s.replay === i + 1;
    const a = 2.4 * i + t;
    if (c.game === 'comets') {
      const theta = t * 2 + i * 2.4;
      part.position.set(x + 1.6 * Math.cos(theta), y + 0.54 + 0.3 * Math.sin(theta * 3), z + 1.6 * Math.sin(theta));
      part.scale.setScalar(0.32);
    } else if (c.game === 'flock') {
      const d = 1.6 + i * 0.88;
      part.position.set(x - d * Math.sin(p.facing), y - 0.33 + 0.24 * Math.abs(Math.sin(t * 7 + i)), z - d * Math.cos(p.facing));
      part.rotation.y = p.facing;
      part.scale.setScalar(0.68 + (finished ? 0.38 : 0));
    } else if (c.game === 'robot') {
      // Feet, torso, arms, then a head. The last part wakes the robot up.
      const [dx, dy] = [
        [-1, 0],
        [1, 0],
        [-1, 2],
        [1, 2],
        [-3, 2],
        [3, 2],
        [0, 4],
        [0, 6]
      ][i];
      part.position.set(x + 2 + dx * 0.27, y - 0.32 + dy * 0.27 + (finished ? 0.6 * Math.abs(Math.sin(t * 6)) : 0), z);
      part.scale.setScalar(0.44);
    } else {
      part.position.set(x + (i - 3.5) * 0.8, y + 1.45 + (beat ? 0.88 : 0.2 * Math.cos(a * 2)), z);
      part.scale.setScalar(beat ? 0.92 : 0.5);
    }
    part.userData.right = choice === 1 && duet(c);
  });
}
