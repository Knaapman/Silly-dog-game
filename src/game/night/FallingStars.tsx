import { useRapier } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, Group, InstancedMesh, Object3D } from 'three';
import { playTwinkle } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { shootingStar } from '../lands/fair-art';
import { lampGlow } from '../lands/glow-art';
import { markMoment } from '../play/moments';
import { players, type PlayerRuntime } from '../runtime';
import { onLand, type Spot } from '../worldspace';
import { nightLight } from './daylight';
import { roaming } from './roaming';

type Star = Spot & { born: number };
type Spark = Star & { y: number; hue: string };
const colors = ['#ff98db', '#fff478', '#69ffe3', '#9dceff'];
const candidates = [[3.8, -3.4], [-4.6, -2.7], [5.4, 1.8], [0, -6.5], [-5.4, 1.8], [1.8, 4.1]];
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
const rot = { x: 0, y: 0, z: 0, w: 1 };
const flight = 1.67;

export function meteors() {
  return {
    stars: [] as Star[], sparks: [] as Spark[], glowing: new WeakMap<PlayerRuntime, number>(),
    next: 0, nextSpark: 0, anchor: 0
  };
}
type Meteors = ReturnType<typeof meteors>;

export function FallingStars({ anchor, sky }: { anchor: number; sky: Meteors }) {
  const { world, rapier } = useRapier();
  const root = useRef<Group>(null), dots = useRef<InstancedMesh>(null);
  const art = useMemo(() => ({
    star: shootingStar(), glow: lampGlow(), dummy: new Object3D(), tint: new Color()
  }), []);
  useEffect(() => () => {
    art.star.dispose();
    art.glow.dispose();
  }, [art]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = gameClock.time, night = nightLight.level > .48;
    const { sparks, stars, glowing } = sky;
    if (sky.anchor !== anchor) {
      sky.anchor = anchor;
      sky.next = t + .8;
      stars.length = sparks.length = 0;
    }
    if (!night && !stars.length && !sparks.length) {
      root.current!.visible = dots.current!.visible = false;
      return;
    }
    root.current!.visible = true;
    // At most one star per group within walking distance. Test the landing,
    // not the animal's starting position, and never put one on a roof.
    if (night && t >= sky.next) {
      sky.next = t + 2;
      for (const p of players.values()) {
        if (stars.length === 4 || !roaming(p) || !p.grounded || (glowing.get(p) ?? -Infinity) > t - 13) continue;
        if (stars.some(star => distance(star, p.position) < 24)) continue;
        const ball = new rapier.Ball(1.34);
        for (const [dx, dz] of candidates) {
          const x = p.position.x + dx, z = p.position.z + dz;
          if (!onLand(anchor, { x, z }, -2)) continue;
          const mask = rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC;
          if (world.intersectionWithShape({ x, y: 1.55, z }, rot, ball, mask)) continue;
          stars.push({ x, z, born: t });
          break;
        }
      }
    }
    while (sparks.length && t - sparks[0].born > 1.3) sparks.shift();
    for (let i = stars.length - 1; i >= 0; i--) {
      const star = stars[i], age = t - star.born;
      if ((!night && age > 10) || age > 45) {
        stars.splice(i, 1);
        continue;
      }
      if (age < flight) continue;
      if (age - dt < flight) ring([star.x, .17, star.z], { color: '#fff979', radius: 2 });
      for (const p of players.values()) {
        if (!roaming(p) || distance(p.position, star) > 1.56) continue;
        stars.splice(i, 1);
        playTwinkle(p.position);
        for (const q of players.values()) {
          if (roaming(q) && distance(q.position, star) < 6) glowing.set(q, t + 15);
        }
        emit('star', p.position, { count: 15, up: 4, color: colors });
        markMoment('night', p);
        break;
      }
    }
    if (t >= sky.nextSpark) {
      sky.nextSpark = t + .061;
      for (const p of players.values()) {
        if ((glowing.get(p) ?? 0) <= t || !roaming(p)) continue;
        const { x, y, z } = p.position;
        sparks.push({ x, y, z, born: t, hue: colors[Math.floor(t * 11 + p.slot) % 4] });
      }
    }
    const batch = dots.current!, { dummy, tint } = art;
    batch.count = 0;
    function point(x: number, y: number, z: number, r: number, hue: string) {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(r);
      dummy.updateMatrix();
      batch.setMatrixAt(batch.count, dummy.matrix);
      batch.setColorAt(batch.count++, tint.set(hue));
    }
    for (const spark of sparks) {
      const u = (t - spark.born) / 1.3;
      point(spark.x + .21 * Math.sin(spark.born * 9), spark.y + .68 * u, spark.z, .16 * (1 - u), spark.hue);
    }
    root.current!.children.forEach((g, i) => {
      const star = stars[i];
      g.visible = !!star;
      if (!star) return;
      const age = t - star.born, u = Math.max(0, 1 - age / flight);
      const hover = .96 + .17 * Math.sin(age * 3);
      g.position.set(star.x - 9 * u, hover + 8.6 * u, star.z - 7 * u);
      g.rotation.z = 5 * u + .24 * Math.sin(t * 3);
      for (let j = 1; j <= 12; j++) {
        const a = 1 - (age - j * .035) / flight;
        if (a > 0) point(star.x - 9 * a, hover + 8.6 * a, star.z - 7 * a, .31 - .023 * j, colors[j % 4]);
      }
    });
    batch.visible = batch.count > 0;
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  });
  return <>
    <group ref={root}>
      {[0, 1, 2, 3].map(i => <group key={i} visible={false}>
        <mesh geometry={art.star} scale={1.4}><meshBasicMaterial vertexColors /></mesh>
        <sprite position-z={-.15} scale={3.1}>
          <spriteMaterial color="#ffe451" map={art.glow} depthWrite={false} blending={AdditiveBlending} />
        </sprite>
      </group>)}
    </group>
    <instancedMesh ref={dots} name="Sterrenstaart" args={[undefined, undefined, 144]} visible={false} frustumCulled={false}>
      <octahedronGeometry args={[1]} /><meshBasicMaterial />
    </instancedMesh>
  </>;
}
