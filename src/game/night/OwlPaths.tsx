import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Group, MathUtils, type Sprite, type InstancedMesh, Object3D, Color } from 'three';
import { assistance } from '../assist';
import { playCheep, playTwinkle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit, ring } from '../fx';
import { firefly, lampGlow } from '../lands/glow-art';
import { markMoment } from '../play/moments';
import { players } from '../runtime';
import { paw } from '../weather/weather-art';
import { district } from '../worldspace';
import { nightLight } from './daylight';
import { roaming } from './roaming';
import { hedgehog, moonGarden, owl } from './trail-art';
import type { OwlTrail } from './trails';

const colors = ['#ffe842', '#50fff4', '#ff92ce'];
function models() {
  return {
    glow: lampGlow(), bug: firefly(), sleeping: owl(false), awake: owl(true),
    prints: paw(), garden: moonGarden(), friend: hedgehog()
  };
}
type Models = ReturnType<typeof models>;

export function OwlPaths({ anchor, trails }: { anchor: number; trails: OwlTrail[] }) {
  const art = useMemo(models, []);
  useEffect(() => () => Object.values(art).forEach(item => item.dispose()), [art]);
  return <>{trails.map(path => <Trail key={path.route.id} anchor={anchor} trail={path} art={art} />)}</>;
}

function Trail({ anchor, trail, art }: { anchor: number; trail: OwlTrail; art: Models }) {
  const { bugs, path, id } = trail.route;
  const offset = district(anchor, id);
  const root = useRef<Group>(null);
  const last = path[path.length - 1];
  const pawsteps = useMemo(() => {
    const row = [];
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1], dx = path[i][0] - x, dz = path[i][1] - z;
      const yaw = Math.atan2(dx, dz);
      for (let n = 0; n < 4; n++) {
        const u = (n + .5) / 4, side = n % 2 ? .18 : -.18;
        row.push({ x: x + dx * u + side * Math.cos(yaw), z: z + dz * u - side * Math.sin(yaw), yaw });
      }
    }
    return { row, step: new Object3D(), tint: new Color() };
  }, [path]);

  useGameFrame((_, dt) => {
    if (!dt) return;
    const group = root.current!, t = gameClock.time;
    const [swarm, guide, tracks, den] = group.children;
    let near = false;
    if (trail.available(nightLight.level > .48, t)) {
      for (const p of players.values()) {
        const x = p.position.x - offset.x, z = p.position.z - offset.z;
        if (Math.abs(x) > 54 || Math.abs(z) > 40 || !roaming(p)) continue;
        near = true;
        const action = trail.visit(x, z, assistance(p.slot), t);
        if (!action) continue;
        if (action === 'wake') {
          playTwinkle(p.position);
          emit('heart', [path[0][0] + offset.x, 1.7, path[0][1] + offset.z], { count: 9, color: colors });
          markMoment('owl', p);
        } else if (action === 'found') {
          playCheep(p.position);
          emit('heart', p.position, { count: 14, color: colors, up: 3 });
        } else {
          playXylo(action === 'firefly' ? (trail.mask % 7) + 1 : trail.step + 1, p.position);
          emit('star', p.position, { count: 7, color: colors, size: .16, up: 3 });
        }
        ring([p.position.x, .17, p.position.z], { radius: 1.62, color: '#ffe66b' });
      }
    }
    group.visible = near;
    if (!near) return;
    const [gx, gz] = path[trail.step];
    guide.position.x = MathUtils.damp(guide.position.x, gx - (trail.done ? 2.24 : 0), 3.2, dt);
    guide.position.z = MathUtils.damp(guide.position.z, gz, 3.2, dt);
    guide.position.y = trail.awake ? 1.51 + .23 * Math.sin(4 * t) : .15;
    guide.rotation.z = Math.sin(t * (trail.awake ? 4 : 1.7)) * .145;
    guide.children[0].visible = !trail.awake;
    guide.children[1].visible = trail.awake;
    swarm.children.forEach((fly, i) => {
      const caught = !!(trail.mask & (1 << i));
      const a = i * Math.PI * 2 / 3 + t * 1.6;
      const x = caught ? guide.position.x + Math.sin(a) * 1.37 : bugs[i][0] + Math.sin(a) * .28;
      const z = caught ? guide.position.z + Math.cos(a) * 1.16 : bugs[i][1];
      fly.position.x = MathUtils.damp(fly.position.x, x, 5, dt);
      fly.position.z = MathUtils.damp(fly.position.z, z, 5, dt);
      fly.position.y = (caught ? guide.position.y + 1.05 : 1.14) + .21 * Math.sin(4 * t + i);
      fly.rotation.z = Math.sin(t * 9 + i) * .22;
      fly.scale.setScalar(caught ? .82 : 1.53);
      (fly.children[1] as Sprite).material.opacity = .76 + .2 * Math.sin(t * 4 + i);
    });
    const stamps = tracks as InstancedMesh;
    stamps.visible = trail.awake;
    if (!trail.awake) {
      den.visible = false;
      return;
    }
    // Keep a continuous return trail for a sibling who arrives late.
    const { row, step, tint } = pawsteps;
    stamps.count = Math.min(row.length, (trail.step + 1) * 4);
    for (let i = 0; i < stamps.count; i++) {
      const point = row[i], pulse = .5 + .5 * Math.sin(4 * t - i);
      step.position.set(point.x, .157, point.z);
      step.rotation.y = point.yaw;
      step.scale.setScalar(1.43 + .26 * pulse);
      step.updateMatrix();
      stamps.setMatrixAt(i, step.matrix);
      stamps.setColorAt(i, tint.set(i % 2 ? '#faff88' : '#5cffff').multiplyScalar(.69 + pulse * .53));
    }
    stamps.instanceMatrix.needsUpdate = true;
    if (stamps.instanceColor) stamps.instanceColor.needsUpdate = true;
    den.visible = trail.step === path.length - 1;
    const pet = den.children[1];
    pet.position.y = (trail.done ? .76 : .14) * Math.abs(Math.sin(t * 4));
    pet.rotation.z = (trail.done ? .35 : .09) * Math.sin(t * 4);
  });
  return <group name="Uilenpad" ref={root} position={[offset.x, 0, offset.z]} visible={false}>
    <group>
      {bugs.map(([x, z], i) => <group key={i} position={[x, 1.2, z]}>
        <mesh geometry={art.bug}><meshBasicMaterial vertexColors /></mesh>
        <sprite position-z={-.16} scale={2}>
          <spriteMaterial map={art.glow} color={colors[i]} transparent blending={AdditiveBlending} depthWrite={false} />
        </sprite>
      </group>)}
    </group>
    <group position={[path[0][0], .15, path[0][1]]}>
      <mesh geometry={art.sleeping}><meshLambertMaterial vertexColors /></mesh>
      <mesh geometry={art.awake}><meshLambertMaterial vertexColors /></mesh>
    </group>
    <instancedMesh args={[art.prints, undefined, pawsteps.row.length]} frustumCulled={false}>
      <meshBasicMaterial />
    </instancedMesh>
    <group position={[last[0] + 1.55, 0, last[1] - 1.52]}>
      <mesh geometry={art.garden}><meshBasicMaterial vertexColors /></mesh>
      <mesh geometry={art.friend} name="Maantuintje"><meshLambertMaterial vertexColors /></mesh>
    </group>
  </group>;
}
