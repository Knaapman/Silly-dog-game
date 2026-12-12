import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playBoing, playTwinkle, playWhaleSong, playWhoosh, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { getInput, type SourceId } from '../input';
import { VILLAGE, useJourney } from '../islands/journey';
import { canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { getStarGeometry, getStarMaterial } from '../world/Stars';
import { useSeeThrough } from '../world/seeThrough';
import { discover, useBook } from './book';
import * as art from './dream-sculpt';

const tau = Math.PI * 2;
const glitter = ['#fff8c4', '#ffffff', '#fda4ff', '#7feaff'];

function playing(p: PlayerRuntime) {
  return !p.bot && !p.asleep && useGame.getState().players.some((child) => child.slot === p.slot && !child.picking);
}
const input = (p: PlayerRuntime) => getInput(p.source as SourceId).pressed;

// Draw just inside the park sky. Ignore camera translation so this works for all split views.
function Dusk() {
  const sky = useMemo(
    () =>
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { time: { value: 0 } },
        vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }
    `,
        fragmentShader: `
      uniform float time;
      varying vec3 vDir;
      void main(){
        vec3 dir=normalize(vDir);
        vec2 uv=dir.xy * vec2(56.,45.);
        float y = dir.y + .03*sin(dir.x*7.+time*.14);
        vec3 sky=mix(vec3(1.,.51,.59),vec3(.18,.12,.58),smoothstep(-.4,.08,y));
        sky=mix(sky,vec3(.027,.011,.16),smoothstep(-.08,.38,y));
        vec2 a=floor(uv);
        float h=fract(sin(dot(a,vec2(12.835,91.721)))*3265.378);
        vec2 d=abs(fract(uv)-.2-.6*vec2(h,fract(h*8.342)));
        float spark=length(d)+min(d.x,d.y)*3.;
        float glint=(1.-smoothstep(.0,.08+.14*h,spark))*step(.68,h)*(.66+.34*sin(h*75.+time*2.));
        gl_FragColor=vec4(sky+vec3(1.,.95,.7)*glint,1.);
        #include <colorspace_fragment>
      }
    `
      }),
    []
  );
  const planet = useRef<T.Group>(null);
  const saturn = useMemo(art.saturn, []);
  useGameFrame(() => {
    sky.uniforms.time.value = gameClock.time;
    const g = planet.current;
    if (g) {
      g.position.y = 5.1 + Math.sin(gameClock.time * 0.3) * 0.51;
      g.rotation.y = gameClock.time * 0.26;
    }
  });
  return (
    <>
      <mesh material={sky} frustumCulled={false} renderOrder={-0.5}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      <group position={[-10, 5.1, -19]} rotation={[0.4, -0.17, 0.37]} ref={planet}>
        <mesh geometry={saturn}>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
      <mesh geometry={saturn} scale={0.7} position={[13.5, 4.3, -13]} rotation={[-0.16, 1.3, -0.4]}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

function Clouds() {
  const blanket = useMemo(art.blanket, []);
  const edges = useMemo(art.horizon, []);
  return (
    <>
      <mesh geometry={blanket} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={edges} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[22, 1, 22]} position={[0, -1, 0]} />
        {/* Seamless soft boundary under the pink cloud bank, even during giant leaps. */}
        {Array.from({ length: 24 }, (_, i) => {
          const a = (tau * i) / 24;
          return (
            <CuboidCollider
              key={i}
              position={[art.radius * Math.sin(a), 20, art.radius * Math.cos(a)]}
              rotation={[0, a, 0]}
              args={[2.45, 22, 0.55]}
            />
          );
        })}
      </RigidBody>
    </>
  );
}

function Portal() {
  const gate = useRef<T.Group>(null);
  const door = useMemo(art.door, []);
  const hint = useMemo(art.speakHere, []);
  const mark = useRef<T.Mesh>(null);

  useGameFrame((_, dt) => {
    if (!dt) return;
    // The arch blooms out of the landing pad as a child approaches from
    // either side. At spawn the view down to the player is completely clear.
    let nearest = 10;
    for (const p of players.values()) {
      if (playing(p) && !p.isLaunched()) nearest = Math.min(nearest, Math.hypot(p.position.x, p.position.z - 10));
    }
    if (gate.current) {
      gate.current.scale.y = T.MathUtils.damp(gate.current.scale.y, 1 - T.MathUtils.smoothstep(nearest, 3, 5.7), 12, dt);
      gate.current.visible = gate.current.scale.y > 0.02;
    }
    if (mark.current) mark.current.position.y = 2.38 + 0.15 * Math.sin(gameClock.time * 2.9);
    for (const p of players.values()) {
      if (!playing(p) || p.isLaunched() || p.position.y > 3) continue;
      if (Math.hypot(p.position.x, p.position.z - 10) < 2.9 && input(p).noise) {
        playTwinkle(p.position);
        useJourney.getState().visit(VILLAGE);
        return;
      }
    }
  });
  return (
    <group position={[0, 0, 10]}>
      <group ref={gate} position={[0, 0, -1.7]} scale={[1, 0.01, 1]} visible={false}>
        <mesh geometry={door}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={hint} ref={mark}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[1.42, 1.61, 42]} />
        <meshBasicMaterial color="#fff4b8" />
      </mesh>
    </group>
  );
}

// Set the scale only while a body's gravity is enabled. The ordinary player
// controller still owns idle grip and piggyback mode. Launch arcs use normal g.
function MoonGravity() {
  const pad = useMemo(art.starPad, []);
  const spinner = useRef<T.Mesh>(null);
  const sparkle = useRef(0);
  const jumped = useRef(new WeakSet<PlayerRuntime>());
  const bounced = useRef(new WeakMap<PlayerRuntime, number>());
  useGameFrame((_, dt) => {
    if (!dt) return;
    const now = gameNow();
    if (spinner.current) spinner.current.rotation.z = gameClock.time;
    sparkle.current -= dt;
    const trail = sparkle.current <= 0;
    if (trail) sparkle.current = 0.075;
    for (const p of players.values()) {
      const rb = p.getBody();
      if (!rb) continue;
      const scale = rb.gravityScale();
      const want = p.isLaunched() || p.position.y > 13 ? 1 : 0.47;
      if (scale > 0 && scale !== Math.fround(want)) rb.setGravityScale(want, true);
      if (!playing(p) || !canBoard(p)) continue;
      const { x, y, z } = p.position;
      if (Math.hypot(x - 10, z) < 1.86 && y < 1.46 && (bounced.current.get(p) ?? 0) < now) {
        bounced.current.set(p, now + 1200);
        p.hop(14.5);
        playBoing(p.position, 1.3);
        ring([10, 0.18, 0], { radius: 4, color: '#fff295', duration: 0.66 });
        emit('star', [10, 0.28, 0], { count: 24, color: art.rainbow, speed: 5, up: 8, gravity: 8 });
        jumped.current.add(p);
      }
      if (p.jumpedAt > 0 && now - p.jumpedAt < 100) jumped.current.add(p);
      const bounceStarted = (bounced.current.get(p) ?? 0) - 1200;
      if (p.grounded && p.velocity.y < 1 && now - Math.max(p.jumpedAt, bounceStarted) > 180) jumped.current.delete(p);
      if (jumped.current.has(p) && y > 2.8) {
        if (!useBook.getState().found.includes('float')) discover('float', p.slot);
        if (trail) emit('star', [x, y - 0.35, z], { count: 1, color: glitter, speed: 0.28, up: -1, gravity: 3, size: 0.16 });
      }
    }
  });
  return (
    <group position={[10, 0, 0]}>
      <mesh geometry={pad}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh
        geometry={getStarGeometry()}
        material={getStarMaterial()}
        rotation={[-Math.PI / 2, 0, 0]}
        ref={spinner}
        scale={[1.9, 1.9, 0.46]}
        position={[0, 0.18, 0]}
      />
    </group>
  );
}

const seats = [
  [-0.6, 0.54, 1.98],
  [0.6, 0.54, 1.98],
  [-1.87, -0.31, 1.52],
  [1.87, -0.31, 1.52]
];
const boarding = 2.2,
  lap = 13;

// All four can ride. Approach from any direction to hop on, then jump to
// float off at any time. A rider is identified by its runtime, not by player
// number alone — if a controller leaves, its replacement doesn't inherit a seat.
function Whale() {
  const body = useMemo(art.whaleBody, []);
  const flukes = useMemo(art.flukes, []);
  const flipper = useMemo(art.flipper, []);
  const whale = useRef<T.Group>(null);
  const tail = useRef<T.Mesh>(null);
  const fins = useRef<T.Group>(null);
  const state = useRef({
    riders: new Map<PlayerRuntime, number>(),
    flight: -1,
    rest: 0,
    trail: 0,
    seat: new T.Vector3(),
    out: new T.Vector3()
  });
  useGameFrame((_, dt) => {
    if (!dt || !whale.current) return;
    const g = whale.current;
    const st = state.current;
    const t = gameClock.time;
    const open = st.flight < boarding && st.rest <= t;
    if (open) {
      for (const p of players.values()) {
        if (!playing(p) || !canBoard(p) || st.riders.has(p)) continue;
        if (Math.hypot(p.position.x, p.position.z + 6) > 2.7 || p.position.y > 4.5) continue;
        const seat = seats.findIndex((_, i) => ![...st.riders.values()].includes(i));
        if (seat === -1) break;
        st.riders.set(p, seat);
        if (st.flight < 0) {
          st.flight = 0;
          playWhaleSong(p.position);
        }
        emit('puff', p.position, { color: '#fffaff', count: 10, up: 3 });
        discover('whale', p.slot);
      }
    }
    if (st.flight >= 0) st.flight += dt;
    const u = T.MathUtils.clamp((st.flight - boarding) / lap, 0, 1);
    const a = tau * u,
      h = Math.sin(Math.PI * u);
    g.position.set(Math.sin(a) * 11, 1.71 + Math.sin(t * 2) * 0.13 + 7 * h, 2 - 8 * Math.cos(a));
    g.rotation.y = -0.12 + 0.23 * Math.sin(t * 0.72) - 0.32 * Math.cos(a) * h;
    if (tail.current) tail.current.rotation.z = Math.sin(t * 2.4) * 0.24;
    fins.current?.children.forEach((fin, k) => (fin.rotation.z = (k ? 1 : -1) * Math.sin(t * 3) * 0.22));
    st.trail -= dt;
    if (st.trail <= 0) {
      st.trail = u > 0 ? 0.08 : 0.34;
      const { x, y, z } = g.position;
      emit('star', [x + 3.46, y + 1, z - 0.44], {
        count: u > 0 ? 4 : 1,
        speed: 1,
        up: 0.9,
        gravity: 0.2,
        color: glitter,
        life: 1.55,
        size: 0.15
      });
    }
    if (st.flight < 0) return;
    for (const [p, index] of st.riders) {
      if (rider(p.slot) !== p || !playing(p)) {
        p.hold(null);
        st.riders.delete(p);
        continue;
      }
      const [x, z, y] = seats[index];
      if ((st.flight > 0.12 && input(p).jump) || u >= 1) {
        p.hold(null);
        st.riders.delete(p);
        st.out.set(g.position.x + x * 3, 0, g.position.z + 3.5 + z * 2).clampLength(0, 15);
        p.launchTo(st.out, g.position.y + 3.6);
        continue;
      }
      st.seat.set(x, y, z).applyQuaternion(g.quaternion).add(g.position);
      p.hold(st.seat, false, g.rotation.y);
    }
    if (u >= 1 || (st.riders.size === 0 && st.flight < boarding)) {
      st.flight = -1;
      st.rest = t + 1.6;
    }
  });
  return (
    <group ref={whale} position={[0, 1.71, -6]}>
      <mesh geometry={body} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh geometry={flukes} ref={tail} position={[3.64, 1.09, -0.62]} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={fins}>
        {[-1, 1].map((k) => (
          <mesh key={k} geometry={flipper} position={[k * 1.94, -0.19, 1.05]} scale={[k, 1, 1]} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </group>
  );
}

const tune = [0, 2, 4, 7, 5, 4, 2, 0];
function Moon() {
  const group = useRef<T.Group>(null);
  const face = useRef<T.Group>(null);
  const stars = useRef<T.Group>(null);
  const awake = useBook((s) => s.found.includes('dream'));
  const model = useMemo(art.moonFace, []);
  const hint = useMemo(art.speakHere, []);
  const eyes = useMemo(() => art.moonEyes(awake), [awake]);
  const dance = useRef({ elapsed: 100, beats: 0 });
  useSeeThrough(group, -10, 0, 2.1);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const score = dance.current;
    const t = gameClock.time;
    if (score.elapsed >= 7) {
      for (const p of players.values()) {
        if (!playing(p) || p.isLaunched() || p.position.y > 4 || Math.hypot(p.position.x + 10, p.position.z) > 4.4) continue;
        const action = input(p);
        if (!action.noise && !action.bonk) continue;
        discover('dream', p.slot);
        playWhoosh(p.position);
        score.elapsed = 0;
        score.beats = 0;
        emit('heart', [-10, 2, 0], { color: '#ff6a99', count: 18, speed: 4, up: 5, life: 2.2 });
        break;
      }
    }
    score.elapsed += dt;
    const joy = Math.sin(Math.PI * Math.min(1, score.elapsed / 7));
    if (face.current) {
      face.current.position.y = 2.14 + 0.15 * Math.sin(t * 2) + joy * (2.5 + 0.43 * Math.cos(t * 7));
      face.current.rotation.z = (awake ? 0.14 : 0.05) * Math.cos(t * 1.53) + joy * 0.3 * Math.sin(t * 5);
    }
    if (stars.current) {
      stars.current.rotation.y = t * (awake ? 0.42 : 0.22) + score.elapsed * joy;
      stars.current.position.y = 2.1 + joy * 1.3;
      stars.current.children.forEach((star, i) => {
        const a = (tau * i) / 8,
          r = 2.43 + joy * 1.3;
        star.position.set(Math.sin(a) * r, Math.cos(a * 2 + t) * (0.5 + joy), Math.cos(a) * r);
        star.quaternion.copy(stars.current!.quaternion).invert();
        star.scale.setScalar((awake ? 0.41 : 0.21) + joy * 0.48);
      });
    }
    if (score.elapsed < 7 && score.elapsed >= score.beats * 0.42) {
      const i = score.beats++;
      playXylo(tune[i % 8], [-10, 2, 0]);
      const a = i * 2.4;
      emit('star', [-10 + Math.cos(a) * 3, 2 + Math.sin(i), Math.sin(a) * 3], {
        count: 19,
        color: art.rainbow,
        speed: 3.5,
        up: 7,
        gravity: 3,
        life: 2
      });
      ring([-10, 0.04, 0], { radius: 6, color: art.rainbow[i % 6], duration: 1.2 });
      if (i % 4 === 0) {
        for (const p of players.values()) {
          if (playing(p) && canBoard(p) && Math.hypot(p.position.x + 10, p.position.z) < 6 && p.grounded) p.hop(6.7);
        }
      }
    }
  });
  return (
    <group ref={group} position={[-10, 0, 0]}>
      <group ref={face}>
        <mesh geometry={model} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={eyes}>
          <meshLambertMaterial vertexColors />
        </mesh>
        {!awake && (
          <mesh geometry={hint} position={[1.94, 1.25, 0]}>
            <meshBasicMaterial vertexColors />
          </mesh>
        )}
      </group>
      <group ref={stars}>
        {Array.from({ length: 8 }, (_, i) => (
          <mesh key={i} geometry={getStarGeometry()} material={getStarMaterial()} />
        ))}
      </group>
    </group>
  );
}

export function Dreamland() {
  return (
    <>
      <Dusk />
      <Clouds />
      <Portal />
      <MoonGravity />
      <Whale />
      <Moon />
    </>
  );
}
