import { recordPlay } from '../playStats';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playBoing, playCheep, playCrack, playRoar, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { lerpAngle } from '../player/physics';
import { canBoard, players, spawners } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import { inFrontOfAnimal } from '../world/seeThrough';
import { egg } from './dino-art';
import { caveEgg, newStomp, stepStomp, stompPath, type Walker } from './dino-stamp';
import { stegoBody, stegoFoot, stegoHead, tracks } from './dino-stamp-art';

const [ex, ez] = caveEgg;
const feet = [
  [-0.597, 0.758],
  [0.597, 0.758],
  [-0.597, -0.798],
  [0.597, -0.798]
];
const nestPoint = new T.Vector3(ex, 1, ez);

export function DinoStamp() {
  const model = useMemo(
    () => ({ body: stegoBody(), head: stegoHead(), foot: stegoFoot(), egg: egg('#cd5cff'), tracks: tracks() }),
    []
  );
  const state = useMemo(
    () => ({
      trail: newStomp(),
      walkers: [] as Walker[],
      paint: new T.MeshLambertMaterial({ vertexColors: true, transparent: true }),
      playing: false,
      responded: false,
      stride: 0
    }),
    []
  );
  useEffect(() => () => {
    if (state.playing) recordPlay('Stampie', 'leave');
    state.paint.dispose();
  }, [state]);
  const guide = useRef<T.Group>(null),
    head = useRef<T.Mesh>(null),
    legs = useRef<T.Group>(null),
    prints = useRef<T.Group>(null);
  const warning = useRef<T.Group>(null),
    pulse = useRef<T.Mesh>(null),
    tint = useRef<T.MeshBasicMaterial>(null);
  const shell = useRef<T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>>(null),
    halo = useRef<T.Mesh>(null);
  useGameFrame((_, dt) => {
    if (
      !dt ||
      !guide.current ||
      !head.current ||
      !legs.current ||
      !prints.current ||
      !shell.current ||
      !warning.current ||
      !pulse.current ||
      !tint.current ||
      !halo.current
    )
      return;
    const { trail: s, walkers, paint } = state,
      t = gameClock.time;
    walkers.length = 0;
    const children = useGame.getState().players;
    for (const p of players.values()) {
      const { x, y, z } = p.position;
      if (p.bot || p.asleep || x > 4 || y > 5 || !canBoard(p) || !children.some((child) => child.slot === p.slot && !child.picking))
        continue;
      // Stampie keeps stamping if a child stands still. A missed wave
      // counts only if someone actually tried to dodge or jump.
      if ((s.phase === 'warn' || s.phase === 'wave') && Math.hypot(x - s.x, z - s.z) < s.radius &&
          (!p.grounded || Math.hypot(p.velocity.x, p.velocity.z) > 1)) state.responded = true;
      walkers.push({ slot: p.slot, x, z, jumping: !p.grounded && y > 0.92 });
    }
    const oldX = s.x,
      oldZ = s.z;
    const cue = stepStomp(s, dt, walkers);
    if (s.phase === 'meet' && state.playing) {
      recordPlay('Stampie', 'leave');
      state.playing = false;
    }
    const g = guide.current;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = lerpAngle(g.rotation.y, s.heading, 1 - Math.exp(-9 * dt));
    const moving = s.phase === 'lead' && (oldX !== s.x || oldZ !== s.z);
    if (moving) state.stride += dt * 12;
    const bounce = moving ? 0.096 * Math.abs(Math.sin(state.stride)) : 0.037 * (1 + Math.sin(3 * t));
    const wind = s.phase === 'warn' ? s.elapsed / s.duration : 0;
    g.position.y = bounce + (s.phase === 'cheer' ? 0.56 * Math.sin((Math.PI * s.elapsed) / 0.7) : 0);
    g.rotation.x = -0.37 * wind;
    g.scale.y = s.phase === 'wave' ? 1 - 0.21 * Math.max(0, 1 - s.elapsed * 5) : 1;
    head.current.rotation.z = 0.115 * Math.sin(t * 3) + (moving ? 0 : 0.14 * Math.sin(t * 1.6));
    head.current.rotation.x = -0.13 + 0.14 * Math.sin(t * 4);
    legs.current.children.forEach((leg, i) => {
      const step = moving ? Math.sin(state.stride) * (i === 0 || i === 3 ? 1 : -1) : 0;
      leg.position.y = 0.17 * Math.max(0, step) - bounce + (i < 2 ? 0.36 * wind : 0);
      leg.position.z = feet[i][1] + step * 0.29;
    });
    paint.opacity = T.MathUtils.damp(paint.opacity, inFrontOfAnimal(s.x, s.z, 2.2) ? 0.35 : 1, 12, dt);
    // Point towards the guide when it is looking back, then lead into the cave.
    const trail = prints.current;
    const reveal = s.phase === 'nest';
    trail.visible = s.phase === 'meet' || s.phase === 'lead' || s.phase === 'wait' || reveal;
    const angle = reveal ? Math.atan2(ex - s.x, ez - s.z) : g.rotation.y;
    trail.rotation.y = reveal || moving ? angle : angle + Math.PI;
    const offset = reveal ? 2.8 + 1.6 * (1 + Math.sin(t * 3)) : (moving ? -3.48 : 3.56) + 0.21 * Math.sin(4 * t);
    trail.position.set(s.x + Math.sin(angle) * offset, 0.102, s.z + Math.cos(angle) * offset);
    trail.scale.setScalar(1 + 0.1 * Math.sin(t * 4));
    warning.current.visible = s.phase === 'warn' || s.phase === 'wave';
    warning.current.position.set(s.x, 0.111, s.z);
    warning.current.scale.setScalar(s.radius);
    tint.current.opacity = 0.085 + 0.15 * wind + 0.03 * Math.sin(t * 17);
    pulse.current.scale.setScalar(s.phase === 'wave' ? s.front / s.radius : 1 - wind);
    const nest = shell.current;
    nest.visible = halo.current.visible = reveal;
    nest.rotation.z = (0.075 + 0.28 * s.warmth) * Math.sin(t * (3 + 11 * s.warmth));
    nest.scale.setScalar(1 + 0.17 * s.warmth);
    nest.material.emissiveIntensity = s.warmth * 0.55 + (s.stars === 3 ? 0.35 : 0);
    halo.current.scale.setScalar(2.15 - 1.42 * s.warmth);
    switch (cue) {
      case 'call':
        playCheep(g.position);
        emit('heart', [s.x, 2.5, s.z], { count: 4 });
        break;
      case 'ready':
        // Following Stampie to the first warning is the start, not
        // passing close enough to trigger his greeting.
        if (!state.playing) recordPlay('Stampie', 'start');
        state.playing = true;
        state.responded = false;
        playRoar(g.position);
        break;
      case 'stamp':
        playBoing(g.position, 0.62);
        emit('puff', [s.x, 0.23, s.z], { count: 12, color: '#fff5da', up: 2.6, speed: 5 });
        break;
      case 'again':
        if (state.responded) recordPlay('Stampie', 'attempt');
        playCheep(g.position);
        break;
      case 'star':
      case 'clear':
        recordPlay('Stampie', 'attempt');
        recordPlay('Stampie', 'success');
        playXylo(s.stop + 2, g.position);
        ring([s.x, 0.131, s.z], { color: '#70ffe3', radius: s.radius, duration: 0.64 });
        emit(cue === 'star' ? 'star' : 'heart', [s.x, 2.16, s.z], { count: 7, up: 3 });
        break;
      case 'reveal':
        playTwinkle(nestPoint);
        emit('star', [ex, 1.3, -27], { count: 16, up: 3 });
        break;
      case 'warm':
        playCrack(nestPoint);
        emit('heart', nestPoint, { count: 3, up: 2 });
        break;
      case 'hatch':
        recordPlay('Stampie', 'finish');
        state.playing = false;
        playCheep(nestPoint);
        burstConfetti(nestPoint, 30);
        if (s.stars === 3) {
          playTwinkle(nestPoint);
          emit('star', nestPoint, { count: 22, up: 4, color: '#ffdb26' });
        }
        for (const slot of s.helpers) {
          spawners.babyDino(slot, nestPoint);
          discover('dino', slot);
        }
        break;
    }
  });
  return (
    <>
      <group ref={guide} name="Stampie" position={[stompPath[0][0], 0, stompPath[0][1]]} rotation-y={1.55}>
        <mesh geometry={model.body} material={state.paint} castShadow />
        <mesh ref={head} geometry={model.head} material={state.paint} position={[0, 1.35, 1.32]} castShadow />
        <group ref={legs}>
          {feet.map(([x, z], i) => (
            <mesh key={i} position={[x, 0, z]} geometry={model.foot} material={state.paint} castShadow />
          ))}
        </group>
      </group>
      <group ref={prints}>
        <mesh geometry={model.tracks}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
      <group ref={warning} visible={false} name="Stampring">
        <mesh rotation-x={-Math.PI / 2}>
          <circleGeometry args={[1, 64]} />
          <meshBasicMaterial color="#ff4835" ref={tint} transparent depthWrite={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.014}>
          <ringGeometry args={[0.971, 1, 64]} />
          <meshBasicMaterial color="#ff493c" />
        </mesh>
        <mesh ref={pulse} rotation-x={-Math.PI / 2} position-y={0.026} name="Stampgolf">
          <ringGeometry args={[0.939, 1, 64]} />
          <meshBasicMaterial color="#fff4b7" />
        </mesh>
      </group>
      <mesh ref={shell} visible={false} geometry={model.egg} name="Grotei" position={[ex, 0.18, ez]}>
        <meshLambertMaterial vertexColors emissive="#ffc44b" />
      </mesh>
      <mesh ref={halo} visible={false} position={[ex, 0.104, ez]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.9, 1, 42]} />
        <meshBasicMaterial color="#ffe258" />
      </mesh>
    </>
  );
}
