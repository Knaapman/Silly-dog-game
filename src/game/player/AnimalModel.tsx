import { useSettings, effectiveQuality } from '../settings';
import { useMemo, useEffect } from 'react';
import { plush, satin } from './sculpt';
import { body, paw, tail, SPECIES_SPECS } from './bodies';
import { face, ear, pupil } from './portraits';
export { SPECIES_SPECS } from './bodies';
import type { MutableRefObject } from 'react';
import * as THREE from 'three';
import type { Coat } from '../coats';
import type { HatId, Species } from '../config';
import { lambert } from '../materials';
import { Hat } from './Hat';
import { suds } from './foam';

// Plush animals with separate joints for each moving part. Origin = between the feet, facing +z.
// The controller animates them through the Rig refs.

export type Rig = {
  body: THREE.Group | null;
  foam: THREE.Mesh | null;
  wagPhase: number;
  pose: number;
  head: THREE.Group | null;
  legs: (THREE.Group | null)[];
  tail: THREE.Group | null;
  ears: (THREE.Group | null)[];
  pupils: (THREE.Group | null)[];
  mud: THREE.Group | null;
  /** Paint splotches (where the mud goes, but the other way round), and their colour. */
  paint: THREE.Group | null;
  paintMat: THREE.MeshLambertMaterial;
  /** Round tummy that grows with every bite (scaled by the controller). */
  belly: THREE.Group | null;
  /** Rosy cheeks, hidden until the animal strains (pooping) or eats a chili. */
  cheeks: THREE.Group | null;
  eyes: (THREE.Group | null)[];
  pant: THREE.Group | null;
  eyeRadius: number;
};

export function createRig(): Rig {
  return {
    eyes: [null, null],
    pant: null,
    body: null,
    foam: null,
    wagPhase: 0,
    pose: 0,
    head: null,
    legs: [null, null, null, null],
    tail: null,
    ears: [null, null],
    pupils: [null, null],
    mud: null,
    paint: null,
    paintMat: new THREE.MeshLambertMaterial({ color: '#ff4d5e' }),
    belly: null,
    cheeks: null,
    eyeRadius: 0.09
  };
}

type ModelProps = {
  species: Species;
  hat: HatId;
  color: string;
  coat: Coat;
  rig: MutableRefObject<Rig>;
};

function MudSplotches({ rig, spots }: { rig: MutableRefObject<Rig>; spots: [number, number, number, number][] }) {
  return (
    <>
      <group
        ref={(g) => {
          rig.current.mud = g;
        }}
        visible={false}
      >
        {spots.map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} material={lambert('#6b4a2b')}>
            <sphereGeometry args={[r, 8, 6]} />
          </mesh>
        ))}
      </group>
      {/* paint goes on the other side from the mud, in big blobs (you should see it from across the park) */}
      <group
        ref={(g) => {
          rig.current.paint = g;
        }}
        visible={false}
      >
        {spots.map(([x, y, z, r], i) => (
          <mesh key={i} position={[-x, y + 0.03, z]} material={rig.current.paintMat}>
            <sphereGeometry args={[r * 1.8, 8, 6]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

const sides = [-1, 1];
const spots: [number, number, number, number][] = [
  [0.284, 0.61, 0.12, 0.126],
  [-0.256, 0.66, -0.213, 0.14],
  [0.061, 0.85, -0.261, 0.113],
  [0.13, 0.484, 0.369, 0.115],
  [-0.235, 1.124, 0.727, 0.129]
];

export function AnimalModel({ species, hat, color, coat, rig }: ModelProps) {
  const shape = SPECIES_SPECS[species];
  const { hip, head, eyes, ears, radius: r } = shape;
  rig.current.eyeRadius = r;
  const duck = species === 'duck';
  const compact = useSettings(effectiveQuality) === 'low';
  const parts = useMemo(
    () => ({
      face: face(species, coat, compact),
      body: body(species, coat, color, compact),
      left: ear(species, coat, -1, compact),
      right: ear(species, coat, 1, compact),
      paw: paw(species, coat, compact),
      pupil: pupil(species, compact),
      tail: tail(species, coat, compact)
    }),
    [species, coat, color, compact]
  );
  useEffect(
    () => () => {
      for (const g of Object.values(parts)) g.dispose();
    },
    [parts]
  );

  const flaps = sides.map((k, i) => (
    <group
      key={i}
      position={[k * ears[0], ears[1], ears[2]]}
      ref={(g) => {
        rig.current.ears[i] = g;
      }}
    >
      <mesh castShadow geometry={i === 0 ? parts.left : parts.right} material={plush} />
    </group>
  ));

  return (
    <>
      <group
        ref={(g) => {
          rig.current.body = g;
        }}
      >
        <mesh geometry={parts.body} material={plush} castShadow />
        <mesh
          name="soap-bubbles"
          ref={(g) => { rig.current.foam = g; }}
          geometry={suds}
          material={plush}
          position={[0, hip[1] + 0.125, -0.06]}
          dispose={null}
          visible={false}
        />
        <group
          ref={(g) => {
            rig.current.belly = g;
          }}
          position={[0, hip[1] + 0.048, 0.033]}
          scale={0.8}
        >
          <mesh material={lambert(coat.light)} castShadow scale={[1, 0.92, 1.11]}>
            <sphereGeometry args={[shape.size[0] * 0.91, 22, 14]} />
          </mesh>
        </group>
        {!duck && (
          <group
            position={[0, hip[1] + 0.226, -shape.size[2] * 0.787]}
            ref={(g) => {
              rig.current.tail = g;
            }}
          >
            <mesh geometry={parts.tail} material={plush} castShadow />
          </group>
        )}
        {duck && flaps}
        <group
          name="portrait"
          position={head}
          ref={(g) => {
            rig.current.head = g;
          }}
        >
          <mesh geometry={parts.face} material={plush} castShadow />
          {!duck && flaps}
          {sides.map((k, i) => (
            <group
              key={i}
              position={[k * eyes[0], eyes[1], eyes[2]]}
              rotation-y={k * 0.227}
              ref={(g) => {
                rig.current.eyes[i] = g;
              }}
            >
              <mesh scale={[1.01, 1.128, 0.855]} material={lambert('#331d25')} position-y={0.004}>
                <sphereGeometry args={[r, 24, 16]} />
              </mesh>
              <mesh scale={[1.015, 1.037, 0.876]} material={lambert('#fffdf3')} position-z={0.012}>
                <sphereGeometry args={[r, 24, 16]} />
              </mesh>
              <group
                ref={(g) => {
                  rig.current.pupils[i] = g;
                }}
                position-z={r * 0.8}
              >
                <mesh geometry={parts.pupil} material={satin} scale={r * 0.899} />
              </group>
            </group>
          ))}
          {species === 'dog' && (
            <group
              ref={(g) => {
                rig.current.pant = g;
              }}
              position={[0, -0.181, 0.427]}
              rotation={[0.24, 0, -0.16]}
            >
              <mesh material={lambert('#ff6382')} position={[0, -0.081, 0.033]} scale={[0.084, 0.111, 0.054]}>
                <sphereGeometry args={[1, 24, 18]} />
              </mesh>
              <mesh material={lambert('#da345a')} position={[0, -0.055, 0.084]} scale={[0.006, 0.052, 0.006]}>
                <sphereGeometry args={[1, 10, 8]} />
              </mesh>
            </group>
          )}
          <group
            ref={(g) => {
              rig.current.cheeks = g;
            }}
            scale={0.001}
          >
            {sides.map((k) => (
              <mesh
                key={k}
                position={[k * (eyes[0] + 0.107), -0.073, eyes[2] - 0.042]}
                rotation-y={k * 0.58}
                scale={[0.093, 0.055, 0.048]}
                material={lambert('#ff5379')}
              >
                <sphereGeometry args={[1, 14, 10]} />
              </mesh>
            ))}
          </group>
          <group position={shape.hat} scale={1.42}>
            <Hat hat={hat} />
          </group>
        </group>
        <MudSplotches rig={rig} spots={spots} />
      </group>
      {Array.from({ length: duck ? 2 : 4 }, (_, i) => (
        <group
          key={i}
          position={[sides[i % 2] * hip[0], hip[1], i < 2 ? hip[2] : -hip[2]]}
          ref={(g) => {
            rig.current.legs[i] = g;
          }}
        >
          <mesh geometry={parts.paw} material={plush} castShadow />
        </group>
      ))}
    </>
  );
}
