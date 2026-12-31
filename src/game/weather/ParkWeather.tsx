import { LabelSprite } from '../nameplates';
import { useRapier } from '@react-three/rapier';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Color, Group, InstancedMesh, MathUtils, MeshLambertMaterial, Object3D, type BufferGeometry } from 'three';
import { playRainPatter } from '../audio';
import { seededRandom, useGameFrame } from '../clock';
import type { SourceId } from '../input';
import { makeJumpCue } from '../noiseCue';
import { debugInfo } from '../runtime';
import { effectiveQuality, useSettings } from '../settings';
import { useGame } from '../store';
import { systemOn, TEST_MODE } from '../testMode';
import { hintLayer } from '../views';
import { inFrontOfAnimal } from '../world/seeThrough';
import { Forecast, leaves, type Patch, type Sky } from './forecast';
import { breeze, paw, powder, rainbow, snowFriend, spectrum } from './weather-art';

export const parkSun = { intensity: 1 };
const brightness = { sun: 1, rain: .68, rainbow: 1.06, wind: .95, snow: .84 };
const perView = 280;
const spiral = 32;

export function ParkWeather({ anchor }: { anchor: number }) {
  const enabled = useSettings(s => s.surprises);
  const play = useGame(s => s.phase === 'play');
  return play && enabled && systemOn('weather') ? <Weather anchor={anchor} /> : null;
}

function Weather({ anchor }: { anchor: number }) {
  const physics = useRapier();
  const weather = useMemo(() => new Forecast(), []);
  const [field, setField] = useState({ patches: weather.patches, sky: weather.phase });
  const shown = useRef(weather.patches);
  const patter = useRef(0);
  useEffect(() => {
    if (TEST_MODE) debugInfo.weather = weather;
    return () => {
      if (TEST_MODE) delete debugInfo.weather;
      parkSun.intensity = 1;
    };
  }, [weather]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    weather.tick(dt, anchor, physics);
    parkSun.intensity = MathUtils.lerp(1, brightness[weather.phase], weather.strength);
    if (weather.phase === 'rain' && weather.centres.length && weather.time > patter.current) {
      patter.current = weather.time + .22;
      playRainPatter(.66 * weather.strength);
    }
    if (shown.current !== weather.patches) {
      shown.current = weather.patches;
      setField({ patches: weather.patches, sky: weather.phase });
    }
  }, -1);
  return <>
    <Particles weather={weather} />
    {(field.sky === 'wind' || field.sky === 'snow') && <JumpButtons weather={weather} />}
    {field.sky !== 'rain' && field.sky !== 'sun' && field.patches.length > 0 &&
      <PlaySpots weather={weather} sky={field.sky} patches={field.patches} />}
  </>;
}

// Show the child's own jump key only when a jump here will have an effect.
function JumpButtons({ weather }: { weather: Forecast }) {
  const root = useRef<Group>(null);
  const buttons = useMemo(() => Array.from({ length: 4 }, makeJumpCue), []);
  useEffect(() => () => buttons.forEach(b => b.map.dispose()), [buttons]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const sprites = root.current!.children;
    for (const sprite of sprites) sprite.visible = false;
    for (const p of weather.jumpers) {
      const sprite = sprites[p.slot];
      let level = 0;
      for (const q of weather.jumpers) if (q.slot < p.slot && q.position.distanceTo(p.position) < 2.1) level++;
      sprite.visible = true;
      sprite.layers.set(hintLayer(p.slot));
      sprite.position.copy(p.position);
      sprite.position.y += 1.97 * p.size + level * 1.13;
      buttons[p.slot].paint(p.source as SourceId, p.slot);
    }
  });
  return <group name="Springknoppen weer" ref={root}>
    {buttons.map((button, slot) => <LabelSprite key={slot} visible={false} scale={[2.22, 1.11, 1]} renderOrder={24}>
      <spriteMaterial map={button.map} depthTest={false} depthWrite={false} />
    </LabelSprite>)}
  </group>;
}

// One batch of drops, snowflakes or leaves for the whole family. Wrap the
// volume in world space so the children can run through the falling rain.
function Particles({ weather }: { weather: Forecast }) {
  const drops = useRef<InstancedMesh>(null);
  const prints = useRef<InstancedMesh>(null);
  const quality = useSettings(effectiveQuality);
  const { dummy, color, track, seeds } = useMemo(() => {
    const rnd = seededRandom(732);
    const seeds = Array.from({ length: perView }, () => ({ x: rnd() * 28, y: rnd() * 12, z: rnd() * 26, speed: rnd() }));
    return { dummy: new Object3D(), color: new Color(), track: paw(), seeds };
  }, []);
  useEffect(() => () => track.dispose(), [track]);

  function draw(batch: InstancedMesh, tint: string) {
    dummy.updateMatrix();
    batch.setMatrixAt(batch.count, dummy.matrix);
    batch.setColorAt(batch.count++, color.set(tint));
  }
  function upload(batch: InstancedMesh) {
    batch.visible = batch.count > 0;
    if (!batch.visible) return;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  }

  useGameFrame((_, dt) => {
    if (!dt) return;
    const { phase, strength, time: t } = weather;
    const batch = drops.current!, feet = prints.current!;
    batch.count = feet.count = 0;
    for (const print of weather.prints) {
      dummy.position.set(print.x, .17, print.z);
      dummy.rotation.set(0, print.facing, 0);
      dummy.scale.setScalar(Math.min(1, 6 - (t - print.at)));
      draw(feet, print.color);
    }
    upload(feet);
    if (phase === 'sun') return upload(batch);
    const wind = phase === 'wind', wet = phase === 'rain', clear = phase === 'rainbow';
    const count = Math.floor((quality === 'low' ? 176 : perView) * (wind ? .33 : clear ? .15 : 1));
    for (const p of weather.centres) {
      for (let i = 0; i < count; i++) {
        const seed = seeds[i], rate = .8 + .4 * seed.speed;
        const y = MathUtils.euclideanModulo(seed.y - t * rate * (wet ? 15 : wind ? .45 : clear ? -.7 : 1.83), 12);
        const drift = t * rate * (wind ? 7 : wet ? 1.9 : .65) + (wet ? 0 : .54 * Math.sin(i + t * 1.8));
        const x = MathUtils.euclideanModulo(seed.x + drift - p.x, 28);
        const z = MathUtils.euclideanModulo(seed.z - p.z, 26);
        const scale = strength * rate * Math.min(1, x, 28 - x, y, 12 - y, z, (26 - z) / 2);
        dummy.position.set(p.x + x - 14, y, p.z + z - 21);
        dummy.rotation.set(wind ? i + t * 4 : 0, 0, wet ? .126 : i + t * 2.8);
        if (wet) dummy.scale.set(.028, .256, .028);
        else if (wind) dummy.scale.set(.15, .076, .032);
        else dummy.scale.setScalar(clear ? .06 * Math.abs(Math.sin(t * 3 + i)) : .064);
        dummy.scale.multiplyScalar(scale);
        draw(batch, wet ? i % 2 ? '#6cbfff' : '#c7efff' : wind ? leaves[i % 3] : clear ? spectrum[i % 6] : '#ffffff');
      }
    }
    if (wind) for (const patch of weather.patches) {
      const boost = Math.max(0, 1 - (t - patch.pulse));
      for (let i = 0; i < spiral; i++) {
        const h = (t * .52 + i / spiral) % 1;
        const a = i * .38 + t * 4 + boost;
        const r = 1.18 + .67 * h + .14 * Math.sin(i);
        dummy.position.set(patch.x + Math.cos(a) * r, .17 + h * (3.4 + boost * 2), patch.z + Math.sin(a) * r);
        dummy.rotation.set(i + t * 3, -a, .4);
        dummy.scale.set(.23, .105, .062).multiplyScalar(Math.sin(h * Math.PI) * strength);
        draw(batch, leaves[i % 3]);
      }
    }
    upload(batch);
  });
  return <>
    <instancedMesh ref={drops} args={[undefined, undefined, 4 * (perView + spiral)]} visible={false} frustumCulled={false}>
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial />
    </instancedMesh>
    <instancedMesh ref={prints} name="Pootafdrukken" args={[track, undefined, 96]} visible={false} frustumCulled={false}>
      <meshBasicMaterial />
    </instancedMesh>
  </>;
}

function Friend({ art, patch, bow }: { art: BufferGeometry; patch: Patch; bow?: boolean }) {
  const ref = useRef<MeshLambertMaterial>(null);
  useGameFrame((_, dt) => {
    const mat = ref.current!;
    const hide = inFrontOfAnimal(patch.x, patch.z - (bow ? 0 : 1.54), bow ? 3.4 : 1);
    mat.opacity = MathUtils.damp(mat.opacity, hide ? .17 : 1, 11, dt);
    mat.depthWrite = mat.opacity > .98;
  });
  return <mesh geometry={art} name={bow ? 'Regenboog' : 'Sneeuwvriend'}>
    <meshLambertMaterial ref={ref} vertexColors transparent />
  </mesh>;
}

function PlaySpots({ sky, patches, weather }: { sky: Exclude<Sky, 'sun' | 'rain'>; patches: Patch[]; weather: Forecast }) {
  const root = useRef<Group>(null);
  const art = useMemo(() => ({
    base: sky === 'rainbow' ? rainbow() : sky === 'snow' ? powder() : breeze(),
    friend: sky === 'snow' ? snowFriend() : null
  }), [sky]);
  useEffect(() => () => Object.values(art).forEach(g => g?.dispose()), [art]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = weather.time;
    patches.forEach((patch, i) => {
      const group = root.current!.children[i];
      group.visible = weather.phase === sky;
      const [base, friend, counter] = group.children;
      const pulse = Math.max(0, 1 - (t - patch.pulse));
      group.scale.setScalar(Math.min(weather.strength, (t - patch.born) * 1.5));
      if (sky === 'rainbow') {
        base.scale.y = 1 + .026 * Math.sin(t * 3) + .11 * pulse;
      } else if (sky === 'wind') {
        base.rotation.y = -1.32 * t + pulse;
        base.scale.y = 1 + .83 * pulse;
      } else {
        const done = patch.hits === 3;
        const scale = .36 + patch.hits * .22;
        const jump = Math.max(0, Math.sin(t * 3.2));
        friend.scale.setScalar(scale + pulse * .14 * Math.sin(pulse * 10));
        friend.rotation.z = Math.sin(t * 5) * (done ? .29 : .08);
        friend.position.y = .16 + (done ? .42 * Math.abs(Math.sin(t * 5)) : jump * .92);
        counter.children.forEach((ball, j) => {
          ball.children[0].visible = j < patch.hits;
          ball.scale.setScalar(j < patch.hits ? 1 : .68);
        });
      }
    });
  });
  return <group ref={root}>
    {patches.map((patch, i) => <group key={i} position={[patch.x, 0, patch.z]} scale={0}>
      <group>
        {sky === 'rainbow' ? <Friend art={art.base} patch={patch} bow /> :
          <mesh geometry={art.base}><meshLambertMaterial vertexColors transparent={sky === 'wind'} opacity={sky === 'wind' ? .74 : 1} /></mesh>}
      </group>
      <group position={[0, .16, -1.54]}>
        {art.friend && <Friend art={art.friend} patch={patch} />}
      </group>
      {sky === 'snow' && <group name="Sneeuwballen" position={[0, .31, 1.35]}>
        {[-1, 0, 1].map(side => <mesh key={side} position-x={side * .63}>
          <sphereGeometry args={[.26, 10, 8]} />
          <meshLambertMaterial color="#3775bf" />
          <mesh visible={false} position-y={.06}>
            <sphereGeometry args={[.25, 10, 8]} />
            <meshLambertMaterial color="#fffefa" />
          </mesh>
        </mesh>)}
      </group>}
    </group>)}
  </group>;
}
