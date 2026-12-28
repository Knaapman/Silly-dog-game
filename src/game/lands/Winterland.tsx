import { useEffect, useMemo, useRef } from 'react';
import { finishRide } from '../expansion/rides';
import * as T from 'three';
import { assistance } from '../assist';
import { playBell, playBoing, playCheep, playGiggle, playPoof, playSlideWhistle, playTwinkle, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover } from '../village/book';
import * as art from './winter-art';
import { WinterRange } from './WinterRange';
import { ShoreFriends } from './ShoreFriends';

function playing(p: PlayerRuntime) {
  return !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
}
const near = (p: PlayerRuntime, x: number, z: number) => Math.hypot(p.position.x - x, p.position.z - z);
const input = (p: PlayerRuntime) => getInput(p.source as SourceId).pressed;
const snow = ['#ffffff', '#c4faff', '#bde3ff'];

function newBalls() {
  return art.balls.map(([x, , z]) => ({ x, z, r: 0.65, turnX: 0, turnZ: 0, part: -1, start: 0, trail: 0 }));
}
function Snowman() {
  const hat = useRef<T.Mesh>(null);
  const body = useRef<T.Group>(null),
    loose = useRef<T.Group>(null);
  const bounced = useRef(new WeakMap<PlayerRuntime, number>());
  const layers = useMemo(() => [0, 1, 2].map(art.layer), []);
  const state = useRef({
    wearer: null as PlayerRuntime | null,
    frozenUntil: 0,
    touching: new Set<PlayerRuntime>(),
    pieces: newBalls(),
    count: 0,
    reset: 0,
    helpers: new Set<PlayerRuntime>(),
    cue: 0,
    lastCall: 0,
    wave: 0
  });
  useGameFrame((_, dt) => {
    if (!dt || !body.current || !loose.current) return;
    const s = state.current,
      t = gameClock.time;
    if (s.reset > 0 && t >= s.reset) {
      s.count = s.reset = 0;
      s.helpers.clear();
      s.pieces = newBalls();
      body.current.children.forEach((m) => (m.visible = false));
      emit('puff', [-8, 2, -4], { count: 24, color: snow, speed: 5 });
    }
    const toy = body.current;
    toy.rotation.x=s.reset>0&&s.wave-t>0?Math.PI*2*(s.wave-t)/1.5:0;
    toy.rotation.z = Math.sin(t * 5) * 0.043;
    toy.position.y = Math.max(0, s.wave - t) * Math.abs(Math.sin((s.wave - t) * 8)) * 0.5;
    // A snowman hat can be passed by running into a friend. Only a
    // fresh meeting counts, so it never bounces between stationary kids.
    if (hat.current) {
      const owner = s.wearer;
      if (owner && (t > s.frozenUntil || players.get(owner.slot) !== owner || !playing(owner))) s.wearer = null;
      if (s.wearer) {
        for (const q of players.values()) {
          if (!playing(q) || q.position.distanceTo(s.wearer.position) > 1.94) {
            s.touching.delete(q);
          } else if (q !== s.wearer && !s.touching.has(q) && !q.isLaunched()) {
            s.touching.add(s.wearer);
            s.touching.add(q);
            s.wearer = q;
            s.frozenUntil = t + 12;
            emit('puff', q.position, { color: snow, count: 15, up: 3 });
            playGiggle(q.position);
            break;
          }
        }
      }
      const child = s.wearer;
      hat.current.visible = !!child;
      if (child) {
        hat.current.position.copy(child.position);
        hat.current.position.y += 1.43 * child.size + 0.24;
        hat.current.rotation.set(0, child.facing, Math.sin(t * 7) * 0.14);
        hat.current.userData.slot = child.slot;
      }
    }
    // Push a ball from behind to grow it. Calling at the footprint also
    // brings one home, so the partner at the centre can help from one spot.
    for (const p of players.values()) {
      if (!playing(p) || p.isLaunched() || p.position.y > 3) continue;
      if (p.position.y < 1.82 && p.velocity.y < 2 && canBoard(p) && (bounced.current.get(p) ?? 0) < t) {
        const cookie = art.marshmallows.findIndex(([x, , z]) => near(p, x, z) < 1.52);
        if (cookie >= 0) {
          bounced.current.set(p, t + 0.58);
          p.hop(11 + cookie * 1.6);
          playXylo(1 + cookie * 2, p.position);
          playBoing(p.position, 1.15 + cookie * 0.24);
          emit('puff', p.position, { color: snow, count: 9, speed: 2.6 });
          continue;
        }
      }
      const call = near(p, -8, -4) < 2.9 && p.noiseAt > 0 && p.noiseAt > s.lastCall && gameNow() - p.noiseAt < 120;
      if (call) s.lastCall = p.noiseAt;
      if (s.count === 3) {
        if (s.reset > 0 && !s.wearer && (call || (near(p, -8, -4) < 1.9 && Math.hypot(p.velocity.x, p.velocity.z) > 3))) {
          s.wearer = p;
          s.wave=t+1.5;
          s.frozenUntil = t + 12;
          s.touching.clear();
          for (const q of players.values()) if (q.position.distanceTo(p.position) <= 1.94) s.touching.add(q);
          emit('puff', p.position, { color: snow, count: 18, up: 4 });
        }
        if (call && s.reset > 0) {
          s.wave = t + 1.5;
          playGiggle(p.position);
          emit('heart', [-8, 3, -4], { count: 7 });
        }
        continue;
      }
      const ball = s.pieces.find(
        (piece) =>
          piece.part < 0 && (call || (p.position.y < 1.8 && near(p, piece.x, piece.z) < piece.r + 0.86 + assistance(p.slot) * 0.38))
      );
      if (!ball) continue;
      if (!call) {
        const { x: vx, z: vz } = p.velocity;
        const speed = Math.hypot(vx, vz);
        const dx = ball.x - p.position.x,
          dz = ball.z - p.position.z;
        if (speed < 0.5 || dx * vx + dz * vz < 0.13 * speed) continue;
        // Steer gently towards the footprint when already pushing the right way.
        const nx = -8 - ball.x,
          nz = -4 - ball.z;
        const distance = Math.max(1, Math.hypot(nx, nz));
        const guide = nx * vx + nz * vz > 0 ? 0.25 + assistance(p.slot) * 0.35 : 0;
        const step = Math.min(9, speed) * dt;
        const mx = T.MathUtils.clamp(ball.x + step * T.MathUtils.lerp(vx / speed, nx / distance, guide), -20, -2) - ball.x;
        const mz = T.MathUtils.clamp(ball.z + step * T.MathUtils.lerp(vz / speed, nz / distance, guide), -8, -1.3) - ball.z;
        ball.x += mx;
        ball.z += mz;
        ball.turnX += mz / ball.r;
        ball.turnZ -= mx / ball.r;
        ball.r = Math.min(1.19, ball.r + 0.09 * Math.hypot(mx, mz));
        if (t > ball.trail) {
          ball.trail = t + 0.13;
          emit('puff', [ball.x, 0.17, ball.z], { color: snow, count: 3, speed: 1, life: 0.42 });
        }
        s.helpers.add(p);
        if (Math.hypot(ball.x + 8, ball.z + 4) > 1.23 + ball.r) continue;
      }
      ball.part = s.count++;
      ball.start = t;
      s.helpers.add(p);
      playXylo(s.count * 2, p.position);
      playPoof(p.position);
      emit('puff', [ball.x, ball.r, ball.z], { color: snow, count: 8 });
    }
    const hint = s.pieces.findIndex((piece) => piece.part < 0);
    if (hint !== -1 && t > s.cue) {
      s.cue = t + 1.7;
      const { x, z } = s.pieces[hint];
      for (const f of [0.28, 0.5, 0.72]) {
        emit('star', [T.MathUtils.lerp(x, -8, f), 0.19, T.MathUtils.lerp(z, -4, f)], {
          color: '#068be2',
          count: 1,
          speed: 0,
          gravity: 0,
          up: 0,
          life: 1.55,
          size: 0.16
        });
      }
      ring([x, 0.11, z], { color: '#0597d6', radius: 1.55, duration: 1.25 });
      emit('star', [x, 1.63, z], { color: '#ffc436', count: 3, speed: 0.28, gravity: 0.2, up: 0.42, life: 1.3, size: 0.18 });
    }
    loose.current.children.forEach((m, i) => {
      const { part, start, x, z, r, turnX, turnZ } = s.pieces[i];
      const u = part < 0 ? 0 : Math.min(1, (t - start) / 0.78);
      m.visible = u < 1;
      m.position.set(
        T.MathUtils.lerp(x, -8, u),
        T.MathUtils.lerp(r, 1 + part * 1.35, u) + Math.sin(Math.PI * u) * 1.58,
        T.MathUtils.lerp(z, -4, u)
      );
      m.rotation.set(turnX + u * Math.PI * 2, 0, turnZ);
      m.scale.setScalar(r / 0.68);
      if (part < 0 || u < 1) return;
      const tier = toy.children[part];
      if (!tier.visible) {
        tier.visible = true;
        emit('puff', [-8, 1 + part * 1.35, -4], { count: 11, color: snow, speed: 2.8 });
        if (part === 2) {
          s.reset = t + 24;
          s.wave = t + 1.4;
          for (const child of s.helpers) if (players.get(child.slot) === child) discover('winter', child.slot);
          burstConfetti([-8, 4, -4], 48);
          playTwinkle([-8, 4, -4]);
        }
      }
      tier.scale.setScalar(1 + Math.sin((t - start - 0.78) * 19) * 0.17 * Math.exp(-(t - start - 0.78) * 5));
    });
  });
  return (
    <>
      <mesh ref={hat} geometry={layers[2]} name="Sneeuwmuts" visible={false} scale={0.65}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group name="Sneeuwpop" ref={body} position={[-8, 0, -4]}>
        {layers.map((geo, i) => (
          <mesh key={i} position-y={[1.04, 2.52, 3.98][i]} geometry={geo} visible={false} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group name="Rolsneeuw" ref={loose}>
        {art.balls.map((at, i) => (
          <group position={at} key={i}>
            <mesh castShadow>
              <sphereGeometry args={[0.68, 16, 12]} />
              <meshLambertMaterial color="#ffffff" />
            </mesh>
            <mesh position={[0, 0.47, 0.34]}>
              <sphereGeometry args={[0.23, 9, 7]} />
              <meshLambertMaterial color="#c2eaff" />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[-8, 0.11, -4]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[1.33, 1.54, 48, 1, 0, Math.PI * 2]} />
        <meshBasicMaterial color="#6899dd" />
      </mesh>
      {[1.04, 2.52, 3.98].map((y, i) => (
        <mesh key={y} position={[-8, y, -4]}>
          <sphereGeometry args={[[1.32, 1.07, 0.886][i] * 0.94, 15, 12]} />
          <meshBasicMaterial transparent depthWrite={false} opacity={0.28} color="#72b5ff" />
        </mesh>
      ))}
    </>
  );
}

const seats = [
  [-0.655, 0.59],
  [0.655, 0.59],
  [-0.655, -0.71],
  [0.655, -0.71]
];
// A single bobsled, a gentle tow to the top, then a slalom. Every collected
// bell carries over to the next lap. Perfect runs make a golden snow shower.
function Sleigh() {
  const sled = useRef<T.Mesh>(null),
    chimes = useRef<T.Group>(null);
  const path = useRef<T.Group>(null);
  const model = useMemo(art.sled, []),
    bell = useMemo(art.bell, []);
  const state = useRef({
    riders: new Map<PlayerRuntime, number>(),
    totals: new WeakMap<PlayerRuntime, number>(),
    start: -1,
    rest: 0,
    hit: [false, false, false],
    x: 7,
    steer: 0,
    at: new T.Vector3(),
    out: new T.Vector3(),
    trail: 0,
    boost: 0
  });
  useEffect(() => {
    const s = state.current;
    return () => {
      for (const p of s.riders.keys()) p.hold(null);
      s.riders.clear();
    };
  }, []);
  useGameFrame((_, dt) => {
    if (!dt || !sled.current || !chimes.current) return;
    const s = state.current,
      t = gameClock.time,
      g = sled.current;
    if (s.start < 0 && s.rest <= t) g.visible = true;
    if ((s.start < 0 || t - s.start < 2) && s.rest <= t) {
      for (const p of players.values()) {
        if (s.riders.has(p) || !playing(p) || !canBoard(p) || near(p, 7, -1) > 2.04 || p.position.y > 2.42) continue;
        const i = seats.findIndex((_, j) => ![...s.riders.values()].includes(j));
        if (i < 0) break;
        s.riders.set(p, i);
        boarded(p);
        if (s.start < 0) {
          s.start = t;
          s.hit.fill(false);
          s.steer = 0;
        }
        playBell(p.position);
      }
    }
    const a = s.start < 0 ? 0 : t - s.start;
    const u = T.MathUtils.clamp((a - 4.1) / 5.65, 0, 1),
      tow = T.MathUtils.smoothstep(a, 2, 4.1);
    const z = -1 - 12 * tow + 26 * (u * 0.69 + u * u * 0.31);
    for (const [p, i] of s.riders) {
      const valid = playing(p) && rider(p.slot) === p;
      if (!valid || u >= 1 || (readyToHopOff(p) && input(p).jump)) {
        p.hold(null);
        s.riders.delete(p);
        if (valid) {
          if (u >= 1) finishRide(p,'sled');
          s.out.set(g.position.x + seats[i][0] * 3, 0, g.position.z + 2.6 + seats[i][1] * 2);
          p.launchTo(s.out, 3.4);
          playBoing(p.position, 1.1);
          if (u >= 1 && s.hit.every(Boolean)) burstConfetti(g.position, 26);
        }
        continue;
      }
      if (input(p).noise && t > s.boost) {
        s.boost = t + 1.65;
        playTwinkle(p.position);
        ring(g.position, { radius: 3.4, color: '#ffe744' });
      }
    }
    if (path.current) path.current.visible = false;
    if (s.start >= 0 && !s.riders.size) {
      s.start = -1;
      s.rest = t + 1.8;
      g.visible = false;
      s.x = 7;
      s.boost = 0;
      s.hit.fill(false);
      return;
    }
    const pilot = s.riders.keys().next().value as PlayerRuntime | undefined;
    // Pull towards the next bell only if an inexperienced pilot is not already steering.
    const ax = pilot ? getInput(pilot.source as SourceId).x : 0;
    const help = pilot ? assistance(pilot.slot) : 0;
    const next = art.bells.find((b, i) => !s.hit[i] && b[2] > z);
    const guide = next && Math.abs(ax) < 0.12 ? (next[0] - s.x) * help * 0.27 : 0;
    s.steer = T.MathUtils.lerp(s.steer, u > 0 ? T.MathUtils.clamp(ax + guide, -1, 1) : 0, 1 - Math.exp(-11 * dt));
    s.x = T.MathUtils.clamp(s.x + s.steer * 6 * dt, 3.45, 10.55);
    g.position.set(s.x, 0.035 + 0.13 * Math.abs(Math.sin(u * 19)), z);
    g.rotation.set(-0.03 * Math.sin(u * 22), s.steer * 0.24, -s.steer * 0.14);
    if (path.current && next && u > 0 && next[2] - z > 1.72) {
      // Preview the turn even when the next bell is below the camera.
      path.current.visible = true;
      path.current.children.forEach((m, i) => {
        const f = (i + 1) / 6;
        m.position.set(T.MathUtils.lerp(s.x, next[0], f), 0.22, T.MathUtils.lerp(z + 1.4, next[2], f));
        m.scale.setScalar(0.81 + 0.2 * Math.sin(i - t * 9));
      });
    }
    if (u > 0 && t > s.trail) {
      s.trail = t + 0.08;
      emit('puff', [s.x, 0.43, z - 1.42], { count: 4, color: snow, speed: 1.56, life: 0.45 });
    }
    if (a >= 4.1 && a - dt < 4.1) playSlideWhistle('down', g.position);
    chimes.current.children.forEach((m, i) => {
      const [bx, by, bz] = art.bells[i];
      m.position.y = by + 0.21 * Math.sin(t * 2 + i);
      m.rotation.z = Math.sin(t * 2 + i) * 0.15;
      m.visible = !s.hit[i] && (u > 0 || Math.abs(bz - z) > 1.65);
      if (!pilot || !m.visible || !u || Math.abs(z - bz) > 0.95 || Math.abs(s.x - bx) > 1.23 + 0.72 * help + (s.boost > t ? 1.56 : 0))
        return;
      s.hit[i] = true;
      playXylo(2 + i * 2, m.position);
      emit('star', m.position, { count: 14, color: '#ffce18' });
      for (const p of s.riders.keys()) {
        const n = (s.totals.get(p) ?? 0) + 1;
        s.totals.set(p, n);
        if (n % 3 === 0) discover('sled', p.slot);
      }
    });
    for (const [p, i] of s.riders) {
      s.at
        .set(seats[i][0], 0.68 + 0.46 * p.size, seats[i][1])
        .applyQuaternion(g.quaternion)
        .add(g.position);
      p.hold(s.at, false, g.rotation.y, s);
    }
  });
  return (
    <>
      <mesh ref={sled} position={[7, 0.035, -1]} geometry={model} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={path}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.153, 8, 7]} />
            <meshBasicMaterial color="#ff9d16" />
          </mesh>
        ))}
      </group>
      <group ref={chimes}>
        {art.bells.map((pos, i) => (
          <mesh position={pos} key={i} geometry={bell} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Choir() {
  const group = useRef<T.Group>(null);
  const bird = useMemo(art.chick, []);
  const next = useRef([0, 0, 0, 0, 0]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = gameClock.time;
    group.current?.children.forEach((m, i) => {
      const age = t - next.current[i];
      m.position.y = 0.12 + 0.21 * Math.sin(t * 1.5 + i * 1.3) + Math.max(0, -age) * Math.abs(Math.sin(8 * age));
      m.rotation.z = Math.sin(3 * t + i) * 0.11;
      if (age < 0) return;
      for (const p of players.values()) {
        if (!playing(p) || near(p, m.position.x, m.position.z) > 1.55 || p.position.y > 2) continue;
        next.current[i] = t + 1.24;
        playXylo(i + 1, p.position);
        playCheep(m.position);
        emit('heart', m.position, { count: 4, up: 2.8 });
        if (canBoard(p) && p.grounded) p.hop(8.7);
        break;
      }
    });
  });
  return (
    <group ref={group}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[-15.2 + i * 3, 0, 7.6 + 1.36 * Math.sin(i * 2)]} geometry={bird} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      ))}
    </group>
  );
}

export function Winterland() {
  const garden = useMemo(art.landscape, []);
  const flakes = useRef<T.Points>(null);
  const dots = useMemo(
    () => Float32Array.from({ length: 3 * 920 }, (_, i) => (i % 3 === 1 ? ((i * 73) % 211) / 13 : 50 * Math.sin(i * 3.23))),
    []
  );
  useGameFrame((_, dt) => {
    if (!dt || !flakes.current) return;
    const geo = flakes.current.geometry.attributes.position;
    for (let i = 0; i < geo.count; i++) geo.setY(i, (geo.getY(i) + 16 - dt * 1.35) % 16);
    geo.needsUpdate = true;
    flakes.current.position.x = Math.sin(gameClock.time * 0.52) * 0.69;
  });
  return (
    <>
      <mesh geometry={garden} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <points ref={flakes}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dots, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#ffffff" size={0.075} transparent opacity={0.89} depthWrite={false} />
      </points>
      <WinterRange />
      <ShoreFriends kind="penguin" />
      <Snowman />
      <Sleigh />
      <Choir />
    </>
  );
}
