import { useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance } from '../assist';
import { playPop, playSplat, playWhoosh, playXylo } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { players, type PlayerRuntime } from '../runtime';
import { discover } from './book';
import { picnicApple, picnicBasket, picnicCue } from './market-models';

// Market, playground and front garden. They can be visited in any order.
// Keep their state on the cart so swapping seats never costs a delivery.
const stops = [new T.Vector3(9, 0.89, -4.25), new T.Vector3(18, 0.89, 4.35), new T.Vector3(-10.25, 0.89, 1.15)];
const juice = ['#fa3447', '#ffcf59', '#fff4ba', '#99e943'];
export function picnicState() {
  return {
    goal: stops[0] as T.Vector3 | null,
    filled: new Set<T.Vector3>(),
    contributors: new Set<PlayerRuntime>(),
    flight: null as null | {
      from: T.Vector3;
      to: T.Vector3;
      thrower: PlayerRuntime;
      start: number;
      speed: number;
      hit: boolean;
      driver: PlayerRuntime;
    },
    sparkleUntil: 0,
    nextSparkle: 0,
    rolling: 0,
    reset: 0,
    missed: 0
  };
}
interface Cart {
  riders: PlayerRuntime[];
  picnic: ReturnType<typeof picnicState>;
  x: number;
  z: number;
  vx: number;
  vz: number;
  yaw: number;
}

export function Picnic({ cart }: { cart: Cart }) {
  const apple = useMemo(picnicApple, []);
  const basket = useMemo(picnicBasket, []);
  const cue = useMemo(picnicCue, []);
  const stands = useRef<T.Group>(null);
  const parcel = useRef<T.Mesh>(null);
  const button = useRef<T.Mesh>(null);
  const score = useRef<T.Group>(null);
  const guidance = useRef<T.Group>(null);
  useGameFrame((_, dt) => {
    if (!dt || !stands.current || !parcel.current || !button.current || !guidance.current) return;
    const now = gameNow();
    const s = cart.picnic;
    const [driver, passenger] = cart.riders;
    const helper = passenger ?? driver;
    if (s.reset && now >= s.reset) {
      s.filled.clear();
      s.contributors.clear();
      s.reset = 0;
      s.rolling = 0;
    }
    const show = !!driver || !!s.flight || !!s.reset;
    stands.current.visible = show;
    button.current.visible = false;
    parcel.current.visible = false;
    guidance.current.visible = false;
    if (score.current) {
      const dots = score.current;
      dots.visible = !!driver;
      dots.position.set(cart.x, 0.13, cart.z + 1.66);
      dots.children.forEach((obj, i) => {
        const delivered = i < s.filled.size;
        obj.children[0].visible = !delivered;
        obj.children[1].visible = delivered;
        // A glowing ring around the next apple previews a rolling delivery.
        obj.children[2].visible = i < s.rolling || (i === s.filled.size && Math.hypot(cart.vx, cart.vz) > 5);
        obj.scale.setScalar(i === s.filled.size ? 1 + 0.1 * Math.sin(now * 0.006) : 1);
      });
    }
    if (!show) return;
    let dist = Infinity;
    s.goal = null;
    for (let i = 0; i < stops.length; i++) {
      const target = stops[i];
      const filled = s.filled.has(target);
      const fruit = stands.current.children[i].children[1];
      fruit.visible = filled;
      if (filled) continue;
      const d = Math.hypot(target.x - cart.x, target.z - cart.z);
      if (d < dist) {
        dist = d;
        s.goal = target;
      }
    }
    // A broad automatic catch radius lets the passenger play with just the
    // yellow button. Keeping it held also works as the cart passes a basket.
    if (helper && s.goal && !s.flight) {
      const inReach = dist < 4.4 + assistance(helper.slot) * 1.8 + Math.min(s.missed, 3) * 0.65;
      if (inReach) {
        const prompt = button.current;
        prompt.visible = true;
        prompt.position.copy(s.goal);
        prompt.position.y = 2.24 + 0.13 * Math.sin(now * 0.006);
        prompt.rotation.x = -0.58;
      } else {
        const marker = guidance.current;
        marker.visible = true;
        const bearing = Math.atan2(s.goal.x - cart.x, s.goal.z - cart.z);
        marker.rotation.y = bearing;
        marker.position.set(cart.x, 0.21 + 0.06 * Math.sin(now * 0.008), cart.z);
      }
      const { pressed, held } = getInput(helper.source as SourceId);
      if (pressed.noise || pressed.bonk || pressed.lick || (inReach && held.noise)) {
        const from = helper.position.clone();
        from.y += 0.87;
        const to = inReach ? s.goal : new T.Vector3(cart.x + Math.sin(cart.yaw) * 3.9, 0.27, cart.z + Math.cos(cart.yaw) * 3.9);
        s.flight = { from, to, thrower: helper, start: now, hit: inReach, speed: Math.hypot(cart.vx, cart.vz), driver };
        playWhoosh(from);
        rumble(helper.source as SourceId, 0.18, 0.3, 80);
      }
    }
    if (s.flight) {
      const f = s.flight;
      const u = Math.min(1, (now - f.start) / 640);
      const obj = parcel.current;
      obj.visible = true;
      obj.position.copy(f.from).lerp(f.to, u);
      obj.position.y += 8.7 * u * (1 - u);
      obj.rotation.z = u * Math.PI * 2;
      if (u === 1) {
        s.flight = null;
        obj.visible = false;
        if (!f.hit) {
          // A miss still makes juice and makes the next catch easier.
          s.missed++;
          emit('drop', f.to, { count: 27, color: juice, up: 6, speed: 4 });
          playSplat(f.to);
        } else {
          s.missed = 0;
          s.filled.add(f.to);
          s.contributors.add(f.driver).add(f.thrower);
          if (f.speed > 5) s.rolling++;
          ring(f.to, { color: '#ffd044', radius: 2.1, duration: 0.45 });
          emit('heart', f.to, { count: 6, color: '#f43370', gravity: 0, up: 1.55, speed: 1.16 });
          playXylo(s.filled.size * 2, f.to);
          if (s.filled.size === stops.length) {
            // Drive-by deliveries add a temporary rainbow trail, never a gate.
            s.reset = now + 4700;
            if (s.rolling === stops.length) s.sparkleUntil = now + 12000;
            burstConfetti(f.to);
            playPop(f.to);
            for (const kid of s.contributors) if (players.get(kid.slot) === kid) discover('delivery', kid.slot);
          }
        }
      }
    }
    if (s.sparkleUntil > now && s.nextSparkle < now && driver) {
      emit('star', [cart.x, 0.47, cart.z], {
        color: ['#ff77a5', '#ffc825', '#62f4bf', '#75c3ff', '#ba83ff'],
        count: 4,
        up: 1.7,
        gravity: 2,
        speed: 1.05,
        size: 0.15,
        life: 0.95
      });
      s.nextSparkle = now + 80;
    }
  });
  return (
    <>
      <group ref={score} name="Picnic apples" visible={false} rotation-x={-0.86}>
        {stops.map((_, i) => (
          <group position-x={(i - 1) * 0.745} key={i}>
            <mesh geometry={apple} scale={0.72}>
              <meshBasicMaterial color="#fff7d9" transparent opacity={0.7} depthWrite={false} />
            </mesh>
            <mesh geometry={apple} scale={0.72}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh>
              <torusGeometry args={[0.365, 0.04, 5, 20]} />
              <meshBasicMaterial color={['#ff5195', '#ffdf49', '#4cffe8'][i]} />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={stands} visible={false}>
        {stops.map((p, i) => (
          <group position={[p.x, 0, p.z]} key={i}>
            <mesh geometry={basket} castShadow receiveShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={apple} position={[0, p.y, 0.16]} visible={false} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <mesh ref={button} geometry={cue} visible={false}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <mesh ref={parcel} geometry={apple} visible={false} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={guidance} visible={false}>
        {[0, 1].map((i) => (
          <group key={i} position-z={2.2 + i * 0.68}>
            {[-1, 1].map((k) => (
              <mesh key={k} position-x={k * 0.258} rotation={[0, k * 0.62, Math.PI / 2]}>
                <capsuleGeometry args={[0.117, 0.596, 4, 8]} />
                <meshBasicMaterial color={i ? '#ffcd21' : '#fffbd9'} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </>
  );
}
