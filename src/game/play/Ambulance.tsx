import { useEffect, useMemo, useRef } from 'react';
import { Group, Vector3, MathUtils } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard, vehicleOf, vehicleMotion, boarded, readyToHopOff, type PlayerRuntime } from '../runtime';
import { playHonk } from '../audio';
import { emit } from '../fx';
import { settings, SPEED_FACTOR, LEASH_RADIUS } from '../settings';
import { makeCue } from '../noiseCue';
import { LabelSprite } from '../nameplates';
import { hintLayer } from '../views';
import type { SourceId } from '../input';
import { playing, controls, take } from './Interactions';
import { medic } from './shopArt';
import { useCargo } from './WorldItems';

export function Ambulance() {
  const model = useRef<Group>(null),
    cues = useMemo(() => [0, 1, 2, 3].map(() => makeCue()), []),
    art = useMemo(medic, []);
  const car = useMemo(
    () => ({
      x: -16,
      z: 27,
      yaw: 0,
      riders: [] as PlayerRuntime[],
      speed: new Vector3(),
      until: 0,
      parked: 0,
      cool: new WeakMap<PlayerRuntime, number>()
    }),
    []
  );
  useCargo(car, 'ambulance', 3, 1.52);
  useEffect(
    () => () => {
      cues.forEach(cue => cue.map.dispose());
      art.dispose();
      vehicleMotion.delete(car);
      for (const p of car.riders) if (vehicleOf.get(p) === car) p.hold(null);
    },
    [art, car, cues]
  );
  useGameFrame((_, dt) => {
    if (!model.current || !dt) return;
    const t = gameClock.time,
      view = model.current;
    const [, light, signs] = view.children;
    for (const sign of signs.children) sign.visible = false;
    for (const p of [...car.riders]) {
      if (
        players.get(p.slot) === p &&
        playing(p) &&
        vehicleOf.get(p) === car &&
        Math.hypot(p.position.x - car.x, p.position.z - car.z) < 5 &&
        !(readyToHopOff(p) && take(p, 'jump'))
      )
        continue;
      if (vehicleOf.get(p) === car) {
        p.hold(null);
        p.hop(6);
      }
      car.riders.splice(car.riders.indexOf(p), 1);
      car.cool.set(p, t + 1.6);
      car.parked = t;
    }
    for (const p of players.values()) {
      if (
        car.riders.length >= 2 ||
        !playing(p) ||
        !canBoard(p) ||
        t < (car.cool.get(p) ?? 0) ||
        p.position.y > 3.1 ||
        Math.hypot(p.position.x - car.x, p.position.z - car.z) > 2.58
      )
        continue;
      cues[p.slot].paint(p.source as SourceId, p.slot);
      signs.children[p.slot].visible = true;
      if (!take(p, 'noise') && !(p.velocity.y < 0 && p.position.y > 1.2 && t - p.jumpedAt * 0.001 < 1.2)) continue;
      boarded(p);
      car.riders.push(p);
      car.until = t + 1.65;
      playHonk(p.position);
    }
    const driver = car.riders[0],
      prefs = settings();
    if (driver) {
      const pad = controls(driver),
        speed = 11 * SPEED_FACTOR[prefs.speed];
      car.speed.set(pad.x * speed, 0, pad.z * speed);
      if (!prefs.split)
        for (const q of players.values()) {
          if (!playing(q) || car.riders.includes(q)) continue;
          const dir = driver.position.clone().sub(q.position);
          dir.y = 0;
          const limit = LEASH_RADIUS[prefs.together],
            a = MathUtils.smoothstep(dir.length(), limit - 3, limit);
          dir.normalize();
          car.speed.addScaledVector(dir, -a * Math.max(0, dir.dot(car.speed)));
        }
      car.x = MathUtils.clamp(car.x + car.speed.x * dt, -29, 29);
      car.z = MathUtils.clamp(car.z + car.speed.z * dt, 24.5, 40);
      if (car.speed.length() > 0.3) {
        const d = Math.atan2(pad.x, pad.z) - car.yaw;
        car.yaw += MathUtils.clamp(Math.atan2(Math.sin(d), Math.cos(d)), -dt * 8, dt * 8);
      }
      vehicleMotion.set(car, car.speed);
      car.riders.forEach((p, j) => {
        if (take(p, 'noise')) {
          car.until = t + 2;
          playHonk(p.position);
          emit('heart', p.position, { count: 6 });
        }
        const side = car.riders.length === 1 ? 0 : j ? 0.61 : -0.61;
        p.hold(new Vector3(car.x + side * Math.cos(car.yaw), 1.46 + p.size * 0.55, car.z - side * Math.sin(car.yaw)), false, car.yaw, car);
      });
    } else if (
      car.parked &&
      t - car.parked > 26 &&
      ![...players.values()].some((p) => Math.hypot(p.position.x - car.x, p.position.z - car.z) < 7)
    ) {
      car.x = -16;
      car.z = 27;
      car.yaw = 0;
      car.parked = 0;
    }
    view.position.set(car.x, 0, car.z);
    view.rotation.y = car.yaw;
    light.visible = t < car.until;
    light.position.x = 0.42 * Math.sin(6 * t);
    view.userData.riders = car.riders.length;
  }, -1);
  return (
    <group name="Dierenambulance" ref={model} position={[-16, 0, 27]}>
      <mesh geometry={art}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[0, 1.79, 1.16]}>
        <sphereGeometry args={[0.21, 10, 7]} />
        <meshBasicMaterial color="#6ffaff" />
      </mesh>
      <group position-y={3.26}>
        {cues.map((cue, slot) => (
          <LabelSprite key={slot} visible={false} scale={1.2} layers-mask={1 << hintLayer(slot)}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
          </LabelSprite>
        ))}
      </group>
    </group>
  );
}
