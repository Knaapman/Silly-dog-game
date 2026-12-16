import { inAdventure } from '../islands/journey';
import * as THREE from 'three';
import { playGurgle, playStomp } from '../audio';
import { gameNow } from '../clock';
import type { Species } from '../config';
import { usePhotos } from '../photo';
import { landingBeat, shakeBeat } from './reactions';
import { foamScale } from './foam';
import { emit, ring } from '../fx';
import { players, propPosition, props, shakeCamera } from '../runtime';
import type { createRig } from './AnimalModel';
import { MODEL_SCALE, RADIUS, UP } from './constants';
import type { FrameCtx } from './frame';
import { waterLevelAt } from '../terrain';
import { addFootprint, paintColor } from '../paint';
import { randomStream } from '../rng';

const random = randomStream('player.animate');

// The motion stays cosmetic. A little pig takes more steps than a long-legged cow over the same ground.
const gait: Record<Species, { pace: number; lift: number; sway: number; wag: number }> = {
  dog:      { pace: 2.15, lift: 0.075, sway: 0.045, wag: 10 },
  goat:     { pace: 1.94, lift: 0.105, sway: 0.032, wag: 6 },
  sheep:    { pace: 1.84, lift: 0.125, sway: 0.062, wag: 7 },
  unisheep: { pace: 1.73, lift: 0.145, sway: 0.052, wag: 8 },
  cat:      { pace: 2.08, lift: 0.028, sway: 0.022, wag: 2.6 },
  pig:      { pace: 2.65, lift: 0.048, sway: 0.102, wag: 4 },
  duck:     { pace: 2.51, lift: 0.052, sway: 0.145, wag: 0 },
  cow:      { pace: 1.72, lift: 0.048, sway: 0.075, wag: 3.8 },
  unicorn:  { pace: 1.65, lift: 0.094, sway: 0.034, wag: 4.1 }
};

/** The scene objects one animal moves around every frame. */
export type PlayerVisuals = {
  rig: ReturnType<typeof createRig>;
  yawGroup: THREE.Group | null;
  squashGroup: THREE.Group | null;
  sizeGroup: THREE.Group | null;
  flipGroup: THREE.Group | null;
  shadowRing: THREE.Mesh | null;
  beam: THREE.Mesh | null;
  marker: THREE.Object3D | null;
  tongue: THREE.Mesh | null;
  tongueTip: THREE.Mesh | null;
  /** When this animal (re)appeared, in game ms: the spawn beam fades out after that. */
  bornAt: number;
};

/** Everything you see: squash and flips, waddles, googly eyes, magic-food effects, tongue. */
export function animate(f: FrameCtx, vis: PlayerVisuals) {
  const { s, t, lv, tmp, dt, time, spec, rad, species, napping } = f;
  const r = vis.rig;
  const hSpeed = Math.hypot(lv.x, lv.z);
  const airborne = !s.grounded && !s.swimming && s.airTime > 0.08;

  const stride = gait[species];
  const still = hSpeed < 0.3 && s.grounded && !s.swimming;
  const free = !s.picking && !s.flopped && !napping && s.bonkTime <= 0 && s.poopTime <= 0 && s.stunned <= 0;
  const photo = usePhotos.getState().startedAt != null;
  const call = s.noiseAt > 0 && gameNow() - s.noiseAt < 960 && s.held == null && s.heldFriend == null;
  // Ease out past the shutter, which clears startedAt on the very frame that gets captured.
  const pose = free && (photo || (still && call));
  r.pose = THREE.MathUtils.lerp(r.pose, pose ? 1 : 0, 1 - Math.exp(-(pose ? 15 : 9) * dt));
  s.landingAge += dt;
  s.shakeAge += dt;
  const react = free && !photo && !s.hidden && !s.holdAt && !s.swimming && s.ridingOn == null;
  const land = react && s.grounded ? s.landingForce * landingBeat(s.landingAge) : 0;
  const shake = react && !airborne ? shakeBeat(s.shakeAge) : 0;
  const brace = react && airborne ? Math.min(1, Math.max(0, -lv.y / 9)) : 0;
  const side = f.slot % 2 ? -1 : 1;
  const beat = time + f.slot * 1.37;
  const wave = r.pose * (0.95 + 0.17 * Math.sin(beat * 15));
  s.idleTime = still ? s.idleTime + dt : 0;
  const curious = s.picking || (free && s.idleTime > 2 && !pose && s.held == null);
  // A dog or a piglet can suddenly catch a scent. Their friends prick up an ear in turn.
  // The other child's bark / quack catches a resting animal's attention.
  // Heads turn, never the body or controls. Don't let a repeated call lock a pose.
  let answering=0,friendAngle=0;
  if (still && react && !pose && !s.picking) for(const other of players.values()){
    const age=(gameNow()-other.noiseAt)*.001;
    if (other.slot===f.slot || other.asleep || other.noiseAt<=0 || age<0 || age>1.3) continue;
    const dx=other.position.x-t.x, dz=other.position.z-t.z;
    if (dx*dx+dz*dz>100) continue;
    answering=Math.sin(Math.PI*age/1.3);
    const angle=Math.atan2(dx,dz)-s.facing;
    friendAngle=THREE.MathUtils.clamp(Math.atan2(Math.sin(angle),Math.cos(angle)),-.8,.8);
    break;
  }
  const listen = answering || (curious ? Math.max(0, 1 - Math.abs(beat % 6.7 - 3) * 1.3) : 0);
  const sniff = species === 'dog' || species === 'pig' ? listen * (0.47 + 0.12 * Math.sin(beat * 18)) : 0;
  if (r.foam) {
    const foam = foamScale(f.rt);
    r.foam.visible = foam > 0;
    if (r.foam.visible) r.foam.scale.setScalar(foam);
  }

  if (vis.yawGroup) {
    const yg = vis.yawGroup;
    yg.visible = !s.hidden;
    yg.rotation.y = s.picking ? 0 : s.flopped ? yg.rotation.y : s.facing;
    // sit low in the water: right down in the shallow fountain, less where the water is deep
    const swimDip = s.swimming ? -Math.max(0, 0.32 - Math.max(0, (inAdventure()?0:waterLevelAt(t.x,t.z)) - s.groundY)) + Math.sin(time * 3) * 0.04 : 0;
    yg.position.y = THREE.MathUtils.lerp(yg.position.y, -rad + swimDip, 1 - Math.exp(-10 * dt));
  }

  // squash & stretch spring
  s.squashVel += (-120 * s.squash - 10 * s.squashVel) * dt;
  s.squash += s.squashVel * dt;
  if (vis.squashGroup) {
    const q = THREE.MathUtils.clamp(s.squash, -0.5, 0.6);
    vis.squashGroup.scale.set(1 + q * 0.5, 1 - q, 1 + q * 0.5);
  }

  // flips
  if (vis.flipGroup) {
    const fg = vis.flipGroup;
    if (s.flip) {
      s.flip.t += dt;
      const p = Math.min(1, s.flip.t / s.flip.dur);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      fg.rotation.set(0, 0, 0);
      fg.rotation[s.flip.axis] = eased * Math.PI * 2 * s.flip.dir;
      if (p >= 1) {
        s.flip = null;
        fg.rotation.set(0, 0, 0);
      }
    } else if (s.stunned > 0) {
      fg.rotation.y += dt * 20;
    } else {
      fg.rotation.y = THREE.MathUtils.lerp(fg.rotation.y % (Math.PI * 2), 0, 1 - Math.exp(-12 * dt));
    }
  }

  // body lunge / bob / tilt
  if (r.body) {
    const bonking = s.bonkTime > 0;
    const moving = hSpeed > 0.6 && s.grounded;
    if (moving) s.walkPhase += hSpeed * dt * stride.pace;
    const pooping = s.poopTime > 0;
    const bob = moving ? Math.abs(Math.sin(s.walkPhase)) * stride.lift : Math.sin(beat * 2.2) * 0.012;
    // Squatting: bottom down, nose up, with a little straining shiver.
    const targetPitch = pooping ? -0.3 : bonking ? 0.35 : airborne ? THREE.MathUtils.clamp(-lv.y * 0.03, -0.35, 0.35) : 0;
    r.body.position.y = pooping ? -0.12 : bob + 0.045 * r.pose - 0.062 * land;
    r.body.position.x = pooping ? Math.sin(time * 70) * 0.012 : 0;
    r.body.position.z = THREE.MathUtils.lerp(r.body.position.z, bonking ? 0.28 : 0, 1 - Math.exp(-25 * dt));
    r.body.rotation.x = THREE.MathUtils.lerp(r.body.rotation.x, targetPitch, 1 - Math.exp(-(pooping ? 30 : 12) * dt));
    // A full tummy waddles.
    const waddle = stride.sway + 0.03 * s.belly;
    r.body.rotation.z = THREE.MathUtils.lerp(r.body.rotation.z, moving ? -Math.sin(s.walkPhase) * waddle : side * r.pose * 0.072 + 0.24 * shake, 1 - Math.exp(-13 * dt));
  }

  // Belly: a springy size that jiggles on every bite and shrinks with every poop.
  const bellyTarget = s.belly === 0 ? 0.8 : 0.96 + 0.11 * s.belly;
  s.bellyVel += (-170 * (s.bellyScale - bellyTarget) - 8 * s.bellyVel) * dt;
  s.bellyScale = Math.max(0.5, s.bellyScale + s.bellyVel * dt);
  if (r.belly) {
    r.belly.scale.setScalar(s.bellyScale);
    r.belly.visible = s.bellyScale > 0.82;
  }
  vis.sizeGroup?.scale.setScalar(s.size);

  // Rosy cheeks: straining to poop, or a mouth full of chili.
  if (r.cheeks) {
    const cheekTarget = s.power === 'chili' ? 1.25 + Math.sin(time * 18) * 0.12 : s.poopTime > 0 ? 1 : 0.001 + 0.86 * r.pose;
    const cs = THREE.MathUtils.lerp(r.cheeks.scale.x, cheekTarget, 1 - Math.exp(-14 * dt));
    r.cheeks.scale.setScalar(cs);
    r.cheeks.visible = cs > 0.05;
  }

  // What each magic food looks like while it lasts.
  if (s.power && !s.hidden) {
    s.powerFx -= dt;
    const headY = t.y + (spec.head[1] * MODEL_SCALE + 0.1) * s.size - rad;
    if (s.power === 'beans' && s.powerFx <= 0) {
      // rumbly tummy: little green puffs from the bottom
      s.powerFx = 0.3;
      tmp.c.copy(s.pos).addScaledVector(tmp.fwd, -0.55 * s.size);
      emit('puff', [tmp.c.x, t.y - 0.1, tmp.c.z], { count: 1, color: ['#b5e48c', '#99d98c'], speed: 0.4, up: 0.6, size: 0.22 });
      if (random() < 0.15) playGurgle(s.pos);
    } else if (s.power === 'chili' && s.powerFx <= 0) {
      // steam out of the ears, sparks under fast feet
      s.powerFx = 0.2;
      const sx = Math.cos(s.facing) * 0.25 * s.size;
      const sz = -Math.sin(s.facing) * 0.25 * s.size;
      emit('puff', [t.x + sx, headY + 0.2, t.z + sz], { count: 1, color: '#ffffff', speed: 0.5, up: 2.5, size: 0.2 });
      emit('puff', [t.x - sx, headY + 0.2, t.z - sz], { count: 1, color: '#ffffff', speed: 0.5, up: 2.5, size: 0.2 });
      if (hSpeed > 4 && s.grounded) emit('star', [t.x, s.groundY + 0.1, t.z], { count: 2, color: ['#ff9100', '#ffd23f'], speed: 1.5, up: 1.5, size: 0.12 });
    }
  }
  if (s.power === 'giant' && s.grounded && hSpeed > 1.5 && !s.swimming) {
    // STOMP STOMP
    s.stompTimer -= dt;
    if (s.stompTimer <= 0) {
      s.stompTimer = 0.36;
      playStomp(s.pos);
      shakeCamera(0.12);
      emit('puff', [t.x, s.groundY + 0.1, t.z], { count: 4, color: '#f5f0e6', speed: 2.5, up: 0.4, size: 0.4 });
    }
  }

  if (r.head) {
    const bonking = s.bonkTime > 0;
    const lookAround = answering ? answering*friendAngle : s.picking ? Math.sin(time*1.65)*.235 : curious ? Math.sin(beat * 0.9) * 0.5 : 0;
    const chewing = s.chew > 0 ? Math.sin(time * 30) * 0.12 : 0;
    const targetX = (napping ? 0.7 : bonking ? 0.55 : s.noiseTime > 0 ? -0.5 + Math.sin(time * 40) * 0.05 : s.held != null ? 0.15 : curious ? -0.19 : -0.1) + chewing + sniff - 0.13 * r.pose + 0.37 * land + 0.18 * brace;
    r.head.rotation.x = THREE.MathUtils.lerp(r.head.rotation.x, targetX, 1 - Math.exp(-18 * dt));
    r.head.rotation.y = THREE.MathUtils.lerp(r.head.rotation.y, lookAround + 0.65 * shake, 1 - Math.exp(-(shake ? 38 : 6) * dt));
    const tilt = answering ? .32*side*answering : curious ? Math.sin(beat * 2.4) * 0.19 + listen * 0.15 : side * r.pose * 0.32;
    r.head.rotation.z = s.flopped ? Math.sin(time * 9) * 0.3 : THREE.MathUtils.lerp(r.head.rotation.z, tilt + 0.37 * shake, 1 - Math.exp(-(shake ? 30 : 7) * dt));
  }

  const legAmp = Math.min(1, hSpeed / 5) * 0.75;
  r.legs.forEach((leg, i) => {
    if (!leg) return;
    const front = i < 2;
    const phase = i === 0 || i === 3 ? 0 : Math.PI;
    let target: number;
    if (s.ridingOn != null) target = front ? -0.8 : -1.25; // sitting, legs forward
    else if (s.flopped || s.stunned > 0) target = Math.sin(time * 26 + i * 1.7) * 1.1;
    else if (s.swimming) target = Math.sin(time * 14 + phase) * 0.8;
    else if (airborne) target = front ? -0.9 : 0.8;
    else if (hSpeed > 0.6) target = Math.sin(s.walkPhase + phase) * legAmp;
    else target = 0;
    const waving = species !== 'duck' && i === (side > 0 ? 1 : 0);
    if (waving) target = THREE.MathUtils.lerp(target, -1.83, r.pose);
    leg.rotation.z = (waving ? side * wave : 0) + (i % 2 ? 1 : -1) * (0.32 * land + 0.13 * brace);
    leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, target, 1 - Math.exp(-20 * dt));
  });

  if (r.tail) {
    // Integrate speed rather than multiplying elapsed time by velocity (that made tails snap on turns).
    const excited = answering>.12 || s.noiseTime > 0 || pose || (react && (s.shakeAge < 0.7 || s.landingAge < 0.6));
    const rate = napping ? 0.85 : stride.wag + Math.min(hSpeed, 9) * 0.65 + (excited ? 7 : 0);
    r.wagPhase = (r.wagPhase + dt * rate) % (2 * Math.PI);
    const wag = Math.sin(r.wagPhase + f.slot) * (napping ? 0.08 : excited || hSpeed > 1 ? 0.82 : 0.35);
    r.tail.rotation.y = species === 'pig' ? 0 : wag;
    r.tail.rotation.z = species === 'pig' ? r.wagPhase : species === 'cat' ? 0.52 * wag : 0;
    r.tail.rotation.x = THREE.MathUtils.lerp(r.tail.rotation.x, s.poopTime > 0 ? -1.1 : 0, 1 - Math.exp(-20 * dt));
  }

  const follow = 1 - Math.exp(-15 * dt);
  r.ears.forEach((ear, i) => {
    if (!ear) return;
    const sign = i ? 1 : -1;
    const twitch = listen * Math.max(0, Math.sin(beat * 13 + i * Math.PI));
    const flop = THREE.MathUtils.clamp(-lv.y * 0.05, -0.5, 0.5) + Math.sin(s.walkPhase * 2 + i) * 0.12 * Math.min(1, hSpeed / 5);
    let lift = 0.38 * twitch + r.pose * 0.22;
    if (species === 'dog') {
      lift += airborne ? 1.3 : 0.038 + Math.min(1, hSpeed / 8) * (0.5 + 0.28 * Math.sin(s.walkPhase * 2));
      if (sign === side) lift += wave * 0.7;
    } else if (species === 'duck') {
      // A duck's "ears" are its wings. Swing the trailing feathers out, then flap.
      const spread = airborne || pose ? 1 : s.swimming ? 0.48 : 0;
      ear.rotation.y = THREE.MathUtils.lerp(ear.rotation.y, -sign * spread * 1.18, follow);
      lift = spread * (0.56 + 0.64 * Math.sin(beat * 19));
    } else if (species === 'cat' || species === 'unicorn') {
      lift *= -1;
    }
    ear.rotation.z = THREE.MathUtils.lerp(ear.rotation.z, sign * (lift + 0.58 * land) - 0.73 * shake, follow);
    ear.rotation.x = THREE.MathUtils.lerp(ear.rotation.x, flop + (s.flopped ? Math.sin(time * 20 + i) : 0), follow);
  });

  // Alternate which eye winks on neighbouring players. Keep the other eye open for the picture.
  const blink = Math.max(0, 1 - Math.abs(beat % 4.37 - 3.42) / 0.094);
  for (let i = 0; i < r.eyes.length; i++) {
    const eye = r.eyes[i];
    if (!eye) continue;
    const wink = i === (side > 0 ? 1 : 0) ? r.pose : 0;
    const closed = Math.max(wink, blink * (1 - r.pose), land, 0.94 * Math.abs(shake));
    eye.scale.y = napping ? 0.075 : (1 + 0.17 * brace) * (1 - 0.935 * closed);
    eye.rotation.z = -side * wink * 0.21;
  }
  if (r.pant) {
    const pant = Math.sin(time * (7 + Math.min(7,hSpeed)));
    r.pant.scale.y = s.chew > 0 || s.held != null ? .35 : 1 + .085 * pant - 0.38 * land;
    r.pant.rotation.x = -.06 + .15 * pant - Math.min(.38,hSpeed*.04);
    r.pant.rotation.z = -.27 + .075 * Math.sin(time*4);
  }
  googlyEyes(f, vis);

  if (r.mud) {
    r.mud.visible = s.mud > 0.02;
    r.mud.scale.setScalar(Math.max(0.001, s.mud));
  }
  if (r.paint) {
    r.paint.visible = s.paint > 0.02;
    r.paint.scale.setScalar(Math.max(0.001, 0.4 + 0.6 * s.paint));
    r.paintMat.color.set(paintColor(s.paintColor));
  }
  // painted paws: a trail of coloured prints, left, right, left...
  if (s.paint > 0.1 && s.grounded && !s.swimming && !s.hidden && hSpeed > 1) {
    s.pawStride += hSpeed * dt;
    if (s.pawStride > 0.55) {
      s.pawStride = 0;
      s.pawSide = -s.pawSide;
      const yaw = Math.atan2(tmp.fwd.x, tmp.fwd.z);
      addFootprint({ x: s.pos.x + Math.cos(yaw) * 0.14 * s.pawSide, y: s.groundY + 0.015, z: s.pos.z - Math.sin(yaw) * 0.14 * s.pawSide, yaw, color: s.paintColor, at: gameNow() });
    }
  }

  // a unicorn (or a unisheep) leaves a little rainbow of sparkles behind when it runs
  if ((species === 'unicorn' || species === 'unisheep') && hSpeed > 2 && !s.hidden && random() < 0.4) {
    tmp.c.copy(s.pos).addScaledVector(tmp.fwd, -0.6 * s.size);
    emit('star', [tmp.c.x, t.y - 0.1, tmp.c.z], { count: 1, color: ['#ff4d5e', '#ffd23f', '#22c55e', '#3b82f6', '#a855f7'], speed: 0.6, up: 1, size: 0.1, life: 0.9 });
  }

  // ripples while paddling
  if (s.swimming) {
    s.rippleTimer -= dt;
    if (s.rippleTimer <= 0) {
      s.rippleTimer = hSpeed > 1 ? 0.35 : 0.9;
      ring([t.x, (inAdventure()?0:waterLevelAt(t.x,t.z)) + 0.06, t.z], { color: '#d9f3ff', radius: 1.6, duration: 0.9 });
    }
  }

  worldHelpers(f, vis);
}

/** Googly eyes: the pupils slosh around with acceleration (and spin while dizzy). */
function googlyEyes(f: FrameCtx, vis: PlayerVisuals) {
  const { s, dt, time } = f;
  const r = vis.rig;
  // Paused (dt 0): leave the pupils where they are rather than divide by zero.
  if (dt <= 0) return;
  const er = r.eyeRadius;
  const rightX = Math.cos(s.facing);
  const rightZ = -Math.sin(s.facing);
  const ax = THREE.MathUtils.clamp(((s.vel.x - s.prevVel.x) * rightX + (s.vel.z - s.prevVel.z) * rightZ) / dt, -120, 120);
  const ay = THREE.MathUtils.clamp((s.vel.y - s.prevVel.y) / dt, -120, 120);
  const maxR = er * 0.22;
  s.pupils.forEach((p, i) => {
    if (s.flopped || s.stunned > 0) {
      p.x = Math.cos(time * 14 + i * Math.PI) * maxR;
      p.y = Math.sin(time * 14 + i * Math.PI) * maxR;
      p.vx = p.vy = 0;
    } else {
      const k = 240 + i * 60;
      const c = 5 + i * 2;
      p.vx += (-k * p.x - c * p.vx - ax * 0.0022) * dt;
      p.vy += (-k * (p.y + er * 0.1) - c * p.vy - ay * 0.0022) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const len = Math.hypot(p.x, p.y);
      if (len > maxR) {
        const nx = p.x / len;
        const ny = p.y / len;
        p.x = nx * maxR;
        p.y = ny * maxR;
        const vn = p.vx * nx + p.vy * ny;
        if (vn > 0) {
          p.vx -= 1.7 * vn * nx;
          p.vy -= 1.7 * vn * ny;
        }
      }
    }
    const pupil = r.pupils[i];
    if (pupil) pupil.position.set(p.x + (i ? -1 : 1)*er*.147, p.y + er*.069, er*.901);
  });
}

/** World-space helpers: landing shadow, spawn beam, player marker, tongue. */
function worldHelpers(f: FrameCtx, vis: PlayerVisuals) {
  const { s, t, tmp, dt, time, spec, rad } = f;
  if (vis.shadowRing) {
    const sr = vis.shadowRing;
    const height = Math.max(0, t.y - rad - s.groundY);
    sr.position.set(t.x, s.groundY + 0.04, t.z);
    sr.scale.setScalar(THREE.MathUtils.clamp(1 - height * 0.04, 0.55, 1) * s.size);
    sr.visible = f.hit != null && !s.hidden;
  }
  if (vis.beam) {
    const age = (gameNow() - vis.bornAt) / 1000;
    const b = vis.beam;
    b.visible = !inAdventure() && !s.picking && age < 2.5;
    if (b.visible) {
      b.position.set(t.x, t.y + 6, t.z);
      (b.material as THREE.MeshBasicMaterial).opacity = 0.35 * (1 - age / 2.5);
    }
  }
  if (vis.marker) {
    const m = vis.marker;
    m.visible = players.size > 1 && !s.hidden;
    m.position.set(t.x, t.y + (spec.head[1] * MODEL_SCALE + (f.hat === 'none' ? 0 : 0.4)) * s.size + 0.2 + Math.sin(time * 4) * 0.08, t.z);
    m.rotation.y += dt * 3;
  }
  if (vis.tongue && vis.tongueTip) {
    let target: THREE.Vector3 | null = null;
    const friend = s.heldFriend != null ? players.get(s.heldFriend) : undefined;
    if (friend) {
      // stuck to the friend's face
      tmp.d.copy(tmp.mouth).sub(friend.position).normalize();
      target = tmp.p.copy(friend.position).addScaledVector(tmp.d, RADIUS * friend.size * 0.9);
      target.y += 0.25 * friend.size;
    } else if (s.held != null) {
      const prop = props.get(s.held);
      if (prop && propPosition(prop, tmp.p)) {
        tmp.d.copy(tmp.mouth).sub(tmp.p).normalize();
        target = tmp.p.addScaledVector(tmp.d, prop.radius * 0.85);
      }
    } else if (s.lickMiss > 0) {
      const phase = 1 - s.lickMiss / 0.32;
      const reach = Math.sin(phase * Math.PI) * 1.8;
      target = tmp.p.copy(tmp.mouth).addScaledVector(tmp.fwd, reach);
    }
    const show = target != null && target.distanceTo(tmp.mouth) > 0.05;
    vis.tongue.visible = show;
    vis.tongueTip.visible = show;
    if (show && target) {
      tmp.d.copy(target).sub(tmp.mouth);
      const len = tmp.d.length();
      vis.tongue.position.copy(tmp.mouth).addScaledVector(tmp.d, 0.5);
      tmp.q.setFromUnitVectors(UP, tmp.d.normalize());
      vis.tongue.quaternion.copy(tmp.q);
      vis.tongue.scale.set(1, len, 1);
      vis.tongueTip.position.copy(target);
    }
  }
}
