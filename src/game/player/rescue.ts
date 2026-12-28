import { practice } from '../assist';
import {onLand, zone} from '../worldspace';
import { openGround } from '../lands/access';
import { canEnter, canFastTravel } from '../campaign/state';
import type { PlayerRuntime } from '../runtime';
import { adventures, hubX, levelX, lift, useSky } from '../sky/state';
import { useJourney } from '../islands/journey';
import { pickSpawn } from './physics';
import type * as RAPIER from '@dimforge/rapier3d-compat';
import type { useRapier } from '@react-three/rapier';
import * as THREE from 'three';
import { playBoing, playPoof, playXylo } from '../audio';
import { gameNow } from '../clock';
import { GHOST_SOLVER } from '../collision';
import { WORLD_HALF_X, WORLD_HALF_Z } from '../config';
import { poof, ring } from '../fx';
import { rumble } from '../input';
import { SPAWN_POINTS } from '../layout';
import { debugInfo, players, vehicleOf } from '../runtime';
import { groundHeight, isInWater } from '../terrain';
import { endFlop, releaseFriend, releaseHeld, type FrameCtx } from './frame';

// "I'm stuck!": hold all four shoulder buttons (L, R, ZL and ZR; the flop and poop keys on a
// keyboard) and a ring of dots fills up round the animal, one note at a time. After
// RESCUE_SECONDS it poofs out of wherever it was (wedged somewhere, up on a roof, stuck on a
// ride) and pops up on clear ground next to a friend, or on its own spot in the plaza.
//
// Small children won't remember that, so it also happens by itself: pushing the stick for a
// while without getting anywhere gives a big hop to wiggle free, and if that doesn't help
// either, the animal pops out just the same.

export const RESCUE_SECONDS = 5;
/** Dots in the ring (one per note of the xylophone's scale). */
export const RESCUE_DOTS = 8;
/** Don't pop up next to a friend who's this close: they're probably stuck in the same place. */
const FRIEND_TOO_CLOSE = 6;
/** Pushing the stick this many seconds without getting anywhere: a big hop to wiggle free... */
export const STUCK_HOP_AFTER = 3;
/** ...and if that didn't help, popped out somewhere safe. */
export const STUCK_RESCUE_AFTER = 7;
/** Getting less than this far (along the ground) from where the pushing started is "nowhere". */
const STUCK_RADIUS = 0.8;
/**
 * The stuck hop passes through things for this long (s): wedged in a gap narrower than itself (behind
 * a counter, between a slide and a tree), an animal is held on both sides and no hop lifts it out.
 */
export const STUCK_HOP_GHOST = 0.3;

/** How often each has happened, and where the last few were (for tests and tuning). */
export const unstuckLog = { chord: 0, hops: 0, pops: 0, under: 0, where: [] as { slot: number; kind: 'hop' | 'pop' | 'under'; x: number; z: number }[] };
debugInfo.unstuck = unstuckLog;
export const note = (slot: number, kind: 'hop' | 'pop' | 'under', p: { x: number; z: number }) => {
  unstuckLog.where.push({ slot, kind, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 });
  if (unstuckLog.where.length > 20) unstuckLog.where.shift();
};

export type Rapier = ReturnType<typeof useRapier>['rapier'];
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

/** Is there room for an animal standing here (no wall, no water, not on a cliff edge)? */
function roomAt(world: RAPIER.World, rapier: Rapier, ball: RAPIER.Ball, x: number, z: number, near?: number) {
  const scene=useJourney.getState().island;
  if(scene!==null&&scene<0){
    if(!onLand(scene,{x,z}) || !openGround(scene, x, z, .8))return false;
  }else{
    if(scene!=null && Math.hypot(x+8.5,z)>12) return false;
    if (Math.abs(x) > WORLD_HALF_X - 3 || Math.abs(z) > WORLD_HALF_Z - 3 || (scene===null && isInWater(x, z))) return false;
  }
  const g = groundHeight(x, z);
  if (near != null && Math.abs(g - near) > 1.2) return false;
  // not on a steep slope (the ground itself isn't checked for overlaps below)
  for (const [dx, dz] of [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) if (Math.abs(groundHeight(x + dx, z + dz) - g) > 0.7) return false;
  let hit = false;
  world.intersectionsWithShape(
    { x, y: g + 0.9, z },
    IDENTITY,
    ball,
    (c) => {
      if (c.shape.type === rapier.ShapeType.HeightField) return true;
      // (the safety floor far below doesn't count either)
      if (c.shape.type === rapier.ShapeType.Cuboid && (c.shape as RAPIER.Cuboid).halfExtents.x > 40) return true;
      hit = true;
      return false;
    },
    rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC
  );
  return !hit;
}

/** Walking friends and seated riders are predictable targets. Ignore anyone in flight. */
function friendsFor(slot: number, from: THREE.Vector3) {
  return [...players.values()]
    .filter((p) => p.slot !== slot && !p.bot && !p.asleep && p.ridingOn == null && p.grabbedBy == null)
    .filter((p) => vehicleOf.has(p) || (!p.isLaunched() && p.grounded && !p.swimming))
    .filter((p) => Math.hypot(p.position.x - from.x, p.position.z - from.z) > FRIEND_TOO_CLOSE)
    .sort((a, b) => a.position.distanceToSquared(from) - b.position.distanceToSquared(from));
}

export function regroupTarget(slot: number) {
  const child = players.get(slot);
  return child && friendsFor(slot, child.position)[0]?.slot;
}

function besideFriend(slot: number, from: THREE.Vector3, world: RAPIER.World, rapier: Rapier) {
  const ball = new rapier.Ball(0.6);
  const others = [...players.values()].filter((p) => p.slot !== slot);
  for (const p of friendsFor(slot, from)) {
    // A friend may be on a moving platform. Join on a wide, safe landing
    // and keep each child's own progress, without skipping any checkpoints.
    const anchor = useJourney.getState().island;
    const target = useSky.getState().slots[p.slot];
    if (target && anchor && anchor < 0) {
      if (!canEnter(target.id)) continue;
      const own = useSky.getState().slots[slot];
      const stage = own?.id === target.id && own.level===target.level ? own.checkpoint : 0;
      const a = zone(anchor);
      const course = adventures.find(d => d.id === target.id);
      const x = (course ? levelX(course.x,target.level) : hubX) - a.x;
      return new THREE.Vector3(x + (p.position.x > x ? -1.6 : 1.6), 1.2, (course ? -28 * stage : 4) - a.z);
    }
    const near = groundHeight(p.position.x, p.position.z);
    for (const r of vehicleOf.has(p) ? [4.5, 5.25, 6] : [2.5, 4]) {
      for (let k = 0; k < 8; k += 1) {
        // Alternate sides. Rapier ignores dynamic bodies here, so also check everyone
        // who may have just arrived during this very frame.
        const a = (slot % 2) * Math.PI + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 4);
        const x = p.position.x + Math.cos(a) * r;
        const z = p.position.z + Math.sin(a) * r;
        if (others.some((q) => Math.hypot(x - q.position.x, z - q.position.z) < (vehicleOf.has(q) ? 3.25 : 1.65))) continue;
        if (roomAt(world, rapier, ball, x, z, near)) return new THREE.Vector3(x, groundHeight(x, z) + 1.2, z);
      }
    }
  }
}

/** Emergency rescue has a spawn fallback. An ordinary call never sends a child away from friends. */
export function safeSpot(slot: number, from: THREE.Vector3, world: RAPIER.World, rapier: Rapier): THREE.Vector3 {
  const destination = besideFriend(slot, from, world, rapier);
  if (destination) return destination;
  const ball = new rapier.Ball(0.6);
  if(useJourney.getState().island!==null) return pickSpawn(slot);
  for (let k = 0; k < SPAWN_POINTS.length; k += 1) {
    const [x, , z] = SPAWN_POINTS[(slot + k) % SPAWN_POINTS.length];
    if (roomAt(world, rapier, ball, x, z)) return new THREE.Vector3(x, groundHeight(x, z) + 1.2, z);
  }
  const [x, , z] = SPAWN_POINTS[slot % SPAWN_POINTS.length];
  return new THREE.Vector3(x, groundHeight(x, z) + 2, z);
}

/**
 * While the chord is held, the shoulder buttons don't also flop and poop, and a flop they started
 * (one of them goes down a moment before the others) stands back up: the animal waits calmly
 * while the ring fills, instead of tumbling off somewhere.
 */
export function calmForRescue(f: FrameCtx) {
  if (!f.input.rescue) return;
  f.input = { ...f.input, pressed: { ...f.input.pressed, flop: false, poop: false }, presses: { ...f.input.presses, flop: 0, poop: 0 } };
  if (f.s.flopped) endFlop(f);
}

/** Holding the "I'm stuck" chord: fill the ring, and when it's full, pop out somewhere safe. */
const reunite=new Set<number>();
export function callFriend(slot:number) { reunite.add(slot); }
const lastOpen = new WeakMap<PlayerRuntime, THREE.Vector3>();
const personal = new WeakMap<PlayerRuntime, { area: number; x: number; z: number }>();
export function requestTrip(p: PlayerRuntime, area: number, x: number, z: number) {
  if (canFastTravel(area)) personal.set(p, { area, x, z });
}
// A child who chooses a walking trail while in the sky needs a way onto
// the ground. Course ids resemble district ids, but never count as visits.
export function returnFromSky(p: PlayerRuntime) {
  if (useSky.getState().slots[p.slot]) {
    requestTrip(p, -1, lift.x + (p.slot % 2 ? .96 : -.96), lift.z + 4 + 2 * Math.floor(p.slot / 2));
  }
}
export function rescue(f: FrameCtx, world: RAPIER.World, rapier: Rapier) {
  const anchor = useJourney.getState().island;
  const child = f.rt;
  if (child && anchor !== null && anchor < 0 && f.dt && !f.napping) {
    const here = f.s.pos;
    const trip = personal.get(child);
    if (trip) {
      personal.delete(child);
      if (canFastTravel(trip.area)) {
        const x = zone(trip.area).x + trip.x - zone(anchor).x;
        const z = zone(trip.area).z + trip.z - zone(anchor).z;
        popOut(f, world, rapier, new THREE.Vector3(x, 1.15, z));
        return;
      }
    }
    // Physics stops ordinary walkers. This also catches kinematic rides, flights,
    // ghost hops, and recovery after a chapter reset, without moving siblings.
    let safe = lastOpen.get(child);
    if (!openGround(anchor, here.x, here.z)) {
      if (!safe || !openGround(anchor, safe.x, safe.z)) {
        const a = zone(anchor);
        safe = new THREE.Vector3(-a.x, 1.15, 6 - a.z);
      }
      popOut(f, world, rapier, safe);
      return;
    }
    if (child.grounded && !child.isLaunched() && onLand(anchor, here) && openGround(anchor, here.x, here.z, 1)) {
      if (!safe) lastOpen.set(child, safe = new THREE.Vector3());
      safe.copy(here);
    }
  }
  if ((reunite.delete(f.slot) || f.input.regroup) && f.dt && !f.napping) {
    const destination = besideFriend(f.slot, f.s.pos, world, rapier);
    if (destination) {
      popOut(f, world, rapier, destination);
      return;
    }
  }
  const { s } = f;
  if (!f.input.rescue) {
    s.rescueHold = 0;
    return;
  }
  // (done: waiting for the buttons to be let go)
  if (s.rescueHold < 0) return;
  const before = Math.floor((s.rescueHold / RESCUE_SECONDS) * RESCUE_DOTS);
  s.rescueHold += f.dt;
  const dots = Math.floor((s.rescueHold / RESCUE_SECONDS) * RESCUE_DOTS);
  if (dots > before && dots < RESCUE_DOTS) {
    playXylo(dots - 1, s.pos, 0.6);
    rumble(f.source, 0.1, 0.2, 60);
  }
  if (s.rescueHold < RESCUE_SECONDS) return;
  s.rescueHold = -1;
  unstuckLog.chord += 1;
  popOut(f, world, rapier);
}

/**
 * Pushing the stick but not getting anywhere (and not on a ride, a tongue, a back or a tree, where
 * standing still is normal): a big hop after a few seconds, popped out after a few more. Not at
 * the park's edge: nothing's wrong there, the hedge just stops you.
 */
export function autoUnstick(f: FrameCtx, world: RAPIER.World, rapier: Rapier) {
  const { s, input, rt } = f;
  const pushing = Math.hypot(input.x, input.z) > 0.6 && !input.rescue;
  const free = !s.holdAt && s.ridingOn == null && rt?.grabbedBy == null && !s.flopped && s.launched <= 0 && !s.pendingLaunch && s.climbTree < 0 && !f.heavyDrag;
  const anchor=useJourney.getState().island;
  const atEdge = anchor!==null&&anchor<0?false:Math.abs(s.pos.x) > WORLD_HALF_X - 2.5 || Math.abs(s.pos.z) > WORLD_HALF_Z - 2.5;
  if (!pushing || !free || atEdge || Math.hypot(s.pos.x - s.stuckFrom.x, s.pos.z - s.stuckFrom.z) > STUCK_RADIUS) {
    s.stuckFor = 0;
    s.stuckFrom.copy(s.pos);
    return;
  }
  const before = s.stuckFor;
  s.stuckFor += f.dt;
  if (before < STUCK_HOP_AFTER && s.stuckFor >= STUCK_HOP_AFTER) {
    if (f.source !== 'bot') practice(f.slot, 'retry');
    s.pendingHop = 9;
    s.ghostFor = STUCK_HOP_GHOST;
    f.col?.setSolverGroups(GHOST_SOLVER);
    playBoing(s.pos, 1.2);
    unstuckLog.hops += 1;
    note(f.slot, 'hop', s.pos);
  }
  if (s.stuckFor >= STUCK_RESCUE_AFTER) {
    unstuckLog.pops += 1;
    note(f.slot, 'pop', s.pos);
    popOut(f, world, rapier);
    s.stuckFor = 0;
    s.stuckFrom.copy(s.pos);
  }
}

/** Let go of everything and pop up somewhere safe. */
function popOut(f: FrameCtx, world: RAPIER.World, rapier: Rapier, destination?: THREE.Vector3) {
  const { s, rb, rt } = f;
  // let go of everything: a ride, a tree, a tongue (ours or a friend's), a back to ride on
  s.holdAt = null;
  if (rt) vehicleOf.delete(rt);
  s.hidden = false;
  s.climbTree = -1;
  releaseHeld(f, false);
  releaseFriend(f);
  if (rt) rt.grabbedBy = null;
  if (s.flopped) endFlop(f);
  s.ridingOn = null;
  s.rideCooldown = 1;
  s.launched = 0;
  s.pendingLaunch = null;
  s.pendingHop = 0;
  s.pendingBump = null;
  s.stunned = 0;
  if (rt) rt.rescuedAt = gameNow();

  const from = s.pos.clone();
  const to = destination ?? safeSpot(f.slot, from, world, rapier);
  rb.setTranslation(to, true);
  rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
  f.v.x = f.v.y = f.v.z = 0;
  s.pos.copy(to);
  s.vel.set(0, 0, 0);
  poof([from.x, from.y, from.z], f.color, 16);
  poof([to.x, to.y, to.z], '#ffffff', 18);
  ring([to.x, to.y - 0.6, to.z], { color: f.color, radius: 2, duration: 0.5 });
  playPoof(to);
  playXylo(RESCUE_DOTS - 1, to);
  rumble(f.source, 0.6, 0.6, 250);
  s.squash = -0.35;
}
