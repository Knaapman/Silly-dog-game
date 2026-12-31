import { globalVector, worldPoint } from '../worldspace';
import { NightCharm } from '../night/Decorations';
import { Outfit } from '../expansion/Outfit';
import { capturePose } from '../cinema/capture';
import { useJourney } from '../islands/journey';
import { BallCollider, RigidBody, useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import { closeup, PORTRAIT_LAYER } from './closeup';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { playBurp, playHatTada, playPoof, playPower } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { ANIMAL_GROUPS } from '../collision';
import { coatOf } from '../coats';
import { BELLY_MAX, PARTY_POINTS, PLAYER_SHAPES } from '../config';
import { emit, poof, ring } from '../fx';
import { getInput, NO_INPUT, rumble } from '../input';
import { lambert } from '../materials';
import { players, props, vehicleOf, type PlayerRuntime } from '../runtime';
import { MAGIC_FACTOR, settings } from '../settings';
import { isPaused, useGame, type PlayerInfo } from '../store';
import { choosing, tongue as tongueStep, headbutt, looks, poop, voice } from './actions';
import { AnimalModel, createRig, SPECIES_SPECS } from './AnimalModel';
import { animate } from './animate';
import { flop, impulses, keepAboveGround, landing, launch, powerAndSize, probeGround, respawnIfLost, syncRuntime, tickTimers, tugged, waterAndMud } from './body';
import { MODEL_SCALE, POWER_COLOR, POWER_TIME, RADIUS } from './constants';
import { MarkerShape } from './MarkerShape';
import { createTmp, type FrameCtx } from './frame';
import { movement } from './movement';
import { pickSpawn } from './physics';
import { piggyback } from './piggyback';
import { createState } from './state';
import { autoUnstick, calmForRescue, rescue, RESCUE_DOTS, RESCUE_SECONDS } from './rescue';
import { climb } from './tricks';
import { earnSticker } from '../stickers';

// One animal. The per-frame logic lives in the modules next to this file and runs in a
// fixed order (see the frame loop below); this component owns the physics body, the
// scene objects, and the hooks that let the rest of the game talk to the animal.

export function Player({ info }: { info: PlayerInfo }) {
  const { slot, source, species, coat, hat, color } = info;
  const asleep = !!info.asleep;
  const { world, rapier } = useRapier();
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const yawGroup = useRef<THREE.Group>(null);
  const squashGroup = useRef<THREE.Group>(null);
  const sizeGroup = useRef<THREE.Group>(null);
  const flipGroup = useRef<THREE.Group>(null);
  const shadowRing = useRef<THREE.Mesh>(null);
  const marker = useRef<THREE.Group>(null);
  const tongue = useRef<THREE.Mesh>(null);
  const tongueTip = useRef<THREE.Mesh>(null);
  const rig = useRef(useMemo(createRig, []));

  const portrait = useGame(s=>!!info.picking && !info.asleep && s.players.filter(p=>!p.bot && !p.asleep).length===1);
  useLayoutEffect(()=>{
    const model=yawGroup.current;
    if(!portrait || !model) return;
    model.traverse(o=>o.layers.enable(PORTRAIT_LAYER));
    shadowRing.current?.traverse(o=>o.layers.enable(PORTRAIT_LAYER));
    closeup.subject=model;
    return ()=>{if(closeup.subject===model)closeup.subject=null;};
  },[portrait,species,coat,hat]);

  const spawn = useMemo(() => pickSpawn(slot), [slot]);
  const st = useRef(createState(spawn));
  const speciesRef = useRef(species);
  speciesRef.current = species;
  const asleepRef = useRef(asleep);
  asleepRef.current = asleep;
  const sourceRef = useRef(source);
  sourceRef.current = source;
  const beam = useRef<THREE.Mesh>(null);
  const rescueRing = useRef<THREE.Group>(null);
  const bornAt = useRef(gameNow());

  const tmp = useMemo(createTmp, []);
  const ray = useMemo(() => new rapier.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }), [rapier]);

  // Register with the runtime so props, critters, camera and other players can find us.
  useEffect(() => {
    const s = st.current;
    const rt: PlayerRuntime = {
      slot,
      source,
      getBody: () => body.current,
      position: s.pos,
      velocity: s.vel,
      facing: 0,
      flopped: false,
      asleep: false,
      jumpedAt: 0,
      noiseAt: 0,
      poopAt: 0,
      bump: (dir) => {
        s.pendingBump = dir.clone();
      },
      hop: (vy) => {
        s.pendingHop = vy;
      },
      launchTo: (target, apex) => {
        s.pendingLaunch = { target: globalVector(target), apex };
      },
      hold: (position, hidden = false, facing, vehicle) => {
        if (position && vehicle) vehicleOf.set(rt, vehicle);
        else vehicleOf.delete(rt);
        if (position && s.holdAt) s.holdAt.copy(worldPoint(position));
        else s.holdAt = position ? globalVector(position) : null;
        s.hidden = position ? hidden : false;
        if (facing != null) s.facing = s.targetFacing = facing;
      },
      isLaunched: () => s.launched > 0 || s.pendingLaunch != null || s.holdAt != null,
      grounded: false,
      swimming: false,
      inMud: false,
      belly: 0,
      feed: () => {
        s.chew = 0.7;
        s.bellyVel += 3.5;
        if (s.belly < BELLY_MAX) {
          s.belly += 1;
          if (s.belly === BELLY_MAX) earnSticker('full');
          return;
        }
        // Already stuffed: a big burp instead.
        playBurp(s.pos);
        s.squash = -0.3;
        ring([s.pos.x, s.pos.y + 0.6, s.pos.z], { color: '#c8f7c5', radius: 2.2, duration: 0.5 });
        emit('puff', [s.pos.x, s.pos.y + 0.7, s.pos.z], { count: 6, color: ['#e8ffe0', '#ffffff'], speed: 1.5, up: 1.5, size: 0.3 });
      },
      power: null,
      size: 1,
      ridingOn: null,
      grabbedBy: null,
      tug: new THREE.Vector3(),
      // A ride may still hold this slot when a shortcut respawns its rider in the park.
      rescuedAt: useJourney.getState().island === null && useJourney.getState().visitId > 0 ? gameNow() : -1e9,
      bot: source === 'bot',
      powerUp: (kind) => {
        s.powerTime = POWER_TIME[kind] * MAGIC_FACTOR[settings().magic];
        if (s.power === kind) return;
        s.power = kind;
        if (kind === 'giant') earnSticker('giant');
        playPower(s.pos, true);
        ring([s.pos.x, s.pos.y - 0.4, s.pos.z], { color: POWER_COLOR[kind], radius: 3, duration: 0.6 });
        emit('star', [s.pos.x, s.pos.y + 0.5, s.pos.z], { count: 18, color: [POWER_COLOR[kind], '#ffffff', '#ffd23f'], speed: 4, up: 4 });
        useGame.getState().addParty(PARTY_POINTS.launch);
      }
    };
    players.set(slot, rt);
    // "I'm here!" - buzz the controller that just joined.
    rumble(sourceRef.current, 0.6, 0.6, 250);
    return () => {
      players.delete(slot);
      if (useGame.getState().phase === 'play') {
        poof([s.pos.x, s.pos.y, s.pos.z], color, 16);
        playPoof(s.pos);
      }
      const held = s.held != null ? props.get(s.held) : null;
      if (held) {
        held.heldBy = null;
        held.onRelease?.();
      }
      const friend = s.heldFriend != null ? players.get(s.heldFriend) : null;
      if (friend?.grabbedBy === slot) friend.grabbedBy = null;
    };
  }, [slot]);

  // Poof when (re)spawning or switching animal.
  useEffect(() => {
    const s = st.current;
    poof([s.pos.x, s.pos.y, s.pos.z], '#ffffff', 12);
    ring([s.pos.x, s.pos.y, s.pos.z], { color, radius: 1.6, duration: 0.4 });
    playPoof(s.pos);
    s.squash = -0.35;
  }, [species, color]);

  const lastHat = useRef(hat);
  useEffect(() => {
    if (lastHat.current === hat) return;
    lastHat.current = hat;
    const s = st.current;
    emit('confetti', [s.pos.x, s.pos.y + 1.3, s.pos.z], { count: 24, speed: 3, up: 5 });
    playHatTada(s.pos);
    s.squash = 0.25;
  }, [hat]);

  useGameFrame((_state, delta) => {
    const rb = body.current;
    if (!rb) return;
    const s = st.current;
    const game = useGame.getState();
    const napping = asleepRef.current;
    const reading = game.mapSlot === slot;
    const species = speciesRef.current;
    const t = rb.translation();
    const lv = rb.linvel();
    s.prevVel.copy(s.vel);
    s.pos.set(t.x, t.y, t.z);
    s.vel.set(lv.x, lv.y, lv.z);

    const f: FrameCtx = {
      s,
      rb,
      col: collider.current,
      slot,
      source: sourceRef.current,
      color,
      hat,
      species,
      spec: SPECIES_SPECS[species],
      input: delta > 0 && game.phase === 'play' && !isPaused(game) && !napping && !reading ? getInput(sourceRef.current) : NO_INPUT,
      napping,
      dt: Math.min(delta, 1 / 20),
      time: gameClock.time,
      rt: players.get(slot),
      t,
      lv,
      tmp,
      rad: RADIUS * s.size,
      hit: null,
      groundDist: 99,
      surface: undefined,
      onStatic: true,
      wasGrounded: s.grounded,
      heavyDrag: false,
      rocketed: false,
      riding: s.ridingOn != null,
      v: { x: lv.x, y: lv.y, z: lv.z }
    };

    // choosing an animal: the buttons pick, the animal waits
    if (choosing(f)) f.input = NO_INPUT;
    calmForRescue(f);
    // the body: size, what's underneath, timers, water, flopping
    powerAndSize(f);
    probeGround(f, world, ray, rapier.QueryFilterFlags.EXCLUDE_SENSORS);
    tickTimers(f);
    waterAndMud(f);
    flop(f);
    // the buttons: lick, noise, poop, animal / hat, headbutt
    tongueStep(f);
    voice(f);
    poop(f);
    looks(f);
    headbutt(f);
    // what happens to us, then where we go
    climb(f);
    if (reading) {
      // Friends cannot drag, bump or bounce a reader off a ledge. Let
      // ongoing trips, rides and falls finish under normal physics.
      if (f.rt) f.rt.grabbedBy = null;
      s.pendingBump = null;
      s.pendingHop = s.pendingNudge = s.jumpBuffer = s.dashTime = 0;
      s.pendingRocket = false;
    }
    impulses(f);
    tugged(f);
    piggyback(f);
    launch(f);
    movement(f);
    if (reading && (s.grounded || s.swimming) && !s.holdAt && !f.riding && s.launched <= 0) {
      f.v.x = s.platformVel.x;
      f.v.z = s.platformVel.z;
      rb.setLinvel(f.v, true);
    }
    landing(f);
    rescue(f, world, rapier);
    autoUnstick(f, world, rapier);
    keepAboveGround(f, rb);
    respawnIfLost(f, rb, world, rapier);
    syncRuntime(f);
    animate(f, {
      rig: rig.current,
      yawGroup: yawGroup.current,
      squashGroup: squashGroup.current,
      sizeGroup: sizeGroup.current,
      flipGroup: flipGroup.current,
      shadowRing: shadowRing.current,
      beam: beam.current,
      marker: marker.current,
      tongue: tongue.current,
      tongueTip: tongueTip.current,
      bornAt: bornAt.current
    });
    if (delta && game.phase === 'play') {
      capturePose(f.time, info, rb, rig.current, yawGroup.current, flipGroup.current, squashGroup.current, s.size);
    }
    // "I'm stuck" held: a ring of dots fills up round the animal
    const ringGroup = rescueRing.current;
    if (ringGroup) {
      const lit = s.rescueHold > 0 ? Math.floor((s.rescueHold / RESCUE_SECONDS) * RESCUE_DOTS) + 1 : 0;
      ringGroup.visible = lit > 0;
      if (lit > 0) {
        ringGroup.position.set(s.pos.x, s.pos.y - RADIUS * s.size + 0.15, s.pos.z);
        ringGroup.rotation.y += f.dt * 1.5;
        ringGroup.children.forEach((dot, i) => {
          dot.visible = i < lit;
        });
      }
    }
  });

  return (
    <>
      <RigidBody
        ref={body}
        position={[spawn.x, spawn.y, spawn.z]}
        colliders={false}
        enabledRotations={[false, false, false]}
        linearDamping={0}
        angularDamping={1.2}
        ccd
        canSleep={false}
      >
        <BallCollider ref={collider} args={[RADIUS]} friction={0} restitution={0} density={4} collisionGroups={ANIMAL_GROUPS} />
        <group name={"avatar-"+slot} ref={yawGroup} position={[0, -RADIUS, 0]}>
          <group ref={sizeGroup}>
          <group ref={squashGroup}>
            <group ref={flipGroup} position={[0, 0.6, 0]}>
              <group position={[0, -0.6, 0]} scale={MODEL_SCALE}>
                <AnimalModel key={species} species={species} coat={coatOf(species, coat)} hat={hat} color={color} rig={rig} />
                <NightCharm slot={slot} species={species} />
                {source !== 'bot' && <Outfit slot={slot} species={species} />}
              </group>
            </group>
          </group>
          </group>
        </group>
      </RigidBody>

      <mesh ref={shadowRing} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <ringGeometry args={[0.675, 0.73, 64]} />
        <mesh position-z={-.015} renderOrder={0}>
          <circleGeometry args={[.68,48]}/>
          <shaderMaterial transparent depthWrite={false}
            vertexShader={'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'}
            fragmentShader={'varying vec2 v; void main(){ gl_FragColor=vec4(.19,.07,.15,.37*(1.-smoothstep(.06,.50,length(v-.5)))); }'}/>
        </mesh>
        <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh ref={beam}>
        <cylinderGeometry args={[0.9, 1.2, 12, 20, 1, true]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <group ref={rescueRing} visible={false}>
        {Array.from({ length: RESCUE_DOTS }, (_, i) => (
          <mesh key={i} position={[Math.sin((i / RESCUE_DOTS) * Math.PI * 2) * 1.15, 0, Math.cos((i / RESCUE_DOTS) * Math.PI * 2) * 1.15]} material={lambert(color)}>
            <sphereGeometry args={[0.16, 10, 8]} />
          </mesh>
        ))}
      </group>
      <group ref={marker}>
        <MarkerShape shape={PLAYER_SHAPES[slot % PLAYER_SHAPES.length]} color={color} />
      </group>
      <mesh ref={tongue} visible={false} material={lambert('#ff6f9c')}>
        <cylinderGeometry args={[0.055, 0.075, 1, 8]} />
      </mesh>
      <mesh ref={tongueTip} visible={false} material={lambert('#ff6f9c')}>
        <sphereGeometry args={[0.1, 10, 8]} />
      </mesh>
    </>
  );
}
