import * as T from 'three';
import { useMemo, useEffect } from 'react';
import { useBook, type Find } from './book';
import { stageX, stageZ } from './home-spots';
import { Model } from './market-models';
import { lamps, mailboxes } from './streets-ground';

const paints = ['#ff515d', '#ffc428', '#27c7b9', '#8765e2'];
const white = '#fff8dc';
const ink = '#332c4a';

// These all live on scenery. No extra obstacles, hint targets or saved counters.
function postBirds(m: Model) {
  mailboxes.forEach(([x, z], i) => {
    const color = paints[i];
    m.oval(color, [x, 1.89, z], [0.31, 0.31, 0.29]);
    m.oval(white, [x, 1.83, z + 0.15], [0.22, 0.21, 0.17]);
    m.oval('#ff8c17', [x, 1.97, z + 0.315], [0.093, 0.056, 0.1]);
    m.oval(color, [x + 0.05, 2.18, z], [0.06, 0.15, 0.065], [0, 0, -0.55]);
    for (const d of [-1, 1]) {
      m.oval(ink, [x + d * 0.112, 2.03, z + 0.23], [0.037, 0.048, 0.036]);
      m.oval(color, [x + d * 0.28, 1.87, z - 0.03], [0.094, 0.12, 0.19], [-0.32, 0, -d * 0.25]);
    }
  });
}

function flowerBeds(m: Model) {
  for (const [x, z] of [
    [-3.94, -1.99],
    [3.85, -1.99],
    [-3.6, 12.85],
    [12.4, 21.6]
  ]) {
    for (let i = -1; i <= 1; i++) {
      const px = x + i * 0.65,
        h = i === 0 ? 1.41 : 1.04;
      m.rod('#279954', [px, 0.1, z], [px, h, z], 0.05);
      m.oval('#74da44', [px + 0.127, h - 0.38, z], [0.19, 0.075, 0.09], [0, 0, 0.58]);
      for (let j = 0; j < 7; j++) {
        const a = (j * Math.PI * 2) / 7;
        m.oval(
          i === 0 ? '#ffcd19' : '#ff7498',
          [px + 0.194 * Math.cos(a), h + 0.194 * Math.sin(a), z],
          [0.15, 0.095, 0.074],
          [-0.36, 0, a],
          7
        );
      }
      m.oval(i === 0 ? '#d8702b' : '#ffde47', [px, h, z + 0.04], [0.15, 0.15, 0.13]);
    }
  }
}

function treehouseFlags(m: Model) {
  const z = stageZ + 1.9;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = stageX + side * (1.17 + 0.487 * i);
      const y = 2.31 + 0.092 * (i - 1) ** 2;
      m.rod(white, [x, y + 0.17, z], [x, 2.5, z], 0.024);
      m.add(
        paints[(i + (side > 0 ? 1 : 0)) % 4],
        new T.ConeGeometry(0.24, 0.43, 3).scale(1, 0.99, 0.24),
        [x, y - 0.025, z],
        [0, 0, Math.PI]
      );
    }
  }
}

function dreamLights(m: Model) {
  for (const [x, z] of lamps) {
    for (const d of [-1, 1]) {
      const a = x + d * 0.49;
      m.rod('#245160', [x, 3.28, z], [a, 3.26, z], 0.045);
      m.rod('#245160', [a, 3.26, z], [a, 3.02, z], 0.015);
      m.oval(d === 1 ? '#65f7f2' : '#ffa5f2', [a, 2.92, z], [0.142, 0.18, 0.142]);
      for (const y of [2.77, 3.07]) m.oval('#ffcb40', [a, y, z], [0.113, 0.047, 0.113]);
    }
  }
}

function builderTowers(m: Model) {
  for (const side of [-1, 1]) {
    const x = side * 4.98,
      z = -1.99;
    m.box('#285e73', [x, 0.34, z], [0.47, 0.69, 0.47], 0.03);
    for (let i = 0; i < 3; i++) {
      const y = 0.86 + i * 0.4;
      m.box(paints[(i + (side > 0 ? 1 : 0)) % 4], [x, y, z], [0.47, 0.407, 0.47], 0.04);
      m.oval(white, [x, y, z + 0.23], [0.123, 0.123, 0.02]);
      m.oval('#399fd3', [x, y, z + 0.24], [0.084, 0.084, 0.023]);
    }
    m.add('#ff4c53', new T.ConeGeometry(0.39, 0.55, 8), [x, 2.13, z], [0, 0, 0]);
    m.oval('#ffdd46', [x, 2.38, z], [0.078, 0.078, 0.078]);
  }
}

const rewards = { cat: postBirds, water: flowerBeds, treehouse: treehouseFlags, dream: dreamLights, tower: builderTowers };
const ids = Object.keys(rewards) as (keyof typeof rewards)[];
export function decorMask(found: readonly Find[]) {
  return ids.reduce((bits, id, i) => (found.includes(id) ? bits | (1 << i) : bits), 0);
}
export function decorMesh(mask: number) {
  if (!mask) return null;
  const m = new Model();
  ids.forEach((id, i) => {
    if (mask & (1 << i)) rewards[id](m);
  });
  return m.finish();
}
export function KeepsakeDecor() {
  const mask = useBook((s) => decorMask(s.found));
  const mesh = useMemo(() => decorMesh(mask), [mask]);
  useEffect(() => () => mesh?.dispose(), [mesh]);
  return mesh ? (
    <mesh geometry={mesh} name="Buurtherinneringen" receiveShadow castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  ) : null;
}
