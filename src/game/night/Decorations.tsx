import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, TorusGeometry, type BufferGeometry } from 'three';
import { gameClock, useGameFrame } from '../clock';
import type { Species } from '../config';
import { rail, wheelRadius } from '../lands/fair-rail';
import { star } from '../lands/fair-art';
import { lampGlow } from '../lands/glow-art';
import { caps } from '../lands/wildwood-art';
import { SPECIES_SPECS } from '../player/bodies';
import { Model } from '../village/market-models';
import { nightLight } from './daylight';

const mint = '#66ffe1', yellow = '#fff491';
const bulbs = ['#ff70c2', '#ffed88', '#63ffee', '#af97ff', '#73cdff'];

// A single merged draw per decoration, attached to its moving parent.
// No extra light sources or shadow passes, even with four views.
function Shine({ name, build }: { name: string; build: () => BufferGeometry }) {
  const ref = useRef<Mesh<BufferGeometry, MeshBasicMaterial>>(null);
  const geometry = useMemo(build, [build]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useGameFrame(() => {
    const m = ref.current!;
    const intensity = nightLight.dusk * .41 + nightLight.level * .59;
    m.visible = intensity > .01;
    if (m.visible) m.material.opacity = intensity * (.93 + .07 * Math.sin(gameClock.time * 2.4));
  });
  return <mesh ref={ref} visible={false} geometry={geometry} name={name}>
    <meshBasicMaterial vertexColors transparent depthWrite={false} />
  </mesh>;
}

function windows() {
  const m = new Model();
  for (const sign of [-1, 1]) {
    const x = -10 + 5.79 * sign;
    for (const k of [-1, 1]) {
      m.box('#ffd369', [x + .75 * k, 1.89, -4.704], [1.32, .62, .025]);
      m.box('#fff2a1', [x + .75 * k, 2.72, -4.704], [1.32, .76, .025]);
      for (const z of [-14.7, -9]) {
        m.box('#ffdd72', [-10 + sign * 9.16, 2, z + k * .645], [.022, 1.94, 1.12]);
      }
    }
  }
  for (let i = 0; i <= 25; i++) {
    m.oval(bulbs[i % 5], [-19 + i * .72, 3.75 - .34 * Math.abs(Math.sin(i * Math.PI / 5)), -4.29], [.112, .15, .108]);
  }
  return m.finish();
}

function mushrooms() {
  const m = new Model();
  caps.forEach(([x, z], i) => {
    m.add(bulbs[i], new TorusGeometry(1.95, .09, 6, 24), [x, i + .59, z], [Math.PI / 2, 0, 0]);
    for (let j = 0; j < 8; j++) {
      const a = j * Math.PI / 4;
      m.oval(yellow, [x + 1.23 * Math.sin(a), i + 1.025, z + 1.23 * Math.cos(a)], [.185, .031, .185]);
      m.oval(bulbs[i], [x + 1.79 * Math.cos(a), i + .8, z + 1.79 * Math.sin(a)], [.135, .111, .135]);
    }
  });
  return m.finish();
}

function wheel() {
  const m = new Model();
  for (let i = 0; i < 80; i++) {
    const a = i * Math.PI / 40;
    const r = i % 2 ? wheelRadius : wheelRadius - .73;
    m.oval(bulbs[i % 5], [r * Math.sin(a), r * Math.cos(a), .249], [.177, .177, .142]);
  }
  m.add(yellow, new TorusGeometry(1.44, .101, 6, 32), [0, 0, .59], [0, 0, 0]);
  return m.finish();
}

function coaster() {
  const m = new Model();
  for (let i = 0; i < 80; i++) {
    const p = rail.getPointAt(i / 80);
    if (p.y > 1.9) m.oval(bulbs[i % 5], [p.x, p.y - .38, p.z], [.167, .162, .162]);
  }
  return m.finish();
}

export const WindowLights = () => <Shine name="Lichtjes thuis" build={windows} />;
export function MoonCaps() {
  const ref = useRef<InstancedMesh>(null);
  const glow = useMemo(lampGlow, []);
  useEffect(() => {
    const m = ref.current!, plane = new Object3D(), tint = new Color();
    caps.forEach(([x, z], i) => {
      plane.position.set(x, i + .7, z + .3);
      plane.rotation.x = -.52;
      plane.scale.setScalar(6.6);
      plane.updateMatrix();
      m.setMatrixAt(i, plane.matrix);
      m.setColorAt(i, tint.set(bulbs[i]));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return () => glow.dispose();
  }, [glow]);
  useGameFrame(() => {
    const m = ref.current!;
    m.visible = nightLight.level > .01;
    (m.material as MeshBasicMaterial).opacity = .72 * nightLight.level;
  });
  return <>
    <Shine name="Maanpaddenstoelen" build={mushrooms} />
    <instancedMesh ref={ref} visible={false} args={[undefined, undefined, caps.length]}>
      <planeGeometry />
      <meshBasicMaterial transparent depthWrite={false} map={glow} blending={AdditiveBlending} />
    </instancedMesh>
  </>;
}
export const FairLights = ({ train }: { train: boolean }) => <Shine name="Kermislichtjes" build={train ? coaster : wheel} />;

// The species' shoulder and head anchors leave existing hats and paint alone.
export function NightCharm({ species, slot }: { species: Species; slot: number }) {
  const build = useMemo(() => () => {
    const m = new Model();
    const { hip, head, size } = SPECIES_SPECS[species];
    const y = hip[1] + .117, z = head[2] * .53;
    const tint = [mint, '#ff97dd', '#8ddfff', '#ffba6f'][slot];
    const r = size[0] + .08;
    m.add(tint, new TorusGeometry(r, .043, 6, 25), [0, y, z], [1.71, 0, 0]);
    star(m, 0, y - .12, z + r, .11);
    for (const sign of [-1, 1]) {
      m.oval(tint, [sign * .426, y + .243, -.13], [.126, .336, .072], [0, 0, -sign * .94]);
      m.oval(yellow, [sign * .46, y + .042, -.12], [.094, .183, .074], [0, 0, -sign * 1.86]);
    }
    return m.finish();
  }, [species, slot]);
  return <Shine name="Lichtvleugels" build={build} />;
}
