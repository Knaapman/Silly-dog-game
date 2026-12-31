import {home,adopt,care} from '../play/Companions';
import { petMode, useCompanions } from '../play/companion-state';
import { meals, pets, type Companion, type Family, type Pet } from './dino-care';
import { companionGroups, companionLanding, parkCompanion } from './dino-motion';
import { release, ride, saddle } from './dino-ride';
import { activeDrawing } from '../drawing/gallery';
import { PLAYER_COLORS } from '../config';
import { BallCollider, interactionGroups, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { playCheep, playMoo, playPoof } from '../audio';
import { emit, poof } from '../fx';
import { distXZ, PASTURE, type Vec3 } from '../layout';
import { lambert } from '../materials';
import { allocPropId, players, registerProp, spawners, type PropEntry } from '../runtime';
import { useGame } from '../store';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { groundHeight } from '../terrain';
import { randomStream } from '../rng';
import { worldPoint } from '../worldspace';
import { liftIfUnder } from './ground';

const random = randomStream('critters');

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function GooglyEye({ x, y, z, r }: { x: number; y: number; z: number; r: number }) {
  return (
    <group position={[x, y, z]}>
      <mesh material={lambert('#ffffff')}>
        <sphereGeometry args={[r, 10, 8]} />
      </mesh>
      <mesh position={[0, -r * 0.15, r * 0.75]} material={lambert('#111111')}>
        <sphereGeometry args={[r * 0.5, 8, 6]} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Cows: wander the pasture, moo, and tip over when headbutted (then get back up).

const COW_RADIUS = 0.75;

function Cow({ index }: { index: number }) {
  const body = useRef<RapierRigidBody>(null);
  const yaw = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Group>(null);
  const id = useMemo(() => allocPropId(), []);
  const home = useMemo(
    () => new THREE.Vector3(PASTURE.center[0] - 3 + index * 3, groundHeight(PASTURE.center[0] - 3 + index * 3, PASTURE.center[1] + (index % 2 ? 1.5 : -1.5)) + COW_RADIUS + 0.1, PASTURE.center[1] + (index % 2 ? 1.5 : -1.5)),
    [index]
  );
  const s = useRef({ mode: 'graze' as 'graze' | 'walk' | 'tipped' | 'held', timer: 2 + index, facing: index * 2, target: home.clone(), walk: 0, mooIn: 4 + index * 3 });
  const entryRef = useRef<PropEntry | null>(null);
  const resetToken = useGame((st) => st.resetToken);

  const tip = () => {
    const rb = body.current;
    if (!rb) return;
    s.current.mode = 'tipped';
    s.current.timer = 3.5;
    rb.setEnabledRotations(true, true, true, true);
    const f = s.current.facing;
    rb.setAngvel({ x: Math.cos(f) * 7, y: 0, z: -Math.sin(f) * 7 }, true);
    playMoo(rb.translation());
  };

  useEffect(() => {
    const entry: PropEntry = {
      id,
      kind: 'cow',
      getBody: () => body.current,
      radius: COW_RADIUS,
      launch: 7,
      heavy: true,
      grabbable: true,
      enabled: true,
      heldBy: null,
      onBonk: () => tip(),
      onGrab: () => {
        s.current.mode = 'held';
        playMoo(body.current?.translation());
      }
    };
    entryRef.current = entry;
    return registerProp(entry);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const lastReset = useRef(resetToken);
  useEffect(() => {
    if (lastReset.current === resetToken) return;
    lastReset.current = resetToken;
    const rb = body.current;
    if (!rb) return;
    rb.setEnabledRotations(false, false, false, true);
    rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    rb.setTranslation(home, true);
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
    s.current.mode = 'graze';
  }, [resetToken, home]);

  useGameFrame((_, delta) => {
    const rb = body.current;
    const entry = entryRef.current;
    if (!rb || !entry) return;
    if (entry.heldBy == null) liftIfUnder(rb, COW_RADIUS);
    const dt = Math.min(delta, 0.05);
    const c = s.current;
    const t = rb.translation();
    const v = rb.linvel();
    const time = gameClock.time + index * 3;
    c.timer -= dt;
    if (entry.heldBy != null) c.mode = 'held';
    else if (c.mode === 'held') c.mode = 'graze';
    if (t.y < -5) rb.setTranslation(home, true);

    if (c.mode === 'tipped') {
      if (c.timer <= 0 && Math.hypot(v.x, v.y, v.z) < 1.5) {
        rb.setEnabledRotations(false, false, false, true);
        rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
        rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
        rb.setLinvel({ x: 0, y: 5, z: 0 }, true);
        poof([t.x, t.y, t.z], '#ffffff', 10);
        playMoo(t);
        c.mode = 'graze';
        c.timer = 2;
      }
    } else if (c.mode !== 'held') {
      let speed = 0;
      if (c.mode === 'graze') {
        if (c.timer <= 0) {
          c.mode = 'walk';
          c.timer = 6;
          c.target.set(
            PASTURE.center[0] + (random() - 0.5) * (PASTURE.size[0] - 3),
            0,
            PASTURE.center[1] + (random() - 0.5) * (PASTURE.size[1] - 3)
          );
        }
      } else {
        const d = distXZ(t.x, t.z, c.target.x, c.target.z);
        if (d < 0.8 || c.timer <= 0) {
          c.mode = 'graze';
          c.timer = 3 + random() * 4;
        } else {
          c.facing = lerpAngle(c.facing, Math.atan2(c.target.x - t.x, c.target.z - t.z), 1 - Math.exp(-3 * dt));
          speed = 1.1;
        }
      }
      const k = 1 - Math.exp(-4 * dt);
      rb.setLinvel({ x: v.x + (Math.sin(c.facing) * speed - v.x) * k, y: v.y, z: v.z + (Math.cos(c.facing) * speed - v.z) * k }, true);
      c.mooIn -= dt;
      if (c.mooIn <= 0) {
        c.mooIn = 8 + random() * 10;
        playMoo(t);
      }
    }

    const hs = Math.hypot(v.x, v.z);
    c.walk += hs * dt * 3;
    if (yaw.current && c.mode !== 'tipped') yaw.current.rotation.y = c.facing;
    if (head.current) head.current.rotation.x = c.mode === 'graze' ? 0.7 + Math.sin(time * 3) * 0.08 : Math.sin(c.walk) * 0.08;
    if (tail.current) tail.current.rotation.z = Math.sin(time * 3) * 0.4;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = c.mode === 'tipped' ? Math.sin(time * 18 + i) * 0.8 : hs > 0.2 ? Math.sin(c.walk + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.5 : 0;
    });
  });

  const spot = '#2b2b2b';
  return (
    <RigidBody ref={body} position={[home.x, home.y, home.z]} colliders={false} enabledRotations={[false, false, false]} linearDamping={0.4} angularDamping={0.8}>
      <BallCollider args={[COW_RADIUS]} density={1.4} friction={0.6} restitution={0.1} />
      <group ref={yaw} position={[0, -COW_RADIUS, 0]}>
        <mesh castShadow position={[0, 1.05, 0]} material={lambert('#ffffff')}>
          <boxGeometry args={[1.0, 0.8, 1.7]} />
        </mesh>
        {[[0.51, 1.1, 0.2, 0.3], [-0.51, 1.0, -0.4, 0.35], [0.2, 1.46, -0.3, 0.28], [-0.3, 1.46, 0.4, 0.22]].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} scale={[0.2, 1, 1]} material={lambert(spot)}>
            <sphereGeometry args={[r, 10, 8]} />
          </mesh>
        ))}
        <mesh position={[0, 0.6, -0.2]} material={lambert('#ffb3c6')}>
          <sphereGeometry args={[0.2, 10, 8]} />
        </mesh>
        <group ref={head} position={[0, 1.35, 0.9]}>
          <mesh castShadow position={[0, 0, 0.25]} material={lambert('#ffffff')}>
            <boxGeometry args={[0.6, 0.55, 0.6]} />
          </mesh>
          <mesh position={[0, -0.12, 0.58]} material={lambert('#ffb3c6')}>
            <boxGeometry args={[0.55, 0.3, 0.2]} />
          </mesh>
          {[-1, 1].map((sx) => (
            <mesh key={`h${sx}`} position={[sx * 0.22, 0.35, 0.2]} rotation={[0, 0, sx * -0.4]} material={lambert('#f5e6c8')}>
              <coneGeometry args={[0.06, 0.25, 6]} />
            </mesh>
          ))}
          {[-1, 1].map((sx) => (
            <mesh key={`e${sx}`} position={[sx * 0.4, 0.15, 0.2]} scale={[1, 0.4, 0.7]} material={lambert(spot)}>
              <sphereGeometry args={[0.16, 8, 6]} />
            </mesh>
          ))}
          <GooglyEye x={-0.16} y={0.12} z={0.56} r={0.09} />
          <GooglyEye x={0.16} y={0.12} z={0.56} r={0.09} />
        </group>
        <group ref={tail} position={[0, 1.3, -0.86]}>
          <mesh position={[0, -0.3, 0]} material={lambert('#ffffff')}>
            <cylinderGeometry args={[0.04, 0.04, 0.6, 5]} />
          </mesh>
          <mesh position={[0, -0.62, 0]} material={lambert(spot)}>
            <sphereGeometry args={[0.08, 6, 5]} />
          </mesh>
        </group>
        {[[-0.35, 0.6], [0.35, 0.6], [-0.35, -0.6], [0.35, -0.6]].map(([x, z], i) => (
          <group
            key={i}
            position={[x, 0.7, z]}
            ref={(g) => {
              legs.current[i] = g;
            }}
          >
            <mesh position={[0, -0.35, 0]} material={lambert('#ffffff')}>
              <cylinderGeometry args={[0.1, 0.09, 0.7, 8]} />
            </mesh>
            <mesh position={[0, -0.68, 0]} material={lambert(spot)}>
              <cylinderGeometry args={[0.1, 0.1, 0.1, 8]} />
            </mesh>
          </group>
        ))}
      </group>
    </RigidBody>
  );
}

export function Cows() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Cow key={i} index={i} />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Baby dinosaurs: hatch from eggs and follow whoever hatched them, copying their jumps
// and answering their noises with a little cheep.

const DINO_COLORS = ['#7ed957', '#5ec8f2', '#ff9ecb', '#ffb020', '#b388ff'];
const DINO_RADIUS = 0.32;
const hatchlingGroups = interactionGroups(0);

type DinoInfo = { id: number; joined?: number; owner: number; color: string; start: Vec3; order: number; friend?: Companion; restored?: boolean };

function standUpright(rb: RapierRigidBody) {
  rb.setEnabledRotations(false, false, false, true);
  rb.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
  rb.setAngvel({ x: 0, y: 0, z: 0 }, true);
}

function BabyDino({ info, onGone }: { info: DinoInfo; onGone: (id: number) => void }) {
  const body = useRef<RapierRigidBody>(null);
  const yaw = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Group>(null);
  const id = useMemo(() => allocPropId(), []);
  const s = useRef({
    facing: 0,
    walk: 0,
    lastJump: 0,
    lastNoise: 0,
    hopAt: 0,
    cheepAt: 0,
    lostFor: 0,
    orphanFor: 0,
    tumble: 0,
    gone: false
  });
  const entryRef = useRef<PropEntry | null>(null);
  const target = useMemo(() => new THREE.Vector3(), []);
  const newborn = useRef(!info.restored);
  const companion = useRef<Pet | null>(null);
  const sign = useRef<THREE.Sprite>(null);
  const seat = useRef<THREE.Mesh>(null);
  const hat = useRef<THREE.Group>(null);
  const harness = useMemo(() => (info.friend ? saddle() : null), [info.friend]);

  useEffect(() => {
    const entry: PropEntry = {
      id,
      kind: 'dino',
      getBody: () => body.current,
      radius: 0.4,
      launch: 12,
      heavy: false,
      // A resident must not steal a lick meant for a toy or another
      // player. Wild hatchlings still enjoy being picked up and thrown.
      grabbable: !info.friend,
      enabled: !info.friend || petMode(info.owner) === 'follow',
      heldBy: null,
      onBonk: () => {
        s.current.tumble = 1.2;
        body.current?.setEnabledRotations(true, true, true, true);
        playCheep(body.current?.translation());
      },
      onGrab: () => { playCheep(body.current?.translation()); }
    };
    entryRef.current = entry;
    const remove = registerProp(entry);
    const pet = info.friend ? { friend: info.friend, entry, slot: info.owner, eating: 0 } : null;
    companion.current = pet;
    if (pet && entry.enabled) pets.add(pet);
    return () => {
      if (pet) pets.delete(pet);
      if (harness) {
        release(harness);
        harness.cue.map.dispose();
      }
      remove();
    };
  }, [id, harness, info]);

  useGameFrame((_, delta) => {
    const rb = body.current;
    const entry = entryRef.current;
    const c = s.current;
    if (!rb || !entry || c.gone) return;
    const dt = Math.min(delta, 0.05);
    const now = gameNow();
    const owner = players.get(info.owner);
    if (
      owner &&
      info.joined !== undefined &&
      useGame.getState().players.find((child) => child.slot === info.owner)?.joinedAt !== info.joined
    ) {
      c.gone = true;
      onGone(info.id);
      return;
    }
    const fed = info.friend?.fed ?? 0;
    if (yaw.current && harness && sign.current && seat.current) {
      const size = THREE.MathUtils.damp(yaw.current.scale.x, 1 + fed * 0.39, 6, dt);
      yaw.current.scale.setScalar(size);
      seat.current.visible = fed === meals;
      sign.current.visible = false;
      yaw.current.userData.fed = fed;
      const n=info.friend?.resident;
      if(n!==undefined){
        const resident=home(info.owner).residents[n];
        if(resident&&resident.fed!==fed)care(info.owner,n,{fed});
        hat.current?.children.forEach((m,j)=>m.visible=resident?.hat===j+1);
      }
      yaw.current.userData.owner = info.owner;
      const pet = companion.current, wasParked = harness.parked;
      const parked = parkCompanion(harness, rb, info.owner, yaw.current, sign.current, DINO_RADIUS, c.facing);
      if (parked) {
        if (!wasParked) {
          // Gardens, feeding and ride stunts only apply to a present pet.
          if (pet) pets.delete(pet);
          entry.enabled = false;
          if (c.tumble > 0) standUpright(rb);
          c.tumble = c.hopAt = c.cheepAt = c.lostFor = 0;
          newborn.current = false;
        }
        c.facing = parked.yaw;
        c.lastJump = owner?.jumpedAt ?? 0;
        c.lastNoise = owner?.noiseAt ?? 0;
        seat.current.visible = false;
        yaw.current.scale.setScalar(parked.bumper ? .77 : (1 + fed * .39) * parked.scale);
        yaw.current.scale.y *= 1 + .025 * Math.sin(gameClock.time * 3 + info.id);
        if (tail.current) tail.current.rotation.y = Math.sin(gameClock.time * (parked.play ? 13 : 5) + info.id) * .5;
        legs.current.forEach((leg, i) => {
          if (leg) leg.rotation.x = parked.walk || parked.play ? Math.sin(gameClock.time * 9 + i * Math.PI) * .65 : 0;
        });
        return;
      }
      if (wasParked) {
        if (pet) pets.add(pet);
        entry.enabled = true;
        rb.setTranslation(companionLanding(rb.translation(), DINO_RADIUS), true);
        rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
      }
      if (!newborn.current && c.tumble <= 0 && dt > 0) {
        const angle = ride(harness, entry, owner, fed, sign.current, dt, c.facing);
        if (angle !== undefined) c.facing = angle;
      }
    }
    if (entry.heldBy == null) liftIfUnder(rb, entry.radius);
    if (newborn.current) {
      newborn.current = false;
      rb.setLinvel({ x: 0, y: 6, z: 0 }, true);
      return;
    }
    const t = rb.translation();
    const v = rb.linvel();
    if (c.tumble > 0) {
      c.tumble -= dt;
      if (c.tumble <= 0) standUpright(rb);
    } else if (entry.heldBy == null && !harness?.rider) {
      let vx = 0;
      let vz = 0;
      let vy = v.y;
      if (owner) {
        c.orphanFor = 0;
        const f = owner.facing;
        const back = 1.4 + info.order * 1.1 + fed * 0.34;
        target.set(owner.position.x - Math.sin(f) * back, 0, owner.position.z - Math.cos(f) * back);
        // The saddle stays under a child who turns and jumps back to it.
        // The little siblings can keep copying jumps as usual.
        const wait =
          fed === meals &&
          distXZ(t.x, t.z, owner.position.x, owner.position.z) < 4.4 &&
          (!owner.grounded || now-owner.jumpedAt < 240 || (t.x - owner.position.x) * Math.sin(f) + (t.z - owner.position.z) * Math.cos(f) > 0.3);
        if (wait) target.set(t.x, 0, t.z);
        const d = distXZ(t.x, t.z, target.x, target.z);
        // Too far behind (owner flew off on a launch pad)? Catch up with a poof once they land.
        c.lostFor = d > 22 ? c.lostFor + dt : 0;
        if (c.lostFor > 1.2 && owner.grounded && !owner.isLaunched()) {
          c.lostFor = 0;
          c.hopAt = 0;
          c.lastJump = owner.jumpedAt;
          target.y = owner.position.y;
          const landing = companionLanding(target, DINO_RADIUS);
          rb.setTranslation(landing, true);
          rb.setLinvel({ x: 0, y: 0, z: 0 }, true);
          poof([target.x, landing.y, target.z], info.color, 10);
          playPoof(target);
          return; // Discard the old velocity and any jump from before the trip.
        }
        if (d > 0.6) {
          const speed = Math.min(10.5, 2 + d * 2.2);
          vx = ((target.x - t.x) / d) * speed;
          vz = ((target.z - t.z) / d) * speed;
          c.facing = lerpAngle(c.facing, Math.atan2(vx, vz), 1 - Math.exp(-10 * dt));
        } else {
          c.facing = lerpAngle(c.facing, f, 1 - Math.exp(-5 * dt));
        }
        // copy the owner's jumps (a little after them, like ducklings)
        if (owner.jumpedAt > c.lastJump) {
          c.lastJump = owner.jumpedAt;
          c.hopAt = fed === meals ? 0 : now + 120 + info.order * 140;
        }
        if (owner.noiseAt > c.lastNoise) {
          c.lastNoise = owner.noiseAt;
          c.cheepAt = now + 200 + info.order * 160;
        }
      } else {
        // owner left the game: wander a bit, then poof away
        c.orphanFor += dt;
        if (c.orphanFor > 15) {
          c.gone = true;
          poof([t.x, t.y, t.z], info.color, 12);
          onGone(info.id);
          return;
        }
      }
      if (c.hopAt > 0 && now > c.hopAt) {
        c.hopAt = 0;
        // A second jump in the air must not restart or queue another leap.
        if (Math.abs(v.y) < .6 && t.y <= companionLanding(t, DINO_RADIUS).y + .08) {
          vy = 8;
          playCheep(t);
        }
      }
      if (c.cheepAt > 0 && now > c.cheepAt) {
        c.cheepAt = 0;
        playCheep(t);
        emit('heart', [t.x, t.y + 0.8, t.z], { count: 2, color: ['#ff8fb5'], speed: 0.8, up: 1.5, size: 0.2 });
      }
      const k = 1 - Math.exp(-10 * dt);
      rb.setLinvel({ x: v.x + (vx - v.x) * k, y: vy, z: v.z + (vz - v.z) * k }, true);
    }
    if (t.y < -5) rb.setTranslation({ x: info.start[0], y: 2, z: info.start[2] }, true);

    const hs = Math.hypot(v.x, v.z);
    c.walk += hs * dt * 4;
    if (yaw.current && c.tumble <= 0) {
      yaw.current.rotation.y = c.facing;
      const roll = companion.current?.roll;
      yaw.current.rotation.z = roll && roll > gameClock.time ? (roll - gameClock.time) * Math.PI * 2 / .75 : 0;
    }
    if (tail.current) tail.current.rotation.y = Math.sin(gameClock.time * 8 + info.id) * 0.5;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.x = hs > 0.3 ? Math.sin(c.walk + i * Math.PI) * 0.8 : 0;
    });
  });

  const col = info.color;
  return (
    <RigidBody
      ref={body}
      position={info.start}
      colliders={false}
      enabledRotations={[false, false, false]}
      linearDamping={0.2}
      angularDamping={0.6}
    >
      <BallCollider args={[DINO_RADIUS]} collisionGroups={harness ? companionGroups : hatchlingGroups} density={0.6} friction={0.4} restitution={0.2} />
      <group ref={yaw} name="Babydino" position={[0, -DINO_RADIUS, 0]}>
        {harness&&<group ref={hat} position={[0,1.05,.21]}>
         <mesh visible={false}><coneGeometry args={[.21,.38,8]}/><meshLambertMaterial color="#ff6699"/></mesh>
         <mesh visible={false}><cylinderGeometry args={[.19,.25,.19,10]}/><meshLambertMaterial color="#39dcbc"/></mesh>
         <mesh visible={false}><torusGeometry args={[.2,.068,7,10]}/><meshLambertMaterial color="#ffdb31"/></mesh>
        </group>}
        {harness && (
          <>
            <mesh
              ref={seat}
              visible={false}
              position={[0, 0.58, -0.12]}
              scale={[0.31, 0.1, 0.23]}
              material={lambert(PLAYER_COLORS[info.owner])}
            >
              <sphereGeometry args={[1, 10, 8]} />
            </mesh>
            <sprite ref={sign} position={[0, 1.42, 0]} visible={false}>
              <spriteMaterial map={harness.cue.map} depthTest={false} toneMapped={false} />
            </sprite>
          </>
        )}
        <mesh castShadow position={[0, 0.38, 0]} scale={[0.9, 0.85, 1.1]} material={lambert(col)}>
          <sphereGeometry args={[0.3, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.3, 0.12]} scale={[0.7, 0.7, 0.8]} material={lambert('#fff3c4')}>
          <sphereGeometry args={[0.26, 10, 8]} />
        </mesh>
        <mesh castShadow position={[0, 0.78, 0.22]} material={lambert(col)}>
          <sphereGeometry args={[0.28, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.7, 0.44]} scale={[1, 0.7, 1]} material={lambert(col)}>
          <sphereGeometry args={[0.17, 10, 8]} />
        </mesh>
        <GooglyEye x={-0.12} y={0.88} z={0.42} r={0.085} />
        <GooglyEye x={0.12} y={0.88} z={0.42} r={0.085} />
        {[0.95, 0.72, 0.5].map((y, i) => (
          <mesh key={i} position={[0, y + 0.08, 0.1 - i * 0.2]} rotation={[-0.4, 0, 0]} material={lambert('#ffd23f')}>
            <coneGeometry args={[0.07, 0.16, 5]} />
          </mesh>
        ))}
        <group ref={tail} position={[0, 0.36, -0.28]}>
          <mesh position={[0, 0, -0.2]} rotation={[-Math.PI / 2 - 0.3, 0, 0]} material={lambert(col)}>
            <coneGeometry args={[0.12, 0.45, 8]} />
          </mesh>
        </group>
        {[-1, 1].map((sx, i) => (
          <group
            key={sx}
            position={[sx * 0.14, 0.18, 0.02]}
            ref={(g) => {
              legs.current[i] = g;
            }}
          >
            <mesh position={[0, -0.09, 0]} material={lambert(col)}>
              <cylinderGeometry args={[0.07, 0.06, 0.2, 6]} />
            </mesh>
          </group>
        ))}
      </group>
    </RigidBody>
  );
}

const MAX_PER_OWNER = 4; // One complete nest per child.

export function BabyDinos({ family }: { family?: Family }) {
  const [dinos, setDinos] = useState<DinoInfo[]>([]);
  const nextId = useRef(1);
  const kids = useGame(s => s.players);
  const modes = useCompanions(s => s.modes);
  // Show the saved resident even if only a sibling is visiting. Use the same
  // actor, without spawning an egg, changing the family or taking a saddle.
  const guests = useMemo(() => modes.map((mode, slot): DinoInfo | null => {
    if (!family || !kids.length || mode !== 'daycare' || activeDrawing(slot) ||
        kids.some(k => k.slot === slot && !k.bot && !k.asleep && !k.picking)) return null;
    const h = home(slot), saved = h.residents[h.active];
    if (!saved) return null;
    return {
      id: -1 - slot, owner: slot, color: saved.color, start: [0, 40, 0], order: 0,
      friend: { ...saved, joined: -1, resident: h.active }
    };
  }), [family, kids, modes]);

  // Slots persist across visits. Rebind a resident to the current player
  // only after they have finished choosing their colour and animal.
  const restoring=useRef(false);
  useGameFrame(()=>{
    if(!family)return;
    for(const child of useGame.getState().players){
      const slot=child.slot,p=players.get(slot);
      if(!p||child.bot||child.picking||child.asleep)continue;
      const h=home(slot),friend=family.get(slot);
      const lead=dinos.find(d=>d.owner===slot&&d.friend);
      // The resident waits at home, keeping its food, hat and family record.
      // Only one pet should offer a saddle to the same child.
      if (activeDrawing(slot)) {
        if (lead) setDinos(list => list.filter(d => d !== lead));
        continue;
      }
      if(lead&&lead.friend?.resident===h.active&&lead.joined===child.joinedAt)continue;
      if(lead){
        setDinos(list=>list.filter(d=>d.owner!==slot));
        family.delete(slot);
      }
      const saved=h.residents[h.active];
      if(!saved){family.delete(slot);continue;}
      if(!friend||friend.resident!==h.active||friend.joined!==child.joinedAt)
        family.set(slot,{...saved,resident:h.active,joined:child.joinedAt});
      restoring.current=true;
      try{spawners.babyDino(slot,p.position.clone().add(new THREE.Vector3(0,.35,1.6)));}
      finally{restoring.current=false;}
    }
  });

  useEffect(() => {
    spawners.babyDino = (owner, pos) => {
      // Birthplaces can be a reused local player vector. Snapshot world coordinates
      // now, before the district callback exits and React runs the state updater.
      const { x, y, z } = worldPoint(pos);
      const restored = restoring.current;
      const start: Vec3 = [x, restored ? companionLanding({ x, y, z }, DINO_RADIUS).y : y + 0.6, z];
      const id = nextId.current++;
      const joined = useGame.getState().players.find((child) => child.slot === owner)?.joinedAt;
      const color = DINO_COLORS[id % DINO_COLORS.length];
      if(family&&!restoring.current&&joined!==undefined)adopt(owner,color);
      let lead = family?.get(owner);
      if (family && joined !== undefined) {
        const h = home(owner), saved = h.residents[h.active];
        // A full nest with all residents put away has no selected dinosaur.
        // Another egg can still hatch, but cannot take over a different pet.
        if (!saved) {
          lead = undefined;
          family.delete(owner);
        } else if (lead?.joined !== joined || lead.resident !== h.active) {
          lead = { joined, ...saved, resident: h.active };
          family.set(owner, lead);
        }
      }
      setDinos((list) => {
        let next = list.filter((d) => d.owner !== owner || d.joined === joined);
        if(restored&&next.some(d=>d.owner===owner&&d.friend))return next;
        const mine = next.filter((d) => d.owner === owner);
        if (mine.length >= MAX_PER_OWNER) {
          const oldest = mine.find((d) => !d.friend) ?? mine[0];
          next = next.filter((d) => d !== oldest);
        }
        // Keep order zero available for the returning resident if the child
        // hatches a new egg while their drawing is out for a walk.
        let order = family && (!lead || activeDrawing(owner)) ? 1 : 0;
        while (next.some((d) => d.owner === owner && d.order === order)) order++;
        const friend = order === 0 ? lead : undefined;
        return [...next, { id, joined, owner, color: friend?.color ?? color, start, order, friend, restored }];
      });
    };
    return () => {
      spawners.babyDino = () => {};
    };
  }, [family]);

  const gone = (id: number) => setDinos((list) => list.filter((d) => d.id !== id));

  return (
    <>
      {/* Pause the little siblings alongside the lead. Their birth records
          stay in the nest and can rejoin the train on the next walk. */}
      {dinos.map((d) => guests[d.owner] || (family && !d.friend && modes[d.owner] !== 'follow') ? null : (
        <BabyDino key={d.id} info={d} onGone={gone} />
      ))}
      {guests.map(d => d && <BabyDino key={d.id} info={d} onGone={gone} />)}
    </>
  );
}
