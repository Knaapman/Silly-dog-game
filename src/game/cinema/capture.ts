import type { Group } from 'three';
import type { RapierRigidBody } from '@react-three/rapier';
import type { PlayerInfo } from '../store';
import type { Rig } from '../player/AnimalModel';
import { finishTakes, tapes } from './library';
import { sampleAt } from './poses';

/** Once per sample, after animate(). A ragdoll spins its physics body,
 * whereas a deliberate flip spins the inner pivot of the plush animal. */
export function capturePose(
  time: number, info: PlayerInfo, body: RapierRigidBody, rig: Rig,
  yaw: Group | null, flip: Group | null, squash: Group | null, size: number
) {
  const tick = sampleAt(time);
  finishTakes(tick);
  if (!yaw?.visible || !rig.body || !flip || !squash || info.picking || info.asleep || info.bot) return;
  const out = tapes[info.slot]?.write(tick, info, info.joinedAt);
  if (!out) return;
  const pos = body.translation(), q = body.rotation();
  out[0] = pos.x;
  out[1] = pos.y;
  out[2] = pos.z;
  out[3] = q.x;
  out[4] = q.y;
  out[5] = q.z;
  out[6] = q.w;
  out[7] = yaw.rotation.y;
  out[8] = yaw.position.y;
  out[9] = size;
  out[10] = squash.scale.y;
  flip.quaternion.toArray(out, 11);
  rig.body.position.toArray(out, 15);
  out[18] = rig.body.rotation.x;
  out[19] = rig.body.rotation.z;
  out[20] = rig.head?.rotation.x ?? 0;
  out[21] = rig.head?.rotation.y ?? 0;
  out[22] = rig.head?.rotation.z ?? 0;
  for (let i = 0; i < 4; i++) out[23 + i] = rig.legs[i]?.rotation.x ?? 0;
  out[27] = rig.ears[0]?.rotation.x ?? 0;
  out[28] = rig.ears[1]?.rotation.x ?? 0;
  out[29] = rig.tail?.rotation.y ?? 0;
  out[30] = rig.belly?.scale.x ?? 0;
  out[31] = Number(!!rig.foam?.visible);
  out[32] = Number(!!rig.mud?.visible);
  out[33] = rig.pant?.scale.y ?? 0;
}
