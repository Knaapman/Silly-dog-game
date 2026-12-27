import { useEffect, useMemo, type RefObject } from 'react';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { emit } from '../fx';
import { playBoing, playCheep, playGiggle, playSlideWhistle, playSplash, playXylo } from '../audio';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { playing } from './Interactions';
import { earnTrophy } from './club-rewards';
import { markMoment } from './moments';
import { hiddenKids } from './hidden';
import { makeTrick, type Trick } from './silly-art';
import type { Item } from './items';

function trick(i: Item, p: PlayerRuntime, ongoing: boolean): Trick | undefined {
  if (i.car) {
    if (vehicleOf.get(p) !== i.car.unit) return;
    const id = i.car.id;
    if (i.kind === 'carrot' && id === 'tractor') return 'rabbits';
    if (i.kind === 'balloon' && (id === 'truck' || id === 'quarryTruck')) return 'wings';
    if (i.kind === 'bear' && id === 'ambulance') return 'doctor';
    return;
  }
  if (!canBoard(p)) return;
  if (i.kind === 'snow' && (ongoing || Math.hypot(p.velocity.x, p.velocity.z) > 1.5)) return 'globe';
  if (ongoing || (p.jumpedAt > 0 && p.jumpedAt >= i.last * 1000 && gameNow() - p.jumpedAt < 120)) {
    if (i.kind === 'ball') return 'circus';
    if (i.kind === 'bucket' && i.full) return 'fish';
  }
}

function reveal(name: Trick, i: Item) {
  earnTrophy('silly');
  emit(name === 'fish' ? 'drop' : 'star', i.pos, { count: 15, up: 4, speed: 2 });
  switch (name) {
    case 'circus': return playBoing(i.pos);
    case 'globe': return playXylo(7, i.pos);
    case 'fish': return playSplash(i.pos);
    case 'rabbits': return playCheep(i.pos);
    case 'doctor': return playGiggle(i.pos);
    case 'wings': return playSlideWhistle('up', i.pos);
  }
}

function pose(g: T.Group, name: Trick, item: Item, p: PlayerRuntime, t: number, dt: number) {
  const c = g.children, bloom = Math.min(1, t * 4);
  if (!item.car) {
    g.position.copy(p.position);
    g.position.y += 0.6;
    g.scale.setScalar(bloom * p.size);
    if (name === 'circus') {
      // Alternating throws left to right and right to left, caught at paw height.
      c.forEach((ball, j) => {
        const a = (t * 1.32 + j * 2 / 3) % 2, u = a % 1;
        const side = a < 1 ? 1 : -1;
        ball.position.set(side * (2 * u - 1) * 1.22, 0.18 + (7.68 + side) * u * (1 - u), 0.42 + side * 0.32);
        ball.rotation.z = t * 7 + j;
      });
    } else if (name === 'fish') {
      g.position.copy(item.pos);
      g.scale.setScalar(bloom);
      for (let j = 0; j < 2; j++) {
        const u = (t * 0.91 + j * 0.5) % 1, s = j ? 1 : -1;
        const a = u * Math.PI, height = Math.sin(a);
        const fish = c[j], splash = c[2 + j];
        fish.position.set(s * (0.984 * height + 0.38 * Math.sin(2 * a)), 0.38 + 2.45 * height, s * 0.33 * height);
        fish.rotation.z = s * (1.1 + 3.92 * u);
        fish.scale.set(Math.min(1, height * 3) * s, Math.min(1, height * 3), 1);
        splash.position.y = 0.34;
        splash.rotation.y = a * 2;
        splash.scale.set(u * 1.25, 0.84 * height, u * 1.25);
      }
    } else {
      g.position.y += 0.46 * p.size - 0.6;
      for (let j = 0; j < 2; j++) {
        c[j + 2].rotation.y = t * (j ? 1.43 : -1.03);
        c[j + 2].position.y = 0.103 * Math.sin(3 * t + j * Math.PI);
      }
    }
    return;
  }

  const { unit: u, offset } = item.car, x = offset.x + u.x, z = offset.z + u.z;
  const a = Math.sin(u.yaw), b = Math.cos(u.yaw);
  if (name === 'rabbits') {
    // Each bunny follows the previous one, so the train curls around bends.
    let tx = x - 3.16 * a, tz = z - 3.16 * b;
    c.forEach((rabbit, j) => {
      const pos = rabbit.position;
      if (t <= dt || Math.hypot(pos.x - tx, pos.z - tz) > 12) pos.set(tx - 1.46 * a, 0, tz - 1.46 * b);
      const dx = tx - pos.x, dz = tz - pos.z;
      const follow = Math.max(0, 1 - 1.18 / Math.max(1.18, Math.hypot(dx, dz))) * (1 - Math.exp(-13 * dt));
      pos.x += dx * follow;
      pos.z += dz * follow;
      tx = pos.x;
      tz = pos.z;
      const hop = Math.abs(Math.sin(t * 5 - j * 0.87));
      pos.y = 0.635 * hop;
      rabbit.scale.set(bloom, bloom * (0.78 + 0.22 * hop), bloom);
      rabbit.rotation.y = Math.atan2(dx, dz);
    });
  } else if (name === 'doctor') {
    g.position.set(x - 1.38 * a, 2.48 + 0.27 * Math.abs(Math.sin(t * 4.5)), z - 1.38 * b);
    g.scale.setScalar(1.52 * bloom);
    g.rotation.y = Math.sin(t * 2) * 0.52;
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1;
      c[j + 2].position.set(s * 0.269, -0.105, 0);
      c[j + 2].rotation.z = s * 0.61 + 0.71 * Math.sin(t * 8);
    }
    if (Math.floor(t * 1.5) !== Math.floor((t - dt) * 1.5)) emit('heart', g.position, { count: 3, up: 3.8, speed: 1.1 });
  } else {
    g.rotation.y = u.yaw;
    g.position.set(x, p.position.y - 0.544 * p.size, z);
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1;
      c[j].position.set(s * 0.945, -0.21, 0.04);
      c[j].scale.setScalar(bloom);
      c[j].rotation.z = s * (0.24 + 0.46 * Math.sin(t * 6.7));
    }
    c[2].position.set(0, -0.17, 1.861);
    c[2].rotation.z = t * 15;
    c[2].scale.setScalar(bloom);
  }
}

// Read the actual toys after WorldItems has finished pickup, handoff and
// delivery. No duplicate inventory, input claims or physics bodies.
export function SillyCombos({ items, models }: { items: Item[]; models: RefObject<T.Group | null> }) {
  const art = useMemo(() => new Map<Trick, T.Group>(), []);
  const paint = useMemo(() => new T.MeshLambertMaterial({ vertexColors: true }), []);
  const slots = useMemo(() => [0, 1, 2, 3].map(() => ({
    root: new T.Group(), item: null as Item | null, age: 0, seen: false
  })), []);
  useEffect(() => () => {
    for (const model of art.values()) model.traverse(o => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        if (o.material !== paint) o.material.dispose();
      }
    });
    art.clear();
    paint.dispose();
  }, [art, paint]);
  useGameFrame((_, dt) => {
    if (!dt || !models.current) return;
    for (const s of slots) s.seen = false;
    if (useSettings.getState().surprises) {
      for (let j = 0; j < items.length; j++) {
        const i = items[j], p = i.holder ?? i.car?.unit.riders?.[0] ?? i.car?.unit.driver;
        if (!p || !models.current.children[j]?.visible) continue;
        const s = slots[p.slot];
        if (!s || s.seen || players.get(p.slot) !== p || !playing(p) || hiddenKids.has(p)) continue;
        const name = trick(i, p, s.item === i);
        if (!name) continue;
        if (s.item !== i || s.root.children[0]?.name !== name) {
          if (!art.has(name)) art.set(name, makeTrick(name, paint));
          s.root.clear().add(art.get(name)!.clone());
          s.item = i;
          s.age = 0;
          reveal(name, i);
          markMoment(name, p);
        }
        s.seen = true;
        s.age += dt;
        if (name === 'circus' || name === 'doctor') models.current.children[j].visible = false;
        pose(s.root.children[0] as T.Group, name, i, p, s.age, dt);
      }
    }
    for (const s of slots) {
      s.root.visible = s.seen;
      if (!s.seen) s.item = null;
    }
  }, -0.5);
  return <group name="Gekke combinaties">{slots.map((s, j) => <primitive object={s.root} key={j} />)}</group>;
}
