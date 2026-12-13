import { Vector3, type Mesh, type Group } from 'three';
import { playCatSound, playSqueak } from '../audio';
import { emit } from '../fx';
import { players, type PlayerRuntime } from '../runtime';

// Once everybody has met the post cat she can play catch. A child calls her,
// she flips her toy into the air and another child can intercept the return.
export function fishGame() {
  const start = new Vector3(),
    goal = new Vector3(),
    mouth = new Vector3();
  let since = -10,
    caught = false;
  const toss = (now: number, p: PlayerRuntime) => {
    since = now;
    caught = false;
    start.copy(mouth);
    goal.copy(p.position);
    goal.y = Math.min(2.2, goal.y + 0.55);
    playCatSound('meow', mouth);
  };
  return (fish: Mesh, cat: Group, now: number, active: boolean) => {
    fish.visible = active;
    if (!active) {
      since = -10;
      return;
    }
    mouth.set(0, 0.633, 0.915).applyQuaternion(cat.quaternion).add(cat.position);
    if (now - since > 2.8) {
      for (const p of players.values()) {
        if (p.asleep || p.bot || p.noiseAt <= 0 || now - p.noiseAt / 1000 > 0.15 || p.position.distanceTo(mouth) > 5) continue;
        toss(now, p);
        break;
      }
    }
    const age = now - since;
    if (age > 1.75) {
      fish.position.copy(mouth);
      fish.rotation.set(0.18, cat.rotation.y, 0.19 * Math.sin(now * 6), 'YXZ');
      return;
    }
    const throwing = age < 0.85;
    const f = throwing ? age / 0.85 : (age - 0.85) / 0.9;
    fish.position.lerpVectors(throwing ? start : goal, throwing ? goal : mouth, f);
    fish.position.y += 7.8 * f * (1 - f);
    fish.rotation.set(0.1, 0.2 * age, 2 * Math.PI * f);
    if (!caught && age > 0.56 && age < 1.46) {
      for (const p of players.values()) {
        if (p.asleep || p.bot || p.position.distanceTo(fish.position) > 1.65) continue;
        caught = true;
        playSqueak(fish.position);
        emit('heart', fish.position, { count: 7, color: ['#ff5a9a', '#fcbc65'], up: 3 });
        break;
      }
    }
  };
}
