import { CuboidCollider, CylinderCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playClack, playRustle } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { emit } from '../fx';
import { allocPropId, registerProp, registerStatic } from '../runtime';
import { inFrontOfAnimal } from '../world/seeThrough';
import { flowerPot, furniture, garden, skyline, tree } from './streets-art';
import { lamps, mailboxes, makeGround, terrainSize, trees } from './streets-ground';

function GardenTree({ at: [x, z, scale], style, geometry }: { at: number[]; style: number; geometry: T.BufferGeometry }) {
  const mesh = useRef<T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>>(null);
  const shake = useRef(0);
  useEffect(
    () =>
      registerStatic({
        id: allocPropId(),
        radius: 0.6 * scale,
        position: new T.Vector3(x, 1, z),
        onBonk: () => {
          shake.current = 0.86;
          playRustle([x, 1, z]);
          const color = style === 0 ? ['#ffadd5', '#f774a8', '#fff3ed'] : ['#bde456', '#7bc135', '#37a35b'];
          emit('chunk', [x, 3.8 * scale, z], { color, count: 18, size: 0.128, up: 2, life: 1.55, gravity: 6, speed: 2.55 });
        }
      }),
    [x, z, scale, style]
  );
  useGameFrame((_, dt) => {
    const node = mesh.current;
    if (!node) return;
    if (shake.current > 0) {
      shake.current = Math.max(0, shake.current - dt);
      node.rotation.z = Math.sin(shake.current * 19) * shake.current * 0.128;
    }
    const fade = inFrontOfAnimal(x, z, 1.48 * scale);
    const mat = node.material;
    mat.opacity = T.MathUtils.clamp(mat.opacity + dt * (fade ? -4 : 4), 0.15, 1);
    const transparent = mat.opacity < 0.995;
    if (mat.transparent !== transparent) {
      mat.transparent = transparent;
      mat.depthWrite = !transparent;
      mat.needsUpdate = true;
    }
  });
  return (
    <>
      <CylinderCollider args={[1.02 * scale, 0.359 * scale]} position={[x, scale, z]} />
      <mesh position={[x, 0, z]} ref={mesh} geometry={geometry} scale={scale} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

// A vase can be carried, thrown, pushed with a shopping cart and knocked
// over. Its whole bunch of flowers moves with it as one toy.
function FlowerPot({ x, z, index }: { x: number; z: number; index: number }) {
  const rb = useRef<RapierRigidBody>(null);
  const geometry = useMemo(() => flowerPot(index), [index]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(
    () =>
      registerProp({
        id: allocPropId(),
        kind: 'barrel',
        getBody: () => rb.current,
        radius: 0.4,
        launch: 13,
        heavy: false,
        grabbable: true,
        enabled: true,
        heldBy: null,
        onBonk: () => {
          const p = rb.current?.translation();
          if (!p) return;
          playClack(p);
          emit('chunk', [p.x, p.y + 0.53, p.z], { color: ['#ff6e84', '#fff2c2', '#f99f45'], count: 12, up: 4, speed: 3, size: 0.1 });
        }
      }),
    []
  );
  return (
    <RigidBody ref={rb} position={[x, 0.33, z]} colliders={false} angularDamping={0.65} linearDamping={0.38} ccd>
      <CylinderCollider args={[0.302, 0.355]} restitution={0.32} density={0.7} friction={0.7} />
      <mesh castShadow receiveShadow geometry={geometry}>
        <meshLambertMaterial vertexColors />
      </mesh>
    </RigidBody>
  );
}

function Butterflies() {
  const butterflies = useRef<T.InstancedMesh>(null);
  const wing = useMemo(() => new T.Object3D(), []);
  const wings = useMemo(
    () =>
      [
        [-5.7, 2.45, '#fc696a'],
        [-16.4, 0.4, '#ffe33e'],
        [3.4, 1.5, '#ffb420'],
        [-20, 17.1, '#73ffe9'],
        [22.7, -9.6, '#ff70a9'],
        [3.6, -7.3, '#74e3ff'],
        [-2.2, -4.5, '#fff797']
      ] as const,
    []
  );
  useGameFrame(() => {
    const flock = butterflies.current;
    if (!flock) return;
    if (!flock.instanceColor) {
      for (let k = 0; k < wings.length; k++) {
        const tint = new T.Color(wings[k][2]);
        flock.setColorAt(k * 2, tint);
        flock.setColorAt(k * 2 + 1, tint);
      }
      flock.instanceColor!.needsUpdate = true;
    }
    for (let i = 0; i < wings.length; i++) {
      const [x, z] = wings[i],
        t = gameClock.time * (1 + 0.05 * i) + i * 1.77;
      const flap = Math.sin(17 * t) * 0.79 + 0.29;
      wing.position.set(
        x + Math.sin(0.9 * t) * 1.01,
        1 + Math.sin(t * 2.7) * 0.29 + Math.cos(t * 3) * 0.125,
        z + Math.cos(t * 0.72) * 0.89
      );
      for (let j = 0; j < 2; j++) {
        const d = j === 0 ? -1 : 1;
        wing.rotation.set(0.35, -t * 0.86, d * flap);
        // Mirror by rotation, rather than a negative scale (which breaks instanced culling).
        if (d < 0) wing.rotateY(Math.PI);
        wing.updateMatrix();
        flock.setMatrixAt(i * 2 + j, wing.matrix);
      }
    }
    flock.instanceMatrix.needsUpdate = true;
  });
  const petal = useMemo(() => new T.SphereGeometry(1, 8, 5).scale(0.127, 0.03, 0.096).translate(0.131, 0, 0), []);
  useEffect(() => () => petal.dispose(), [petal]);
  return (
    <instancedMesh ref={butterflies} args={[petal, undefined, wings.length * 2]} frustumCulled={false}>
      <meshBasicMaterial />
    </instancedMesh>
  );
}

export function Streets() {
  const map = useMemo(makeGround, []);
  const art = useMemo(() => ({ hills: skyline(), beds: garden(), fittings: furniture(), trees: [tree(0), tree(1), tree(2)] }), []);
  // The merged meshes are passed into Fiber, so release them explicitly
  // when the family takes a trip and the neighborhood unmounts.
  useEffect(
    () => () => {
      map.dispose();
      for (const g of [art.hills, art.beds, art.fittings, ...art.trees]) g.dispose();
    },
    [map, art]
  );
  return (
    <>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, -0.8, 0]} args={[30, 0.8, 24]} />
        {[-1, 1].map((side) => (
          <group key={side}>
            <CuboidCollider position={[side * 29.5, 26, 0]} args={[0.5, 27, 24]} />
            <CuboidCollider position={[0, 26, side * 23.5]} args={[30, 27, 0.5]} />
          </group>
        ))}
        <mesh rotation-x={-Math.PI / 2} receiveShadow>
          <planeGeometry args={[...terrainSize]} />
          <meshLambertMaterial map={map} />
        </mesh>
        <mesh geometry={art.hills}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.beds} receiveShadow castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh geometry={art.fittings} receiveShadow castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {lamps.map(([x, z], i) => (
          <CylinderCollider key={i} position={[x, 1.48, z]} args={[1.48, 0.13]} />
        ))}
        {mailboxes.map(([x, z], i) => (
          <CuboidCollider key={'box' + i} position={[x, 0.74, z]} args={[0.29, 0.74, 0.34]} />
        ))}
        {trees.map((at, i) => (
          <GardenTree key={i} at={at} style={i % 3} geometry={art.trees[i % 3]} />
        ))}
      </RigidBody>
      <Butterflies />
      <FlowerPot x={-13.7} z={2.25} index={0} />
      <FlowerPot x={-13.35} z={1.24} index={1} />
      <FlowerPot x={-6.75} z={-1.25} index={2} />
    </>
  );
}
