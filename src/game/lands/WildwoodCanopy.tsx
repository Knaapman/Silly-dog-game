import { recordPlay } from '../playStats';
import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { playBirdNote, playBell, playTwinkle, playCheep } from '../audio';
import { emit, burstConfetti, ring } from '../fx';
import { canBoard, players } from '../runtime';
import { getInput, type SourceId } from '../input';
import { useGame } from '../store';
import {
  bridgeWidth,
  landingRails,
  bridgeZ,
  footing,
  makeFamily,
  nextStep,
  nestX,
  nestZ,
  netHeight,
  perches,
  perchRadius,
  spans,
  trunks,
  visit
} from './wildwood-canopy';
import { nest, shelter, owlet, tiara, walkway } from './wildwood-nest-art';

import { useForestSight } from './forest-sight';

export function WildwoodCanopy() {
  const family = useMemo(makeFamily, []);
  useEffect(() => () => {
    if (!family.returned && family.wake.some((time) => time >= 0)) recordPlay('Uilenfamilie', 'leave');
  }, [family]);
  const art = useMemo(
    () => ({
      bridge: walkway(),
      loft: nest(),
      roof: shelter(),
      parent: owlet('#a55645'),
      crown: tiara(),
      chicks: perches.map((p) => owlet(p.color))
    }),
    []
  );
  const sight = useForestSight();
  const chicks = useRef<T.Group>(null!);
  const crown = useRef<T.Mesh>(null!);
  const hints = useRef<T.Group>(null!);
  const parent = useRef<T.Mesh>(null!);
  useGameFrame((_, dt) => {
    if (!dt || !chicks.current) return;
    const t = gameClock.time;
    // Restrict the optional hint to children actually in the canopy. A
    // sibling walking below must not cause another crown to pop up.
    let running = false,
      waiting = false,
      home = false;
    let near = false;
    const signs = hints.current.children;
    for (const sign of signs) sign.visible = false;
    for (const p of players.values()) {
      if (p.asleep) continue;
      const { x, y, z } = p.position;
      if (x > 15) near = true;
      if (x < -12 || x > 55 || z < -50 || z > 1) continue;
      if (p.bot || !canBoard(p) || useGame.getState().players.some((child) => child.slot === p.slot && child.picking)) continue;
      if (family.returned && !family.crowned && t - family.flight > 4.8 && y > 5 && x >= 25) {
        const next = nextStep(family, p.slot);
        if (next === 'home') home = true;
        else if (next === 'either') waiting = true;
        else {
          signs[next].visible = true;
          running = true;
        }
      }
      if (!p.grounded) continue;
      const place = footing(x, y - p.size * 0.5, z);
      // The family returns once together. A perfect circuit can award
      // the crown then or later, without completing the family twice.
      const returned = family.returned;
      const previous = family.streaks.get(p.slot)?.count;
      const event = visit(family, p.slot, place, t);
      if (!returned && family.returned) recordPlay('Uilenfamilie', 'finish');
      if (!family.crowned && previous === 0 && family.streaks.get(p.slot)?.count === 1) recordPlay('Uilenfamilie', 'attempt');
      if (event === 'crown') recordPlay('Uilenfamilie', 'success');
      if (event === 'wake' && typeof place === 'number') {
        if (family.wake.filter((time) => time >= 0).length === 1) recordPlay('Uilenfamilie', 'start');
        playBirdNote(place + 1, p.position);
        ring(p.position, { color: '#fff29d', radius: 2.4 });
        emit('star', p.position, { color: ['#ffffff', perches[place].color], count: 13, up: 3 });
      } else if (event === 'family' || event === 'crown') {
        playBell(p.position);
        if (family.crowned) playTwinkle(p.position, 1.3);
        burstConfetti(p.position, family.crowned ? 58 : 32, 4);
      }
      // When all five are home, calling again starts another lap overhead.
      if (place === 'home' && family.returned && t - family.flight > 5 && getInput(p.source as SourceId).pressed.noise) {
        family.flight = t;
        playCheep(p.position);
      }
    }
    if (waiting && !running) signs[0].visible = signs[perches.length - 1].visible = true;
    signs[perches.length].visible = home;
    for (const sign of signs) if (sign.visible) sign.rotation.y = t * 1.9;
    crown.current.visible = family.crowned;
    if (!near) return;
    parent.current.rotation.y = 0.31 * Math.sin(t * 1.35);
    crown.current.position.y = 11.79 + 0.078 * Math.sin(t * 4);
    chicks.current.children.forEach((bird, i) => {
      const perch = perches[i],
        age = t - family.wake[i],
        awake = family.wake[i] >= 0;
      const u = awake ? T.MathUtils.smoothstep(age, 0, 1.9) : 0;
      const f = T.MathUtils.smoothstep(t - family.flight - i * 0.19, 0, 4);
      const lift = Math.sin(u * Math.PI),
        lap = Math.sin(Math.PI * f);
      const fly = Math.max(lap, lift);
      const beat = t * 2.7 + i;
      bird.position.set(
        T.MathUtils.lerp(perch.x, 27.84 + i * 1.08, u) + Math.sin(f * Math.PI * 2) * 4.4,
        T.MathUtils.lerp(perch.y + 0.075, 7.36, u) + 3 * lift + 2.7 * lap + 0.047 * Math.sin(beat),
        T.MathUtils.lerp(perch.z - 0.95, -20.23, u) + lap * 5
      );
      bird.rotation.y = awake ? -0.43 * lift + 0.23 * Math.sin(beat) : -0.34 * Math.sin(beat * 0.63);
      bird.rotation.z = awake ? 0.1 * Math.cos(beat * 2) : 0.14 * Math.sin(beat);
      bird.scale.setScalar(awake ? 0.8 : 0.96);
      bird.children[1].rotation.z = -0.42 + fly * (1.22 + 0.73 * Math.sin(beat * 8));
      bird.children[2].rotation.z = -bird.children[1].rotation.z;
      bird.children[3].visible = awake;
      bird.userData.awake = awake;
    });
  });
  return (
    <>
      <mesh geometry={art.bridge} name="wildwood-rope-bridge" receiveShadow>
        <meshLambertMaterial vertexColors onBeforeCompile={sight} />
      </mesh>
      <mesh geometry={art.loft} name="wildwood-nest" receiveShadow>
        <meshLambertMaterial vertexColors onBeforeCompile={sight} />
      </mesh>
      <mesh geometry={art.roof}>
        <meshLambertMaterial vertexColors onBeforeCompile={sight} />
      </mesh>
      <mesh ref={parent} position={[30, 8.52, -21.22]} scale={1.34} geometry={art.parent}>
        <meshLambertMaterial onBeforeCompile={sight} vertexColors />
      </mesh>
      <mesh name="wildwood-crown" ref={crown} visible={false} position={[30, 11.79, -21.22]} geometry={art.crown}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={hints}>
        {[...perches, { x: nestX, y: 6, z: nestZ }].map(({ x, y, z }, i) => (
          <mesh key={i} position={[x, y + 0.77, z]} geometry={art.crown} visible={false} scale={0.8}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={chicks} name="wildwood-owls">
        {perches.map(({ x, z, y, color }, i) => (
          <group position={[x, y + 0.08, z - 0.95]} key={i}>
            <mesh geometry={art.chicks[i]}>
              <meshLambertMaterial vertexColors />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.42, 0.63, 0]}>
                <mesh position={[s * 0.22, 0, 0]} scale={[0.43, 0.2, 0.29]}>
                  <sphereGeometry args={[1, 8, 6]} />
                  <meshLambertMaterial color={color} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 1.39, 0]} rotation-z={-0.26} visible={false}>
              <octahedronGeometry args={[0.18]} />
              <meshBasicMaterial color="#ffe846" />
            </mesh>
          </group>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        {spans.map(({ x, lo, hi, tilt, length }, i) => (
          <group key={i} position={[x + 1, (lo + hi) / 2, bridgeZ]} rotation-z={tilt}>
            <CuboidCollider position={[0, -0.12, 0]} args={[length / 2 + 0.035, 0.12, bridgeWidth / 2]} />
            {[-1, 1].map((s) => (
              <CuboidCollider key={s} position={[0, 0.53, s * (bridgeWidth / 2 - 0.14)]} args={[length / 2 + 0.035, 0.53, 0.065]} />
            ))}
          </group>
        ))}
        {landingRails.map(({ x, z, width, depth }, i) => (
          <CuboidCollider key={'rail' + i} position={[x, 6.53, z]} args={[width / 2, 0.53, depth / 2]} />
        ))}
        <CuboidCollider position={[nestX, 5.83, nestZ]} args={[4, 0.17, 4]} />
        <CuboidCollider position={[36.5, netHeight - 0.09, -23.5]} args={[10.5, 0.09, 9.5]} />
        {perches.map(({ x, y, z }, i) => (
          <CylinderCollider key={i} args={[(y - netHeight) / 2, perchRadius]} position={[x, (y + netHeight) / 2, z]} />
        ))}
        {trunks.map(([x, z], i) => (
          <CylinderCollider key={i} args={[2.5, 0.86]} position={[x, 2.5, z]} />
        ))}
      </RigidBody>
    </>
  );
}
