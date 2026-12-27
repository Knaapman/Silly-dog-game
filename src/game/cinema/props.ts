import * as T from 'three';
import { star } from '../lands/fair-art';
import { tractor, tyres } from '../lands/farm-art';
import { owl } from '../night/trail-art';
import { medic } from '../play/shopArt';
import { makeTrick, type Trick } from '../play/silly-art';
import { makeToy } from '../play/toyArt';
import { Model } from '../village/market-models';
import { engine, wheel } from '../yard/toys';

// Keep the recognizable prop for this shot. All motion here comes from
// the film's clock, including when the same joke plays a second time.
export function scenery(kind: string) {
  const isTrick = ['globe', 'wings', 'rabbits', 'doctor', 'circus', 'fish'].includes(kind);
  const reward = ['night', 'owl', 'fireworks', 'story1', 'story2'].includes(kind);
  if (!isTrick && !reward) return;
  const paint = new T.MeshLambertMaterial({ vertexColors: true });
  const group = new T.Group(), trick = isTrick ? makeTrick(kind as Trick, paint) : new T.Group();
  group.add(trick);
  const props = trick.children;
  const attach = (g: T.BufferGeometry, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(g, paint);
    m.position.set(x, y, z);
    group.add(m);
  };
  if (kind === 'fish') attach(makeToy('bucket'), 0.63, 0.3, 0.72);
  if (kind === 'wings') {
    attach(engine(), 0, -2, -0.75);
    for (const x of [-1, 1]) for (const z of [-1, 1]) attach(wheel(), x, -1.5, 1.105 * z - 0.75);
    attach(makeToy('balloon'), 1.29, 0.016, -1.09);
  }
  if (kind === 'rabbits') {
    attach(tractor(), 0, -2, 0.86);
    for (const z of [-0.2, 1.99]) attach(tyres(), 0, -1.29, z);
  }
  if (kind === 'doctor') attach(medic(), 0, -2, 0);
  if (reward) {
    const art = new Model();
    star(art, 0, 0, 0, 0.43);
    const geom = art.finish();
    for (let i = 0; i < 9; i++) trick.add(new T.Mesh(geom, paint));
    if (kind === 'owl') attach(owl(true), -1.67, -0.15, 0);
  }
  return {
    group,
    span: ['rabbits', 'doctor', 'wings'].includes(kind) ? 5.4 : 2.7,
    animate(at: T.Vector3, angle: number, t: number) {
      group.position.copy(at);
      group.rotation.y = angle;
      const progress = T.MathUtils.smoothstep(t, -0.07, 0.16);
      group.visible = t > -0.07;
      group.scale.setScalar(progress);
      if (!group.visible) return;
      if (kind === 'circus') {
        props.forEach((ball, j) => {
          const a = (t * 1.32 + j * 2 / 3) % 2, u = a % 1;
          ball.position.set((a < 1 ? 1 : -1) * (2 * u - 1) * 1.22, 0.72 + 7.68 * u * (1 - u), 0.27);
          ball.rotation.z = t * 7 + j;
        });
      } else if (kind === 'globe') {
        trick.position.y = .46;
        props[2].rotation.y = -1.03 * t;
        props[3].rotation.y = 1.43 * t;
      } else if (kind === 'rabbits') {
        props.forEach((b, i) => b.position.set((i - 1) * 2.1, -2 + Math.abs(Math.sin(t * 6 + i)), -2.05));
      } else if (kind === 'doctor') {
        trick.position.set(-1.06, .87 + .26 * Math.sin(t * 4.5), 0);
        trick.scale.setScalar(1.43);
        for (const i of [0, 1]) {
          const s = i ? 1 : -1;
          props[i + 2].position.set(.25 * s, -.1, 0);
          props[i + 2].rotation.z = .66 * s + .7 * Math.sin(t * 8);
        }
      } else if (kind === 'wings') {
        for (const s of [-1, 1]) {
          const wing = props[s === -1 ? 0 : 1];
          wing.position.set(.97 * s, -.3, -.65);
          wing.rotation.z = s * (.24 + .46 * Math.sin(t * 6.7));
        }
        props[2].position.set(0, -.54, 1.15);
        props[2].rotation.z = t * 15;
      } else if (kind === 'fish') {
        trick.position.set(0.63, 0.59, 0.72);
        for (const i of [0, 1]) {
          const u = (t * .91 + .5 * i) % 1, s = i ? 1 : -1, h = Math.sin(u * Math.PI);
          props[i].position.set(s * h, 2.16 * h, 0);
          props[i].rotation.z = s * (1.1 + 3.92 * u);
          props[i].scale.set(h * s, h, h);
          props[2 + i].scale.set(u, h, u);
        }
      } else {
        props.forEach((o, i) => {
          const a = i * 2 * Math.PI / props.length + t * .6;
          const radius = 1.8 + .63 * Math.sin(t * 4);
          o.position.set(radius * Math.cos(a), .61 + radius * Math.sin(a), -.3);
          o.rotation.z = t * 4;
          o.scale.setScalar(.52 + .31 * Math.sin(t * 7 + i));
        });
      }
    },
    dispose() {
      const geometry = new Set<T.BufferGeometry>();
      group.traverse(o => {
        if (o instanceof T.Mesh) {
          geometry.add(o.geometry);
          if (o.material !== paint) o.material.dispose();
        }
      });
      geometry.forEach(g => g.dispose());
      paint.dispose();
    }
  };
}
