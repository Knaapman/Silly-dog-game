import { useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { getAudioState, playAnimalNoise, playPop, playTwinkle, playXylo } from '../audio';
import { gameNow, seededRandom, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { debugInfo, players, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { useGame } from '../store';
import { discover } from './book';
import { campfire, halo, hearth } from './festival-art';
import { mallard } from './playtime-models';
import { Visit } from './festival-saucer';
import { lamps } from './streets-ground';

const { smoothstep } = T.MathUtils;
const tau = Math.PI * 2;
const palette = ['#ff6298', '#64f9ea', '#ffc944', '#ae81ff', '#ffaf62', '#6fa9ff'];
const pulse = 60 / 109;
const tune = [4, 6, 1, 5, 4, 2, 1, 4, 6, 5, 4, 2, 1, 2, 5, 4];
const duration = 28 * pulse;
const totalDucks = 16;
const daylight = new T.Color('#fff4dc'),
  sunset = new T.Color('#ffb282'),
  moonlight = new T.Color('#d5c9ff');
const openAir = new T.Color('#e8f6ff'),
  nightAir = new T.Color('#a2c6fa');
const daylightFog = new T.Color('#b2e8fc'),
  sunsetFog = new T.Color('#ffd4ab'),
  nightFog = new T.Color('#756cb1');

function festivalState() {
  const rnd = seededRandom(32178);
  return {
    age: 0,
    dusk: 0,
    night: 0,
    duckCount: 0,
    event: 'quiet',
    started: -100,
    requested: false,
    lastBeat: -1,
    nextQuack: 0,
    box: new T.Object3D(),
    tint: new T.Color(),
    kids: [] as PlayerRuntime[],
    seen: new WeakMap<PlayerRuntime, { noise: number; jump: number }>(),
    showers: Array.from({ length: totalDucks }, () => ({ start: -100, x: 0, z: 0, floor: 0, caught: false })),
    rnd
  };
}

/** Stage the weather only in De buurt. Scene's shared light rig is also
 * used by the park, so restore its colours on every departure. */
export function Festival() {
  const scene = useThree((s) => s.scene);
  const state = useMemo(festivalState, []);
  const art = useMemo(() => ({ ...campfire(), duck: mallard(), light: halo() }), []);
  const fire = useRef<T.Mesh>(null),
    note = useRef<T.Mesh>(null);
  const glow = useRef<T.InstancedMesh>(null),
    fireflies = useRef<T.InstancedMesh>(null);
  const ducks = useRef<T.InstancedMesh>(null),
    dance = useRef<T.InstancedMesh>(null);
  const lighting = useRef<{ sun?: T.DirectionalLight; sky?: T.HemisphereLight }>({});

  useLayoutEffect(() => {
    for (const obj of scene.children) {
      if (obj instanceof T.HemisphereLight) lighting.current.sky = obj;
      if (obj instanceof T.DirectionalLight) lighting.current.sun = obj;
    }
    const { sun, sky } = lighting.current;
    const fog = scene.fog;
    const original = fog?.color.clone();
    const info = {
      get age() {
        return state.age;
      },
      set age(age: number) {
        if (!Number.isFinite(age) || age < 0) return;
        if (age < state.age) {
          state.started = -100;
          state.lastBeat = -1;
          state.requested = false;
          state.nextQuack = 0;
          for (const duck of state.showers) duck.start = -100;
        }
        state.age = age;
      },
      get dusk() {
        return state.dusk;
      },
      get night() {
        return state.night;
      },
      get event() {
        return state.event;
      },
      get duckCount() {
        return state.duckCount;
      }
    };
    debugInfo.festival = info;
    return () => {
      if (debugInfo.festival === info) delete debugInfo.festival;
      if (sun) sun.color.copy(daylight);
      if (sky) sky.color.copy(openAir);
      if (fog && original) fog.color.copy(original);
      for (const g of Object.values(art)) g.dispose();
    };
  }, [scene, art, state]);

  useGameFrame((_, dt) => {
    const game = useGame.getState();
    const s = state;
    const { box, tint, kids } = s;
    const sparks = fireflies.current,
      floor = dance.current,
      flock = ducks.current,
      light = glow.current;
    if (!sparks || !floor || !flock || !light || !fire.current || !note.current) return;
    kids.length = 0;
    for (const p of players.values()) if (!p.bot && !p.asleep && !game.players.find((k) => k.slot === p.slot)?.picking) kids.push(p);
    if (!kids.length || game.phase !== 'play') dt = 0;
    const t = (s.age += dt);
    const day = t % 132;
    const spontaneous = useSettings.getState().surprises;
    const sunsetAmount = (s.dusk = smoothstep(day, 35, 60) * (1 - smoothstep(day, 105, 129)));
    const darkness = (s.night = smoothstep(day, 60, 78) * (1 - smoothstep(day, 93, 111)));
    const { sun, sky } = lighting.current;
    if (sun) {
      sun.color
        .copy(daylight)
        .lerp(sunset, sunsetAmount * 0.77)
        .lerp(moonlight, darkness);
      sun.intensity = 2.15 - 0.7 * darkness;
    }
    if (sky) {
      sky.color.copy(openAir).lerp(nightAir, darkness);
      sky.intensity = 1.85 - 0.24 * darkness;
    }
    scene.fog?.color.copy(daylightFog).lerp(sunsetFog, sunsetAmount).lerp(nightFog, darkness);

    // Two grouped draws, independent of how many street lights are visible.
    fire.current.scale.y = 0.94 + Math.sin(7 * t) * 0.063 + Math.cos(5 * t) * 0.045;
    fire.current.rotation.z = 0.074 * Math.sin(4 * t);
    note.current.position.y = 2.43 + 0.139 * Math.sin(t * 3);
    note.current.rotation.z = 0.18 * Math.sin(t * 4);
    light.count = 0;
    function pool(x: number, y: number, z: number, r: number, standing: boolean) {
      box.position.set(x, y, z);
      box.rotation.set(standing ? -0.5 : -Math.PI * 0.5, 0, 0);
      box.scale.setScalar(r);
      box.updateMatrix();
      light!.setMatrixAt(light!.count++, box.matrix);
    }
    pool(hearth[0], 0.065, hearth[2], 4 + 0.4 * Math.sin(5 * t), false);
    const warmth = 0.5 * sunsetAmount + 0.5 * darkness;
    if (warmth > 0.01) {
      for (const [x, z] of lamps) {
        pool(x, 2.88, z, 2.7 * warmth, true);
        pool(x, 0.045, z, 5 * warmth, false);
      }
    }
    light.instanceMatrix.needsUpdate = true;
    sparks.count = 0;
    for (let i = 0; i < 6 + (darkness > 0 ? 96 : 0); i++) {
      const firefly = i >= 6;
      const a = (t * 0.63 + i * 0.618) % 1;
      const phase = t * 1.35 + i * 13;
      if (firefly) {
        box.position.set(
          26 * Math.sin(i * 31.16) + 1.2 * Math.sin(phase),
          0.5 + 1.98 * (0.5 + 0.5 * Math.cos(t + i * 4)),
          20 * Math.sin(i * 1.03) + 1.3 * Math.cos(0.58 * phase)
        );
        box.scale.setScalar(darkness * (0.05 + 0.037 * Math.sin(phase * 1.47)));
      } else {
        box.position.set(hearth[0] + 0.37 * Math.sin(i + 3 * a), 0.77 + 1.45 * a, hearth[2] + 0.32 * Math.sin(i * 3));
        box.scale.setScalar(0.05 * Math.sin(Math.PI * a));
      }
      box.updateMatrix();
      sparks.setMatrixAt(sparks.count++, box.matrix);
    }
    sparks.instanceMatrix.needsUpdate = true;

    // An impromptu dance starts once per evening, or any time a child sings by the fire.
    if (!spontaneous && !s.requested) s.started = -100;
    if (spontaneous && day >= 72 && day - dt < 72 && t - s.started > duration) {
      s.started = t;
      s.requested = false;
    }
    for (const p of kids) {
      let seen = s.seen.get(p);
      if (!seen) {
        seen = { noise: 0, jump: 0 };
        s.seen.set(p, seen);
      }
      const here = p.position;
      const sings = p.noiseAt > seen.noise && gameNow() - p.noiseAt < 140;
      const jumps = p.jumpedAt > seen.jump && gameNow() - p.jumpedAt < 140;
      if (dt) {
        seen.noise = p.noiseAt;
        seen.jump = p.jumpedAt;
        if (sings && Math.hypot(here.x - hearth[0], here.z - hearth[2]) <= 3.2 && here.y < 3) {
          discover('disco', p.slot);
          s.requested = true;
          if (t - s.started >= duration) s.started = t;
          emit('heart', [hearth[0], 1.3, hearth[2]], { color: palette, count: 8, speed: 2, up: 2.7 });
          playTwinkle(here);
        }
        if (jumps && t - s.started < duration) {
          playXylo([4, 6, 1, 2][p.slot], here, 0.52);
          emit('star', here, { color: palette, count: 9, up: 4, speed: 2.4 });
        }
      }
    }
    const elapsed = t - s.started;
    const dancing = elapsed >= 0 && elapsed < duration;
    const rain = spontaneous && day >= 18 && day < 31 && !dancing;
    s.event = dancing ? 'disco' : rain ? 'ducks' : spontaneous && day >= 45 && day < 56 ? 'visitor' : 'quiet';
    floor.count = 0;
    if (dancing) {
      const beat = Math.floor(elapsed / pulse);
      const attack = smoothstep(elapsed, 0, 0.62) * (1 - smoothstep(elapsed, duration - 1, duration));
      if (s.lastBeat !== beat && dt) {
        s.lastBeat = beat;
        if (getAudioState().music) playXylo(tune[beat % tune.length], undefined, beat % 2 ? 0.24 : 0.4);
        if (beat % 2 === 0)
          for (const p of kids) {
            const { x, y, z } = p.position;
            ring([x, 0.11, z], { color: palette[(p.slot + beat) % palette.length], radius: 2.12, duration: 1.04 });
            emit('confetti', [x, y + 0.6, z], { count: 5, up: 3.75, speed: 2.3, color: palette, life: 1.52 });
          }
      }
      // Moving soft pools of light, no flashes or forced dancing.
      const swivel = elapsed * 0.83;
      for (const p of kids) {
        const { x, z } = p.position;
        for (let j = 0; j < 12; j++) {
          const a = (j < 6 ? swivel : -swivel) + (tau * j) / 6;
          const radius = (j < 6 ? 1.26 : 2.53) + 0.19 * Math.sin(2 * a + t);
          const size = (j < 6 ? 0.9 : 1.27) + 0.21 * Math.sin((elapsed * Math.PI) / pulse + j);
          box.position.set(x + Math.sin(a) * radius, 0.091 + j * 0.001, z + Math.cos(a) * radius);
          box.rotation.set(-Math.PI / 2, 0, a);
          box.scale.setScalar(size * attack);
          box.updateMatrix();
          floor.setMatrixAt(floor.count, box.matrix);
          floor.setColorAt(floor.count++, tint.set(palette[(j + p.slot) % 6]));
        }
      }
      if (floor.instanceColor) floor.instanceColor.needsUpdate = true;
      floor.instanceMatrix.needsUpdate = true;
    }
    floor.visible = !!floor.count;

    // Falling toys bounce and squeak on contact, without physical impulses.
    flock.count = 0;
    if (rain && kids.length) {
      for (let i = 0; i < totalDucks; i++) {
        const q = s.showers[i];
        const delay = day - 18 - i * 0.147;
        if (delay < 0) continue;
        if (t - q.start > 2.42) {
          const p = kids[i % kids.length];
          q.x = p.position.x + (s.rnd() - 0.5) * 10;
          q.z = p.position.z + (s.rnd() - 0.64) * 8;
          q.floor = 0.08;
          q.start = t;
          q.caught = false;
        }
        const u = t - q.start;
        const y =
          q.floor + (u < 1.38 ? 8 * (1 - (u / 1.38) ** 2) : 1.24 * Math.abs(Math.sin((u - 1.38) * 6.05)) * Math.exp(-2 * (u - 1.38)));
        if (q.caught) continue;
        box.position.set(q.x + 0.34 * Math.sin(3 * u + i), y, q.z);
        box.rotation.set(0, 0.82 * Math.sin(i * 4.4 + u), 0.23 * Math.sin(i + 6 * u));
        box.scale.setScalar((0.44 + (i % 3) * 0.06) * (1 - smoothstep(u, 2.1, 2.42)) * (1 - smoothstep(day, 30.2, 31)));
        if (dt)
          for (const p of kids) {
            if (p.position.distanceTo(box.position) > 0.99) continue;
            q.caught = true;
            emit('heart', p.position, { count: 3, up: 2.1, speed: 1.3, color: ['#ff85b8', '#ffe364'] });
            if (s.nextQuack <= t) {
              playAnimalNoise('duck', p.position);
              s.nextQuack = t + 0.6;
            }
            break;
          }
        if (q.caught) continue;
        if (u >= 1.38 && u - dt < 1.38) {
          ring(box.position, { radius: 0.52, color: '#fffbe5', duration: 0.42 });
          if (s.nextQuack <= t) {
            playPop(box.position);
            s.nextQuack = t + 0.84;
          }
        }
        box.updateMatrix();
        flock.setMatrixAt(flock.count++, box.matrix);
      }
      flock.instanceMatrix.needsUpdate = true;
    }
    s.duckCount = flock.count;
    flock.visible = !!flock.count;
  }, 0.1);

  return (
    <>
      <Visit state={state} />
      <group position={hearth} name="Kampvuur">
        <mesh geometry={art.base} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.flame} ref={fire} position-y={0.29}>
          <meshBasicMaterial vertexColors />
        </mesh>
        <mesh geometry={art.note} ref={note} position-y={2.43}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
      <instancedMesh ref={glow} args={[undefined, undefined, lamps.length * 2 + 1]} frustumCulled={false}>
        <planeGeometry />
        <meshBasicMaterial
          map={art.light}
          color="#ffcb66"
          opacity={0.75}
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
        />
      </instancedMesh>
      <instancedMesh ref={fireflies} args={[undefined, undefined, 102]} frustumCulled={false}>
        <octahedronGeometry />
        <meshBasicMaterial color="#fff590" />
      </instancedMesh>
      <instancedMesh ref={dance} args={[undefined, undefined, 48]} frustumCulled={false}>
        <circleGeometry args={[0.5, 20]} />
        <meshBasicMaterial transparent opacity={0.64} depthWrite={false} />
      </instancedMesh>
      <instancedMesh ref={ducks} args={[art.duck, undefined, totalDucks]} frustumCulled={false}>
        <meshLambertMaterial vertexColors />
      </instancedMesh>
    </>
  );
}
