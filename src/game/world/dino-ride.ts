import { useJourney } from '../islands/journey';
import { location } from '../worldspace';
import { groundPiece } from '../yard/lot';
import { Vector3, MathUtils } from 'three';
import { playRoar, playBoing } from '../audio';
import { getInput, type SourceId } from '../input';
import { canBoard, rider, vehicleOf, vehicleMotion, players, type PlayerRuntime, type PropEntry } from '../runtime';
import { gameClock } from '../clock';
import { ring, emit } from '../fx';
import { PLAYER_COLORS } from '../config';
import { SPEED_FACTOR, settings, LEASH_RADIUS } from '../settings';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { makeCue } from '../noiseCue';
import type { Sprite } from 'three';
import { inPlaySession, racing } from '../play/busy';
import { club } from '../play/club-rewards';
import { atGate } from '../play/daycare-layout';
import { carried } from '../play/items';
import { meals } from './dino-care';

export function saddle() {
  return { rider: null as PlayerRuntime | null, parked: false, waiting: 0, rest: 0, leap: 0, speed: new Vector3(), seat: new Vector3(), cue: makeCue() };
}
type Ride = ReturnType<typeof saddle>;
export function release(s: Ride) {
  if (s.rider && vehicleOf.get(s.rider) === s) s.rider.hold(null);
  s.rider = null;
  s.waiting = 0;
  s.rest = gameClock.time + 1;
}

// The dinosaur keeps its own dynamic body. Slopes, the ground and walls still
// matter. The player supplies direction, the camera follows the actual velocity.
export function ride(s: Ride, entry: PropEntry, owner: PlayerRuntime | undefined, fed: number, sign: Sprite, dt: number, angle: number) {
  return rideCompanion(s, entry, owner, fed >= meals, sign, dt, angle, playRoar);
}

// Drawings have their own bodies and voices. They never enter the dinosaur
// feeding or grab registries, but use the same saddle physics and soft leash.
export function rideCompanion(
  s: Ride, entry: Pick<PropEntry, 'getBody' | 'heldBy' | 'enabled'>, owner: PlayerRuntime | undefined,
  ready: boolean, sign: Sprite, dt: number, angle: number, sound: (at: Vector3) => void
) {
  const rb = entry.getBody()!;
  const pos = rb.translation(),
    v = rb.linvel(),
    t = gameClock.time;
  sign.visible = false;
  const active =
    owner &&
    !owner.bot &&
    !owner.asleep &&
    rider(owner.slot) === owner &&
    useGame.getState().players.some((child) => child.slot === owner.slot && !child.picking);
  if (
    s.rider &&
    (!active || s.rider !== owner || vehicleOf.get(s.rider) !== s || pos.y < -2 || owner.position.distanceToSquared(s.seat) > 36)
  ) {
    release(s);
    entry.enabled = true;
  }
  if (!active || !ready) {
    s.waiting = 0;
    return;
  }
  const pad = getInput(owner.source as SourceId);
  const here = location(useJourney.getState().island, owner.position);
  if (!s.rider) {
    // At a play station a call or jump belongs to the station. A new
    // boarding attempt must begin with a fresh, unclaimed call.
    const atClub = here.id === -1 && ((Math.abs(here.x - club.x) < 7.6 && Math.abs(here.z - club.z) < 5) || atGate(here.x, here.z));
    const close =
      !atClub &&
      canBoard(owner) &&
      entry.heldBy == null &&
      t >= s.rest &&
      Math.abs(pos.y - owner.position.y) < 2.45 &&
      Math.hypot(pos.x - owner.position.x, pos.z - owner.position.z) < 4.3 &&
      !inPlaySession.has(owner) && !racing.has(owner) && !carried(owner);
    // A landing on the saddle works too. Running alongside a pet or
    // using an action on a nearby toy must not take over the player.
    const onSaddle =
      !owner.grounded &&
      owner.jumpedAt > 0 &&
      t - owner.jumpedAt / 1000 < 1.2 &&
      owner.velocity.y < 0 &&
      owner.position.y - pos.y > 0.85 &&
      Math.hypot(pos.x - owner.position.x, pos.z - owner.position.z) < 1.36;
    const called = pad.held.noise && (!!s.waiting || pad.pressed.noise);
    s.waiting = close && owner.grounded && called && Math.hypot(pad.x, pad.z) < 0.32 ? s.waiting + dt : 0;
    if (!close) return;
    sign.visible = owner.grounded && Math.hypot(pad.x, pad.z) < 0.32;
    sign.layers.set(hintLayer(owner.slot));
    s.cue.paint(owner.source as SourceId, owner.slot, false, Math.min(1, s.waiting / 0.48));
    sign.scale.setScalar(0.52 + s.waiting * 0.32);
    if (!onSaddle && s.waiting < 0.48) return;
    sign.visible = false;
    s.rider = owner;
    s.waiting = 0;
    entry.enabled = false;
    vehicleMotion.set(s, s.speed);
    sound(owner.position);
    ring(owner.position, { color: PLAYER_COLORS[owner.slot], radius: 2.5 });
  } else if (pad.pressed.jump) {
    release(s);
    entry.enabled = true;
    owner.hop(8);
    return;
  }
  const prefs = settings();
  const piece = here.id === -3 ? groundPiece(here.x, here.z) : -1;
  const speed = (piece === 6 ? 17 : 11.4) * SPEED_FACTOR[prefs.speed];
  let x = pad.x * speed,
    z = pad.z * speed;
  if (!prefs.split)
    for (const p of players.values()) {
      if (p === owner || p.asleep || p.bot) continue;
      const dx = pos.x - p.position.x,
        dz = pos.z - p.position.z,
        d = Math.hypot(dx, dz),
        limit = LEASH_RADIUS[prefs.together];
      if (d > limit - 3) {
        const f = (Math.max(0, dx * x + dz * z) / (d * d)) * MathUtils.smoothstep(d, limit - 3, limit);
        x -= f * dx;
        z -= f * dz;
      }
    }
  const hop = (pad.pressed.noise || piece === 1 || piece === 2) && t > s.leap && Math.abs(v.y) < 0.6;
  if (hop) {
    s.leap = t + 1.1;
    emit('star', owner.position, { count: 14, up: 4, color: PLAYER_COLORS[owner.slot] });
    playBoing(owner.position, 1.3);
  }
  s.speed.set(v.x, 0, v.z);
  rb.setLinvel({ x: MathUtils.damp(v.x, x, 10, dt), y: hop ? 10.5 : v.y, z: MathUtils.damp(v.z, z, 10, dt) }, true);
  const turn = Math.atan2(x, z) - angle;
  const face = Math.hypot(x, z) > 0.5 ? angle + Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-11 * dt)) : angle;
  s.seat.set(pos.x - 0.27 * Math.sin(face), pos.y + 1.05 + 0.5 * owner.size, pos.z - 0.27 * Math.cos(face));
  owner.hold(s.seat, false, face, s);
  return face;
}
