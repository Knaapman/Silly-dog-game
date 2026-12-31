import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import { BallCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as T from 'three';
import { playCheep, playGiggle, playTwinkle } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, poof } from '../fx';
import { nightLight } from '../night/daylight';
import { club } from '../play/club-rewards';
import { useCompanions } from '../play/companion-state';
import { markMoment } from '../play/moments';
import { players } from '../runtime';
import { useGame } from '../store';
import { liftIfUnder } from '../world/ground';
import { companionGroups, parkCompanion } from '../world/dino-motion';
import { release, rideCompanion, saddle } from '../world/dino-ride';
import { district } from '../worldspace';
import { takeBirth, useGallery } from './gallery';
import { makeDrawing } from './model';
import type { Sketch } from './sketch';

const radius = .43;
const giggle = (p: T.Vector3) => playGiggle(p, 1.37);

// Mount in WorldPark, not the streamed clubhouse. A new park visit puts the
// selected friend beside its owner without replaying the birth or the movie.
export function DrawingFriends({ anchor }: { anchor: number }) {
  const kids = useGame(s => s.players);
  const albums = useGallery(s => s.albums);
  const modes = useCompanions(s => s.modes);
  if (!kids.length) return null;
  return <>{albums.map((book, slot) => {
    const child = kids.find(k => k.slot === slot && !k.bot && !k.picking && !k.asleep);
    const sketch = book?.drawings[book.active];
    if (!sketch || (!child && modes[slot] !== 'daycare')) return null;
    return <Friend key={slot + ':' + child?.joinedAt + ':' + book.active} slot={slot} anchor={anchor} sketch={sketch} />;
  })}</>;
}

function Friend({ slot, anchor, sketch }: { slot: number; anchor: number; sketch: Sketch }) {
  const body = useRef<RapierRigidBody>(null);
  const sign = useRef<T.Sprite>(null);
  const model = useMemo(() => makeDrawing(sketch), [sketch]);
  const offset = useMemo(() => district(anchor, -1), [anchor]);
  const state = useMemo(() => ({
    harness: saddle(), entry: { getBody: () => body.current, heldBy: null, enabled: true },
    placed: false, age: 0, dance: 0, lag: 0, yaw: 0, lastSound: 0, lastJump: 0, echoAt: 0
  }), [model]);
  useEffect(() => () => {
    release(state.harness);
    state.harness.cue.map.dispose();
    model.dispose();
  }, [model, state]);

  useGameFrame((_, dt) => {
    const p = players.get(slot), rb = body.current;
    if (!dt || !rb || !sign.current) return;
    const t = gameClock.time, rig = state.harness;
    const at = p?.position;
    const inside = at && Math.abs(at.x - offset.x - club.x) < 7.6 && Math.abs(at.z - offset.z - club.z) < 5;
    if (p && !state.placed) {
      state.placed = true;
      state.lastSound = p.noiseAt;
      state.lastJump = p.jumpedAt;
      const start = inside
        ? { x: offset.x + club.x - 3 + slot * 1.85, y: 1, z: offset.z + club.z }
        : { x: at.x, y: at.y + .7, z: at.z + 2.2 };
      rb.setTranslation(start, true);
      rb.setLinvel({ x: 0, y: 3, z: 0 }, true);
      if (takeBirth(slot, sketch)) {
        state.dance = 2.8;
        markMoment('drawing', p, sketch);
        burstConfetti([start.x, start.y, start.z], 32, 4);
        playTwinkle(start);
      }
    }
    state.age += dt;
    const group = model.group;
    const parked = parkCompanion(rig, rb, slot, group, sign.current, radius, state.yaw);
    if (parked) {
      state.yaw = parked.yaw;
      state.lag = state.echoAt = state.dance = 0;
      state.lastSound = p?.noiseAt ?? 0;
      state.lastJump = p?.jumpedAt ?? 0;
      group.scale.setScalar(parked.scale);
      group.userData.riding = false;
      group.userData.glow = nightLight.level;
      model.animate(t + slot * .5, parked.walk ? .85 : 0, nightLight.level, parked.play);
      return;
    }
    if (!p) return;
    state.dance = Math.max(0, state.dance - dt);
    liftIfUnder(rb, radius);
    const q = rb.translation(), v = rb.linvel();
    const facing = rideCompanion(rig, state.entry, p, true, sign.current, dt, state.yaw, giggle);
    if (facing !== undefined) state.yaw = facing;
    if (!rig.rider) {
      if (p.noiseAt > state.lastSound) {
        state.lastSound = p.noiseAt;
        state.dance = 2;
        playCheep(q);
        emit('heart', q, { color: PLAYER_COLORS[slot], count: 4, up: 3 });
      }
      if (p.jumpedAt > state.lastJump) {
        state.lastJump = p.jumpedAt;
        state.echoAt = t + .18;
      }
      const x = at.x - Math.sin(p.facing) * 2.35, z = at.z - Math.cos(p.facing) * 2.35;
      const d = Math.hypot(x - q.x, z - q.z);
      const near = Math.hypot(at.x - q.x, at.z - q.z) < 4.25;
      // Wait when the child turns back or aims a jump at the saddle.
      const wait = near && (!p.grounded || Math.hypot(p.velocity.x, p.velocity.z) < .7 ||
        state.age < .9 || (inside && state.dance > 0));
      const speed = wait || d < .52 ? 0 : Math.min(12.5, 1.3 + d * 2.4) / d;
      state.lag = !near && d > 7 ? state.lag + dt : 0;
      if (q.y < -3 || (state.lag > 1.35 && !p.isLaunched())) {
        rb.setTranslation({ x, y: at.y + .55, z }, true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
        poof([x, at.y, z], PLAYER_COLORS[slot], 8);
        state.lag = 0;
      } else {
        const hop = state.echoAt > 0 && t >= state.echoAt;
        if (hop) state.echoAt = 0;
        rb.setLinvel({
          x: T.MathUtils.damp(v.x, (x - q.x) * speed, 11, dt),
          y: hop && Math.abs(v.y) < .31 ? 5 : v.y,
          z: T.MathUtils.damp(v.z, (z - q.z) * speed, 11, dt)
        }, true);
      }
      const goal = speed ? Math.atan2(x - q.x, z - q.z) : Math.sin(t * 1.25) * .28;
      const turn = goal - state.yaw;
      state.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-8 * dt));
    }
    group.rotation.y = state.yaw;
    group.position.y = -radius;
    const grow = Math.min(1, state.age / .6);
    group.scale.setScalar((rig.rider ? .83 : 1) * (1 - Math.pow(1 - grow, 3) + .18 * Math.sin(grow * Math.PI)));
    group.userData.riding = !!rig.rider;
    group.userData.glow = nightLight.level;
    model.animate(t + slot * .5, Math.min(1, Math.hypot(v.x, v.z) / 5), nightLight.level, !rig.rider && state.dance > 0);
  });
  return (
    <RigidBody ref={body} position={[0, 40, 0]} colliders={false} enabledRotations={[false, false, false]}
      angularDamping={.6} linearDamping={.2}>
      <BallCollider args={[radius]} collisionGroups={companionGroups} density={.5} friction={.32} restitution={.08} />
      <primitive object={model.group} name={'Tekenvriend ' + slot} dispose={null} />
      <LabelSprite ref={sign} position-y={2.25} visible={false}>
        <spriteMaterial map={state.harness.cue.map} depthTest={false} depthWrite={false} />
      </LabelSprite>
    </RigidBody>
  );
}
