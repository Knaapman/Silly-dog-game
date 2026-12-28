import * as T from 'three';
import { playCheep, playClack, playCluck, playCrack, playGhost, playSplash, playSplat, playTwinkle, playXylo } from '../audio';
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
export const finaleSeconds = 7;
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

// Keep both singers reachable from the approaching lane, including the
// sideways jump across the stage and the bend onto the final ramp.
export function choirOffset(c: Course, i: number): [number, number] {
  const [x, , z] = c.points[i];
  const [a, , b] = i === c.points.length - 1 ? [-33, 3.7, 18] : c.points[i - 1];
  const dx = x - a, dz = z - b;
  const scale = (dz < 0 ? -0.91 : 0.91) / Math.hypot(dx, dz);
  return [dz * scale, -dx * scale];
}

// Either voice gives the tune a tonic ending, an octave apart.
export const melody = [
  [0, 2, 1, 2, 0, 2, 1, 0],
  [4, 5, 4, 5, 4, 7, 4, 7]
];
const choirBeat = (index: number) => 0.9 + index * 0.57;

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
    if (hit) {
      s.picks.push(hit);
      playCheep(pos);
      emit('heart', pos, { color: '#ff7098', count: 4, size: 0.32 });
    }
  } else if (kind === 'flock' && hit === c.points.length - 1) {
    playCluck(pos);
    emit('feather', pos, { color: ['#ffcc39', '#fffaca'], count: 14 });
  }
  if (kind === 'bowling' && i <= 4) {
    snowball(s, p, dt);
    const bowled = Math.hypot(x - s.ball.x, z - s.ball.z) < 0.9 + s.roll && Math.abs(y - s.ball.y) < 2 && s.roll > 0.18;
    if (hit || bowled) {
      hit = i;
      if (bowled && s.shot > 0) s.bonus++;
      s.shot = s.roll = 0;
      playSplat([x, y, z]);
      emit('puff', [x, y, z], { color: ['#ffffff', '#baf5ff'], count: 24, up: 6, speed: 5 });
      emit('chunk', [x, y + 0.6, z], { color: ['#ff5887', '#ff941e', '#ffffff'], count: 8, up: 7 });
    }
  }
  if (kind === 'comets' && s.comet !== i) {
    const [a, b, d] = comet(c.points[i - 1], gate, t);
    if (Math.hypot(pos.x - a, pos.z - d) < 1.46 && pos.y > b - 0.9 && pos.y < b + 2.3) {
      s.comet = i;
      s.picks.push(i);
      s.bonus++;
      playTwinkle(pos, 0.72 + 0.07 * s.bonus);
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
        playSplash(pos);
        ring(pos, { radius: 3, color: '#75f8ff' });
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
      if (twin) emit('heart', [fork[0], fork[1] + 1, fork[2]], { color: '#ffad46', count: 7 });
    }
  }
  if (!hit) return 0;
  if (duet(c)) {
    let right: number;
    if (kind === 'choir') {
      const [a, b] = choirOffset(c, i);
      right = Number((pos.x - x) * a + (pos.z - z) * b >= 0);
      playGhost(melody[right][i - 1], pos);
    } else {
      right = Number(Math.abs(pos.x - x - craneX(t)) < 0.67);
      s.bonus += right;
      playClack(pos, right ? 0.87 : 0.34);
      playXylo([0, 2, 4, 3][(i - 1) % 4] + 3 * right, pos);
    }
    s.picks.push(right);
    ring(pos, { radius: 2.4, color: right ? '#ff5887' : '#26cef4' });
  } else playXylo((i - 1) % 8, pos);
  return kind === 'flock' ? i + 1 : hit + 1;
}

export function aimIndex(c: Course, s: Round, i: number) {
  if (c.game === 'flock' && i > 0 && i <= 3) return [1, 2, 3].find((k) => !s.picks.includes(k))!;
  return i;
}

// Snap each chosen brick into place. A wide chest joins the arms and the
// eighth brick is the only one with a face.
export const robotParts = [
  [-0.27, 0, 0.43, 0.35], [0.27, 0, 0.43, 0.35],
  [-0.27, 0.39, 0.45, 0.44], [0.27, 0.39, 0.45, 0.44],
  [-0.8, 0.72, 0.35, 0.5], [0.8, 0.72, 0.35, 0.5],
  [0, 0.87, 0.96, 0.56], [0, 1.5, 0.92, 0.83]
];

// The objects kept by the runner are also a wordless history of their choices.
export function showCollection(c: Course, s: Round, p: PlayerRuntime, parts: T.Object3D[], t: number, finished: number) {
  const { x, y, z } = p.position;
  const [endX, endY, endZ] = c.points[c.points.length - 1];
  const elapsed = t - (finished - finaleSeconds);
  if (c.game === 'choir' && finished && s.replay < s.picks.length && elapsed >= choirBeat(s.replay)) {
    playGhost(melody[s.picks[s.replay]][s.replay], p.position);
    s.replay++;
  }
  parts.forEach((part, i) => {
    const choice = s.picks[i];
    part.visible = choice !== undefined;
    if (!part.visible) return;
    if (c.game === 'comets') {
      const theta = t * 2 + i * 2.4;
      part.position.set(x + 1.6 * Math.cos(theta), y + 0.54 + 0.3 * Math.sin(theta * 3), z + 1.6 * Math.sin(theta));
      part.rotation.z = 0.23 * Math.sin(theta * 2);
      part.scale.setScalar((finished ? 0.53 : 0.32) + 0.07 * Math.cos(theta * 3));
    } else if (c.game === 'flock') {
      const d = 1.6 + i * 0.88;
      const home = finished ? T.MathUtils.smoothstep(elapsed - i * 0.22, 0, 1.3) : 0;
      const hop = Math.abs(Math.sin(t * 7 + i));
      part.position.set(
        T.MathUtils.lerp(x - d * Math.sin(p.facing), endX + 2.4 + (i - 1) * 0.97, home),
        T.MathUtils.lerp(y - 0.33, endY - 0.65, home) + 0.24 * hop + Math.sin(home * Math.PI),
        T.MathUtils.lerp(z - d * Math.cos(p.facing), endZ + (i === 1 ? 1 : 0.62), home)
      );
      part.rotation.y = T.MathUtils.lerp(p.facing, (1 - i) * 0.45, home);
      part.rotation.z = 0.17 * Math.cos(t * 7 + i);
      part.scale.setScalar(0.68 + 0.12 * home);
    } else if (c.game === 'robot') {
      const [dx, dy, width, height] = robotParts[i];
      const sway = finished ? Math.sin(elapsed * 6) : 0;
      const arm = i === 4 || i === 5;
      const wave = arm && finished ? 0.42 + Math.sign(dx) * 0.35 * sway : 0;
      const size = finished ? 1 : 0.74;
      part.userData.body = i !== 7;
      part.position.set(
        (finished ? endX : x) + 2 + dx * size + 0.19 * sway,
        (finished ? endY - 0.54 : y - 0.32) + dy * size + 0.28 * Math.abs(sway) + wave,
        finished ? endZ : z
      );
      part.rotation.z = arm ? -Math.sign(dx) * wave : i === 7 ? 0.13 * sway : 0;
      part.scale.set(width * size, height * size, Math.min(0.75, width) * size);
    } else {
      // Each singer springs forward for their own note. The whole row
      // takes a bow after the last note, even with the sound switched off.
      const beat = finished ? Math.sin(Math.PI * T.MathUtils.clamp((elapsed - choirBeat(i)) / 0.55, 0, 1)) : 0;
      const bow = finished ? Math.sin(Math.PI * T.MathUtils.clamp(elapsed - 5.55, 0, 1)) : 0;
      const bob = Math.sin(t * 4 + i * 1.35);
      part.position.set(
        x + (i - (s.picks.length - 1) / 2) * (finished ? 1 : 0.78),
        y + 1.4 + 0.13 * bob + 0.63 * beat - 0.22 * bow,
        z + 0.8 * beat
      );
      part.rotation.set(0.85 * bow, 0, 0.16 * bob);
      part.scale.setScalar((finished ? 0.61 : 0.46) + 0.33 * beat);
    }
    part.userData.right = choice === 1 && duet(c);
  });
}
