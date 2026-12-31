import { interactionGroups, type RapierRigidBody } from '@react-three/rapier';
import type { Group, Sprite } from 'three';
import { gameClock } from '../clock';
import { useJourney } from '../islands/journey';
import { bumperSeat } from '../play/bumper-seat';
import { petMode, waitPose } from '../play/companion-state';
import { daycarePose } from '../play/daycare-layout';
import { physics, players } from '../runtime';
import { groundHeight } from '../terrain';
import { zone, type Point } from '../worldspace';
import { release, type saddle } from './dino-ride';

// Keep floors and walls, but never block players (including their jump
// rays), other pets, hamster balls or vehicles.
export const companionGroups = interactionGroups(4, [0, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);

// Use the platform below a pet when it waits mid-hop or rejoins the
// family. Only probe on a change of state, never on every walking frame.
export function companionLanding(origin: Point, radius: number) {
  const { world, rapier } = physics;
  if (!world || !rapier) return origin;
  const ray = new rapier.Ray(origin, { x: 0, y: -1, z: 0 });
  const hit = world.castRay(ray, 45, true, rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC);
  const floor = hit ? origin.y - hit.timeOfImpact : groundHeight(origin.x, origin.z);
  return { x: origin.x, y: floor + radius, z: origin.z };
}

// A parked companion is scenery, independent of streamed floor colliders.
// The same body can resume normal physics, even after the map reanchors.
export function parkCompanion(
  rig: ReturnType<typeof saddle>, rb: RapierRigidBody, slot: number,
  group: Group, sign: Sprite, radius: number, yaw: number
) {
  const mode = petMode(slot), t = gameClock.time;
  group.userData.mode = mode;
  const seat = mode === 'follow' ? bumperSeat(slot) : undefined;
  if (mode === 'follow' && !seat) {
    if (rig.parked) {
      const owner = players.get(slot);
      if (!owner) return;
      rig.parked = false;
      rig.rest = t + .75;
      const { x, y, z } = owner.position;
      rb.setTranslation({ x: x - 2 * Math.sin(owner.facing), y: y + .5, z: z - 2 * Math.cos(owner.facing) }, true);
      rb.setEnabled(true);
      rb.setLinvel({ x: 0, y: 3, z: 0 }, true);
      group.rotation.set(0, owner.facing, 0);
      group.position.y = -radius;
      delete group.userData.action;
    }
    return;
  }
  const day = mode === 'daycare' ? daycarePose(slot, t) : null;
  let pose: Point & { yaw: number };
  if (seat) {
    pose = { ...seat, y: seat.y + radius };
  } else {
    const anchor = useJourney.getState().island;
    if (anchor == null || anchor >= 0) return;
    const village = zone(anchor);
    pose = day
      ? { x: day.x - village.x, y: day.y + radius, z: day.z - village.z, yaw: day.yaw }
      : waitPose(slot, anchor, rig.parked ? rb.translation() : companionLanding(rb.translation(), radius), yaw);
  }
  if (!rig.parked) {
    release(rig);
    rig.parked = true;
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    rb.setEnabled(false);
  }
  rb.setTranslation(pose, true);
  sign.visible = false;
  // The physics step may already have run. Keep the disabled body's visual
  // root fixed to the chassis even on a frame with no simulation substep.
  if (seat) group.parent?.position.copy(pose);
  const action = seat ? 'bumper' : day?.action ?? 'wait', wave = t + slot * .6;
  const bow = action === 'eat' || action === 'drink';
  const play = action === 'play';
  const hop = play ? .32 * Math.abs(Math.sin(wave * 6)) : 0;
  const nod = bow ? .49 + .19 * Math.sin(wave * (action === 'eat' ? 8 : 5)) : 0;
  const tilt = play ? .15 * Math.sin(wave * 6) : 0;
  group.position.y = -radius + hop;
  group.rotation.set(nod, pose.yaw, tilt, 'YXZ');
  group.userData.action = action;
  return { yaw: pose.yaw, bumper: !!seat, scale: seat ? .39 : day ? .7 : 1, walk: action === 'walk', play };
}
