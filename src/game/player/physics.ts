import { lift } from '../sky/state';
import { club } from '../play/club-rewards';
import { useJourney } from '../islands/journey';
import { arrivals } from '../village/trips';
import * as THREE from 'three';
import { GRAVITY } from '../config';
import { SPAWN_POINTS } from '../layout';
import { playersCentroid } from '../runtime';
import { groundHeight } from '../terrain';
import { randomStream } from '../rng';

const random = randomStream('player.physics');

export function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

/** Velocity that lands on `to` after peaking at absolute height `apex`. Returns the flight time. */
export function ballistic(from: THREE.Vector3, to: THREE.Vector3, apex: number, out: THREE.Vector3) {
  const g = -GRAVITY;
  const top = Math.max(apex, from.y + 0.5, to.y + 0.5);
  const vy = Math.sqrt(2 * g * (top - from.y));
  const tUp = vy / g;
  const tDown = Math.sqrt((2 * (top - to.y)) / g);
  const time = tUp + tDown;
  out.set((to.x - from.x) / time, vy, (to.z - from.z) / time);
  return time;
}

/** Where a (re)spawning animal appears: next to the others, or on its own spawn point. */
export function pickSpawn(slot: number) {
  const {island,arrival}=useJourney.getState();
  if (arrival === 'club') return new THREE.Vector3(club.x + [0, 2, -2, 0][slot], 1.6, club.z + (slot === 3 ? 6.8 : 5.2));
  // Everyone faces the winged lift; walking straight ahead works for all four seats.
  if (arrival==='lift') return new THREE.Vector3(lift.x + (slot % 2 ? 0.96 : -0.96), 1.6, lift.z + 4 + 2 * Math.floor(slot / 2));
  if (island!==null && arrival==='carnival') return new THREE.Vector3(-27+[0,1.8,-1.8,0][slot],1.6,slot===3?-13:-15);
  if (island!==null && island<0) return new THREE.Vector3([0,1.9,-1.9,0][slot],1.6,slot===3?5:3);
  if(arrival) {
    const [x,z]=arrivals[arrival].at;
    return new THREE.Vector3(x+[0,1.9,-1.9,0][slot],groundHeight(x,z)+3,z+(slot===3?2:0));
  }
  if(island!==null) return new THREE.Vector3(-8.5+[0,2,-2,0][slot],2,slot===3?10:8);

  const others = new THREE.Vector3();
  const count = playersCentroid(others, slot);
  if (count > 0) {
    const a = random() * Math.PI * 2;
    const x = others.x + Math.cos(a) * 2.5;
    const z = others.z + Math.sin(a) * 2.5;
    // (above the ground there: the others may be up the mountain)
    return new THREE.Vector3(x, groundHeight(x, z) + 3, z);
  }
  const p = SPAWN_POINTS[slot % SPAWN_POINTS.length];
  return new THREE.Vector3(p[0], 5, p[2]);
}
