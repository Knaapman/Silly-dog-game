import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { zone } from '../worldspace';
import { useGameFrame, gameClock } from '../clock';
import { Model } from '../village/market-models';
import { players, canBoard } from '../runtime';
import { getInput, type SourceId } from '../input';
import { emit, burstConfetti } from '../fx';
import { playXylo, playAnimalNoise, playBoing } from '../audio';
import { useSeeThrough } from '../world/seeThrough';
import { GrottoSong } from './echo';

const rock = ['#7676a2', '#969ac1', '#7793ab'],
  moss = '#60c280',
  ice = '#a0fffd';
const ends = [-9, 7, 18];
function mountain() {
  const m = new Model();
  for (const x of ends) {
    for (let j = 0; j < 4; j++) {
      const y = 0.6 + j * 1.94,
        w = 2.9 - j * 0.24;
      m.box(rock[j % 3], [x, y, 0], [w * 2, 3.54, 8.5 - j * 0.33], 0.93, [0, 0.06 * Math.sin(j), 0.052 * Math.cos(j)]);
      m.oval(j === 3 ? '#acdc63' : moss, [x - 0.09, y + 1.48, 2.4], [w + 0.23, 0.55, 2.03]);
    }
    for (let i = 0; i < 5; i++) {
      const u = x + Math.sin(i * 12) * 2,
        v = 4.07 + Math.cos(i) * 0.56;
      m.oval(i % 2 ? moss : '#7bbd54', [u, 0.24, v], [1.22, 0.81, 1.05]);
      m.oval('#ffee96', [u, 0.95, v + 0.26], [0.18, 0.27, 0.15]);
    }
  }

  m.box(rock[2], [-1, 7.88, 0], [15, 2.56, 6.98], 0.95);
  m.box(rock[0], [12.32, 7.12, 0], [11.52, 3.29, 6.99], 0.8);
  for (let i = 0; i < 17; i++) {
    const x = -13 + i * 2.08;
    const h = 2 + 2 * Math.cos(i * 0.5);
    m.oval(moss, [x, 8.44, -0.7], [3.77, 1.43 + h, 4.32]);
    m.oval('#92d958', [x, 8.85 + h, -0.4], [2.98, 1.37, 3.89]);
    if (i < 5 || i > 12) m.oval('#f6fff4', [x, 9.3 + h, -0.46], [2.44, 1.28, 3.35]);
  }
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    m.box(i === 6 ? '#ffe9a2' : '#bfd0d4', [-1 + 5.9 * Math.cos(a), 1.2 + 5.15 * Math.sin(a), 3.22], [1.28, 1.46, 1.12], 0.19, [
      0,
      0,
      a
    ]);
    if (i % 2 === 0) m.add(ice, new T.OctahedronGeometry(0.39), [-1 + 5.9 * Math.cos(a), 1.2 + 5.15 * Math.sin(a), 3.83], [0, 0, a]);
  }
  return m.finish();
}
function hollow() {
  const m = new Model();
  m.box('#555788', [12.5, 2, -3.95], [11.3, 8.2, 1.2], 0.54);
  m.oval('#4a8aa8', [12.5, -0.05, -0.2], [4.3, 0.14, 4.25]);
  m.oval('#6fc8cd', [12.5, -0.03, 0.5], [3.72, 0.14, 3.8]);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39,
      x = 12.5 + Math.cos(a) * 2.65;
    m.add(
      i % 2 ? ice : '#efaaec',
      new T.OctahedronGeometry(1).scale(0.48, 1 + (i % 3) * 0.58, 0.56),
      [x, 0.56, Math.sin(a) - 2.15],
      [0, 0, 0.24 * Math.sin(a)]
    );
  }
  m.oval('#46bed4', [12.5, 0, 4.4], [4.28, 0.074, 2.23]);
  m.oval('#8debea', [12.5, 0.04, 4.35], [3.9, 0.095, 1.42]);
  for (let i = 0; i < 8; i++) m.oval('#eaffff', [9.92 + 0.75 * i, 0.28, 4.28], [0.52, 0.38 + 0.13 * Math.cos(i), 0.69]);
  return m.finish();
}
function bunny() {
  const m = new Model();
  for (const s of [-1, 1]) {
    m.oval('#fff8e4', [s * 0.29, 1.74, 0], [0.22, 0.69, 0.19], [0, 0, -0.18 * s]);
    m.oval('#ed94b2', [s * 0.33, 1.84, 0.13], [0.115, 0.41, 0.09], [0, 0, -0.18 * s]);
    m.oval('#fff9dc', [s * 0.35, 0.105, 0.15], [0.29, 0.17, 0.34]);
  }
  m.oval('#edc5e1', [0, 0.54, 0], [0.51, 0.59, 0.48]);
  m.oval('#ff7767', [0, 0.85, 0], [0.61, 0.17, 0.53]);
  m.oval('#fff9ef', [0, 1.19, 0], [0.74, 0.61, 0.6]);
  for (const s of [-1, 1]) {
    m.oval('#3e2852', [s * 0.3, 1.24, 0.538], [0.085, 0.137, 0.08]);
    m.oval('#fff', [s * 0.285, 1.29, 0.602], [0.037, 0.044, 0.032]);
    m.oval('#ffb6b1', [s * 0.43, 1.08, 0.46], [0.13, 0.067, 0.054]);
  }
  m.oval('#dc7092', [0, 1.098, 0.592], [0.087, 0.076, 0.056]);
  return m.finish();
}
function cascade() {
  return new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    uniforms: { t: { value: 0 }, opacity: { value: 1 } },
    vertexShader: `varying vec2 v;uniform float t;void main(){v=uv;vec3 p=position;p.z+=.11*sin(t*4.+p.y*2.+p.x);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec2 v;uniform float t,opacity;
 void main(){
   float a=sin(39.*v.x+sin(t*.7+v.y*2.)*.7);
   float b=pow(.5+.5*cos(t*6.+7.*v.y+sin(62.*v.x)*2.9),4.);
   vec3 c=mix(vec3(.03,.58,.84),vec3(.78,1.,1.),.24+a*.16+b*.43+pow(1.-v.y,7.));
   gl_FragColor=vec4(c,opacity*(.54+a*.15+.31*b));
   #include <colorspace_fragment>
 }`
  });
}

export function WhisperPass({ anchor }: { anchor: number }) {
  const a = zone(anchor),
    x = -a.x,
    z = -54 - a.z;
  const group = useRef<T.Group>(null),
    pet = useRef<T.Mesh>(null),
    notes = useRef<T.Group>(null);
  const [hill, rabbit, water, back] = useMemo(() => [mountain(), bunny(), cascade(), hollow()] as const, []);
  const wall = useRef<T.Mesh>(null);
  const pos = useMemo(() => new T.Vector3(x + 12.5, 1.1, z - 1.6), [x, z]);
  useSeeThrough(wall, x + 12.5, z - 3.4, 6, 0.05);
  const song = useMemo(() => new GrottoSong(), []),
    next = useRef(0);
  useEffect(
    () => () => {
      back.dispose();
      hill.dispose();
      rabbit.dispose();
      water.dispose();
    },
    [hill, rabbit, water, back]
  );
  useSeeThrough(group, x + 4, z + 3.45, 22, 0.035);
  useGameFrame((_, dt) => {
    if (!dt || !pet.current || !notes.current) return;
    const t = gameClock.time;
    let nearby = false,
      inside = false;

    for (const p of players.values()) {
      if (p.asleep || p.bot) continue;
      const d = Math.hypot(p.position.x - x - 12.5, p.position.z - z);
      if (d < 20) nearby = true;
      if (d > 4.25 || p.position.y > 5.25 || !canBoard(p)) continue;
      inside = true;
      const pressed = getInput(p.source as SourceId).pressed;
      if ((pressed.jump || pressed.noise) && song.reply(pressed.jump, t)) {
        playXylo(song.progress + 1, pos);
        emit('heart', pos, { count: 3, up: 2 });
        if (song.won) burstConfetti(pos, 54);
      }
    }
    water.uniforms.t.value = t;
    water.uniforms.opacity.value = T.MathUtils.damp(water.uniforms.opacity.value, inside ? 0.14 : 1, 12, dt);
    if (!nearby) return;
    if (t > next.current) {
      next.current = t + 0.13;
      emit('drop', [x + 12.5 + Math.cos(t * 9) * 2, 0.36, z + 4.38], {
        color: '#dbfffc',
        count: 3,
        size: 0.13,
        up: 1.75,
        gravity: 8,
        life: 0.53
      });
    }
    const cue = song.tick(t, inside);
    if (cue === 'jump') playBoing(pos);
    if (cue === 'call') {
      playAnimalNoise('dog', pos);
      emit('heart', pos, { count: 3, life: 0.65, up: 1.7 });
    }
    const age = t - song.shown,
      up = song.hop && age < 0.8 ? Math.sin((age * Math.PI) / 0.8) : 0;
    pet.current.position.y = 0.12 + up * 1.28 + 0.055 * Math.sin(t * 5);
    pet.current.rotation.z = song.won ? Math.sin(t * 8) * 0.45 : 0.08 * Math.sin(t * 2.6);
    pet.current.scale.y = 1 + 0.09 * Math.sin(t * 4) + (age < 0.5 && !song.hop ? 0.21 * Math.sin(age * Math.PI * 2) : 0);
    notes.current.children.forEach((star, i) => {
      star.visible = i < song.size;
      star.position.x = (i - (song.size - 1) / 2) * 1.17;
      star.rotation.y = t;
      (star as T.Mesh<T.OctahedronGeometry, T.MeshBasicMaterial>).material.color.set(
        i < song.progress ? '#ffcd32' : i === song.progress ? '#fffef3' : '#7fb0da'
      );
    });
  });
  return (
    <group position={[x, 0, z]} name="Echogrot">
      <group ref={group}>
        <mesh geometry={hill} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
      <mesh ref={wall} geometry={back}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh material={water} position={[12.5, 4.72, 4.22]}>
        <planeGeometry args={[5.9, 9.12, 10, 16]} />
      </mesh>
      <mesh ref={pet} position={[12.5, 0.12, -1.62]} geometry={rabbit}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={notes} position={[12.5, 4.48, -1.5]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <octahedronGeometry args={[0.45]} />
            <meshBasicMaterial />
          </mesh>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        {ends.map((x) => (
          <CuboidCollider key={x} position={[x, 3.9, 0]} args={[2.6, 4.22, 3.8]} />
        ))}
        <CuboidCollider position={[-1, 7.8, 0]} args={[6.3, 1.2, 3.43]} />
        <CuboidCollider position={[12.5, 7.1, 0]} args={[5.4, 1.64, 3.44]} />
        <CuboidCollider position={[12.5, 3, -4]} args={[5, 3, 0.6]} />
      </RigidBody>
    </group>
  );
}
