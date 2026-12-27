import { createPortal } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { PLAYER_COLORS } from '../config';
import { coatOf } from '../coats';
import { makeDrawing } from '../drawing/model';
import { AnimalModel, createRig } from '../player/AnimalModel';
import { MODEL_SCALE } from '../player/constants';
import { Parts, shades } from '../yard/toys';
import { useGameFrame } from '../clock';
import { playback } from './library';
import { half, hz, stride, type Actor } from './poses';
import { scenery } from './props';
import { cut, impact, playhead, type Clip } from './reel';
import { mountProjector, projector } from './projector';

function backdrop(c: Clip) {
  const m = new Parts(), snow = c.area === -6, beach = c.area === -7;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, x = Math.sin(a), z = Math.cos(a);
    const tint = c.night ? ['#44358a', '#30659c'] : snow ? ['#98ccee', '#e7fdff'] : ['#64c583', '#9cdb6d'];
    m.oval(tint[i % 2], [x * 19, -1.6, z * 19], [7, 4 + i % 4, 7]);
    if (i % 2) {
      m.rod('#85524a', [x * 11, 0, z * 11], [x * 11, 2.7, z * 11], 0.26);
      m.oval(c.night ? '#3d77a2' : snow ? '#dcfaff' : '#16ac89', [x * 11, 2.63, z * 11], [1.32, 1.94, 1.32]);
      m.oval(c.night ? '#5199af' : snow ? '#fffaff' : '#76d555', [x * 11, 3.28, z * 11], [1.36, 1.42, 1.36]);
    }
    if (!c.night && i % 3 === 0) {
      for (let j = -1; j <= 1; j++) m.oval('#fffafa', [x * 21 + j * 2, 6.27 - j * j, z * 21], [2.4, 1.6, 2.1]);
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = i * 2.4, x = Math.sin(a), z = Math.cos(a), r = 3 + (i % 8);
    if (c.night) m.oval('#ffe198', [x * 18, 3 + i % 11, z * 18], [0.082, 0.12, 0.082], 6);
    m.oval(beach ? '#fff0bd' : snow ? '#fffaff' : shades[i % 6], [x * r, 0.024, z * r], [0.159, 0.074, 0.159], 6);
  }
  m.disc(c.night ? '#397694' : snow ? '#bcf6fe' : beach ? '#ffe095' : '#8cd453', [0, -0.15, 0], 26, 0.3);
  return m.merge();
}

// Interpolate recorded joints. Reusing the live animation routine here
// would emit particles into the park and change other players' gameplay.
function Puppet({ actor, lead }: { actor: Actor; lead: boolean }) {
  const rig = useRef(useMemo(createRig, []));
  const root = useRef<T.Group>(null), shadow = useRef<T.Mesh>(null);
  const other = useMemo(() => new T.Quaternion(), []);
  const poses = actor.poses;
  useGameFrame(() => {
    const body = root.current, r = rig.current;
    if (!body || !shadow.current || !r.body) return;
    const frame = playhead(playback.time) - actor.start;
    const end = poses.length / stride - 1;
    body.visible = shadow.current.visible = lead || (frame >= 0 && frame <= end);
    if (!body.visible) return;
    const f = T.MathUtils.clamp(frame, 0, end);
    const t = f % 1, i = Math.floor(f) * stride, j = Math.ceil(f) * stride;
    const read = (n: number) => T.MathUtils.lerp(poses[i + n], poses[j + n], t);
    const rotation = (o: T.Object3D, n: number) =>
      o.quaternion.fromArray(poses, i + n).slerp(other.fromArray(poses, j + n), t);
    body.position.set(read(0), read(1), read(2));
    rotation(body, 3);
    const yaw = body.children[0], pivot = yaw.children[0];
    yaw.position.y = read(8);
    yaw.rotation.y = poses[i + 7] + t * (T.MathUtils.euclideanModulo(poses[j + 7] - poses[i + 7] + Math.PI, 2 * Math.PI) - Math.PI);
    const w = 1.5 - read(10) / 2;
    yaw.scale.set(w, read(10), w).multiplyScalar(read(9));
    rotation(pivot, 11);
    r.body.position.set(read(15), read(16), read(17));
    r.body.rotation.set(read(18), 0, read(19));
    r.head?.rotation.set(read(20), read(21), read(22));
    r.legs.forEach((leg, n) => { if (leg) leg.rotation.x = read(23 + n); });
    r.ears.forEach((ear, n) => { if (ear) ear.rotation.x = read(27 + n); });
    if (r.tail) r.tail.rotation.y = read(29);
    if (r.belly) {
      r.belly.scale.setScalar(read(30));
      r.belly.visible = read(30) > 0.82;
    }
    if (r.foam) r.foam.visible = read(31) > 0.5;
    if (r.mud) r.mud.visible = read(32) > 0.5;
    if (r.pant) r.pant.scale.y = read(33);
    shadow.current.position.set(body.position.x, 0.02, body.position.z);
    shadow.current.scale.setScalar(read(9));
  });
  return <>
    <group ref={root}>
      <group>
        <group position-y={0.6}>
          <group position-y={-0.6} scale={MODEL_SCALE}>
            <AnimalModel rig={rig} species={actor.species} coat={coatOf(actor.species, actor.coat)}
              hat={actor.hat} color={PLAYER_COLORS[actor.slot]} />
          </group>
        </group>
      </group>
    </group>
    <mesh ref={shadow} rotation-x={-Math.PI / 2}>
      <circleGeometry args={[0.78, 20]} />
      <meshBasicMaterial transparent opacity={0.29} color="#332858" />
    </mesh>
  </>;
}

function Stage({ shot, lens }: { shot: Clip; lens: T.PerspectiveCamera }) {
  const set = useMemo(() => backdrop(shot), [shot]);
  const prop = useMemo(() => scenery(shot.kind), [shot]);
  const drawing = useMemo(() => shot.sketch && makeDrawing(shot.sketch), [shot]);
  const cast = useRef<T.Group>(null), land = useRef<T.Mesh>(null), flash = useRef<T.Group>(null);
  const target = useMemo(() => new T.Vector3(), []);
  const lead = shot.cast[0], front = lead.poses[(half - lead.start) * stride + 7];
  useEffect(() => () => { set.dispose(); drawing?.dispose(); prop?.dispose(); }, [set, drawing, prop]);
  useGameFrame(() => {
    if (!cast.current || !land.current || !flash.current) return;
    const t = playback.time, alternate = t >= cut;
    const players = cast.current.children;
    const star = players[0].position;
    let span = drawing ? 3.8 : prop?.span ?? 0, count = 1;
    target.copy(star);
    for (let n = 2; n < players.length; n += 2) {
      const friend = players[n], d = friend.position.distanceTo(star);
      if (!friend.visible || d > 7) continue;
      target.add(friend.position);
      span = Math.max(span, d);
      count++;
    }
    target.divideScalar(count);
    const size = Math.max(1, players[0].children[0].scale.x);
    target.y += 0.32 * size;
    const angle = front + (alternate ? 1.08 - (t - cut) * 0.15 : -0.47 + t * 0.089);
    const distance = 4.12 * size + 0.99 * span + (alternate ? 0.44 : Math.max(0, 1.46 - t * 0.55));
    const elevation = alternate ? 0.106 : 0.255;
    lens.position.set(Math.sin(angle), elevation, Math.cos(angle)).multiplyScalar(distance).add(target);
    lens.lookAt(target);
    land.current.position.set(star.x, 0, star.z);
    prop?.animate(star, players[0].children[0].rotation.y, (playhead(t) - half) / hz);
    if (drawing) {
      drawing.group.position.set(star.x + 1.86 * Math.cos(front), star.y - 0.5, star.z - 1.86 * Math.sin(front));
      drawing.group.rotation.y = front;
      drawing.animate(t, 0.4, 0.8, true);
    }
    const age = t - (alternate ? cut + 0.4 : impact);
    const accent = flash.current;
    accent.position.copy(star);
    accent.position.y += 0.48;
    accent.quaternion.copy(lens.quaternion);
    accent.visible = age >= 0 && age < 1;
    if (accent.visible) {
      accent.scale.setScalar(size * (0.66 + 1.35 * age));
      for (const o of accent.children) o.scale.y = 0.09 + Math.sin(age * Math.PI) * 1.04;
    }
  }, 0.1);
  return <>
    <color attach="background" args={[shot.night ? '#212766' : '#61cbfa']} />
    <hemisphereLight args={['#fffafa', '#ffd6da', 1.95]} />
    <directionalLight position={[4, 8, 4]} intensity={1.66} />
    <mesh geometry={set} ref={land}><meshLambertMaterial vertexColors /></mesh>
    <group ref={cast}>
      {shot.cast.map((actor, j) => <Puppet key={j} actor={actor} lead={j === 0} />)}
    </group>
    {drawing && <primitive object={drawing.group} />}
    {prop && <primitive object={prop.group} />}
    <group ref={flash} visible={false}>
      {Array.from({ length: 14 }, (_, i) => {
        const a = Math.PI * i / 7;
        return <mesh key={i} position={[1.58 * Math.sin(a), 1.37 * Math.cos(a), 0]} rotation-z={-a}>
          <boxGeometry args={[0.086, i % 2 ? 0.38 : 0.62, 0.07]} />
          <meshBasicMaterial color={i % 2 ? '#fff6db' : '#ffb822'} />
        </mesh>;
      })}
    </group>
  </>;
}

export function StageScreen({ shot }: { shot: Clip }) {
  const p = useMemo(projector, []);
  useLayoutEffect(() => mountProjector(p), [p]);
  useLayoutEffect(() => { p.last = -1; }, [p, shot]);
  return <>
    {createPortal(<Stage key={shot.id} shot={shot} lens={p.camera} />, p.scene)}
    <mesh>
      <planeGeometry args={[8.32, 4.68]} />
      <meshBasicMaterial map={p.image.texture} toneMapped={false} fog={false} />
    </mesh>
  </>;
}
