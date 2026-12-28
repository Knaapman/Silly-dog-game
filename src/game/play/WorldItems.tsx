import { useEffect, useMemo, useRef } from 'react';
import { BallCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, vehicleOf, canBoard, type PlayerRuntime, debugInfo } from '../runtime';
import { district, location, useWorldOffset } from '../worldspace';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { makeCue } from '../noiseCue';
import { simpleControls } from '../assist';
import { type SourceId } from '../input';
import { playPop, playXylo } from '../audio';
import { emit, ring } from '../fx';
import { inPond } from '../village/talent-ground';
import { hungryNear } from '../world/dino-care';
import { groundPiece, lotTarget, changeLot, plots, useLot } from '../yard/lot';
import { hiddenKids } from './hidden';
import { racing, sprintInvitation } from './busy';
import { controls, playing, grab } from './Interactions';
import {
  toys,
  carried,
  bay,
  center,
  launch,
  load,
  nearestItem,
  recycle,
  targets,
  toy,
  wagons,
  type Carrier,
  type Item,
  type Kind,
  type Wagon,
  type Use
} from './items';
import { makeToy, trailer } from './toyArt';
import { SillyCombos } from './SillyCombos';
import { useParkEvent } from './ParkEvents';
import { places as parkPlaces, type ParkRound } from './park-rounds';

const places: [number, number, number, Kind][] = [
  [-1, -9, 36, 'apple'],
  [-1, -12, 36, 'carrot'],
  [-1, -22, 36, 'bear'],
  [-1, 7, 34, 'square'],
  [-1, 11, 34, 'round'],
  [-3, -22, 21, 'square'],
  [-5, 24, 26, 'round'],
  [-1, 6, -6, 'apple'],
  [-1, 6, -8, 'apple'],
  [-1, 7.3, -9, 'apple'],
  [-1, -10, 11, 'bucket'],
  [-1, 13, 5, 'balloon'],
  [-1, 16, 6, 'ball'],
  [-1, -6, -19, 'bear'],
  [-1, 9, -18, 'carrot'],
  [-3, -24, 8, 'block'],
  [-3, -24, 11, 'block'],
  [-3, -21, 8, 'block'],
  [-3, 8, 2, 'balloon'],
  [-4, -10, -14, 'apple'],
  [-4, -14, -14, 'apple'],
  [-4, -18, -14, 'apple'],
  [-4, 5, 4, 'carrot'],
  [-5, 6, -4, 'carrot'],
  [-5, 9, -4, 'carrot'],
  [-5, 13, -4, 'apple'],
  [-5, 17, -14, 'apple'],
  [-5, 32, -20, 'apple'],
  [-6, -6, 5, 'snow'],
  [-6, -10, 5, 'snow'],
  [-7, 5, -4, 'bucket'],
  [-7, 9, -3, 'ball'],
  [-8, -2, 11, 'balloon'],
  [-8, -11, 3, 'bear'],
  [-9, 7, 5, 'balloon'],
  // Pockets restore by index. The patient's slot stays fixed between invitations.
  [parkPlaces.bear.id, parkPlaces.bear.x, parkPlaces.bear.z, 'rescue'],
  // Keep the original indexes. These groceries go through the same kitchen,
  // delivery, and carry interactions as fruit picked elsewhere in the park.
  [-1, -25.4, 41, 'apple'],
  [-1, -23, 41, 'carrot'],
  [-1, -20.6, 41, 'apple']
];
const forward = (p: PlayerRuntime) => new T.Vector3(Math.sin(p.facing), 0, Math.cos(p.facing));
export function useCargo(unit: Carrier, id: string, capacity: number, rear: number) {
  const offset = useWorldOffset();
  useEffect(() => {
    const wagon = { unit, id, capacity, rear, offset };
    wagons.add(wagon);
    return () => {
      wagons.delete(wagon);
      for (const i of toys) if (i.car === wagon) recycle(i, gameClock.time, 1);
    };
  }, [unit, id, capacity, rear, offset]);
}
function aboard(p: PlayerRuntime) {
  for (const w of wagons) if (vehicleOf.get(p) === w.unit) return w;
}
function closest(pos: T.Vector3) {
  let best: Wagon | undefined,
    r = 3.45;
  for (const w of wagons) {
    const d = Math.min(center(w).distanceTo(pos), bay(w, 1).distanceTo(pos));
    if (d < r) {
      best = w;
      r = d;
    }
  }
  return best;
}
function feed(i: Item, p: PlayerRuntime, t: number): Use | undefined {
  if (i.kind !== 'apple' && i.kind !== 'carrot') return;
  const pet = hungryNear(p.slot, p.position, t);
  const body = pet?.entry.getBody();
  if (!pet || !body) return;
  const q = body.translation(),
    point = new T.Vector3(q.x, q.y + 1, q.z);
  if (point.distanceTo(p.position) > 5.25) return;
  return {
    point,
    apply: () => {
      pet.eating = t + 0.35;
      pet.friend.fed++;
      recycle(i, t);
      emit('heart', point, { count: 9, up: 3 });
      playXylo(pet.friend.fed * 2, point);
    }
  };
}
function destination(i: Item, p: PlayerRuntime, anchor: number, t: number, w?: Wagon): Use | undefined {
  for (const action of targets) {
    const result = action(i, p);
    if (result) return result;
  }
  const snack = feed(i, p, t);
  if (snack) return snack;
  const a = district(anchor, -3);
  if (i.kind === 'block') {
    const u = w?.unit;
    const j = lotTarget(u?.x ?? p.position.x - a.x, u?.z ?? p.position.z - a.z, u?.yaw ?? p.facing, !!u);
    if (j >= 0 && (!w || (w.offset.x === a.x && w.offset.z === a.z))) {
      const tile = plots[j],
        point = new T.Vector3(a.x + tile.x, 0.6 + 1.08 * useLot.getState().cells[j].length, a.z + tile.z);
      const occupied =
        [...players.values()].some((q) => Math.abs(q.position.x - point.x) < 1.7 && Math.abs(q.position.z - point.z) < 1.7) ||
        [...wagons].some((v) => {
          const c = center(v);
          return Math.abs(c.x - point.x) < 2.4 && Math.abs(c.z - point.z) < 2.4;
        });
      if (!occupied)
        return {
          point,
          apply: () => {
            if (changeLot(j, 2)) recycle(i, t);
          }
        };
    }
  }
  if (!w) {
    const car = closest(p.position);
    if (car)
      return {
        point: bay(car, 1),
        apply: () => {
          if (!load(i, car)) ring(i.pos, { color: '#ff6745', radius: 1.6 });
        }
      };
  }
  if (i.kind === 'balloon') {
    const light = nearestItem(i.pos, 2.7, (a) => a.kind !== 'snow' && a.kind !== 'balloon' && a.kind !== 'rescue');
    if (light)
      return {
        point: light.pos,
        apply: () => {
          i.tied = light;
          i.holder = null;
          i.car = null;
          i.flight = t + 8;
          light.moving = true;
          light.velocity.set(0, 3, 0);
          light.last = t;
        }
      };
  }
  if (i.kind === 'bucket' && i.full) {
    const point = p.position.clone().addScaledVector(forward(p), 2.6);
    return {
      point,
      apply: () => {
        i.full = false;
        emit('drop', point, { color: '#5df4ff', count: 22, up: 4 });
        water(point, t);
      }
    };
  }
}
export const showers = new Set<(point: T.Vector3, t: number) => void>();
export function water(pos: T.Vector3, t: number) {
  for (const fn of showers) fn(pos, t);
}
function grip(p: PlayerRuntime, i: Item, t: number) {
  i.holder = p;
  i.car = null;
  i.by = p.slot;
  i.moving = false;
  i.flight = 0;
  i.last = t;
  playPop(i.pos);
}
function interact(p: PlayerRuntime, anchor: number, t: number, mark: T.Group, cue: ReturnType<typeof makeCue>, bear: ParkRound) {
  mark.visible = false;
  if (!playing(p) || hiddenKids.has(p)) return;
  const w = aboard(p),
    hand = carried(p);
  if (hand && w) {
    if (!load(hand, w)) launch(hand, p, 0, 0, t);
    return;
  }
  if (!w && !canBoard(p)) {
    if (hand && vehicleOf.has(p)) {
      const delivery = destination(hand, p, anchor, t);
      if (delivery) {
        mark.visible = true;
        const [ghost, button] = mark.children;
        ghost.position.copy(delivery.point);
        button.position.copy(delivery.point);
        button.position.y += 1.5;
        for (const o of mark.children) o.layers.set(hintLayer(p.slot));
        cue.paint(p.source as SourceId, p.slot, !simpleControls(p.slot));
        if (grab(p)) delivery.apply();
      }
    }
    return;
  }
  const f = controls(p),
    aim = forward(p);
  // Keep the grab key available but don't offer a second button or
  // intercept the shared call key at a star or during its activity.
  if ((racing.has(p) || sprintInvitation.has(p)) && !f.pressed.lick) return;
  if (w) {
    const control = w.unit.riders?.[1] ?? w.unit.driver ?? w.unit.riders?.[0];
    if (p !== control) return;
    if (Math.hypot(f.x, f.z) > 0.15) aim.set(f.x, 0, f.z).normalize();
  }
  const seat = w ? center(w) : p.position;
  const available = nearestItem(seat.clone().addScaledVector(aim, w ? 0 : 0.85), w ? 3.6 : 2.33,
    (item) => item.kind !== 'rescue' || bear.can(p));
  const cargo = w ? [...toys].filter((i) => i.car === w).sort((a, b) => a.index - b.index) : [];
  // A parcel at the back may match this address even if the front one doesn't.
  const held = hand ?? cargo.find((i) => [...targets].some((action) => action(i, p))) ?? cargo[0];
  const pickup = available && (!w || cargo.length < w.capacity) && !hand && !(held && [...targets].some((action) => action(held, p)));
  if (!held && !pickup) return;
  const dest = held && destination(held, p, anchor, t, w);
  const point = pickup ? available!.pos : (dest?.point ?? seat.clone().addScaledVector(aim, w ? 4 : 2.2));
  mark.visible = true;
  const [ghost, button] = mark.children as [T.Mesh, T.Sprite];
  ghost.position.copy(point);
  ghost.position.y = Math.max(0.16, point.y - 0.32);
  ghost.layers.set(hintLayer(p.slot));
  button.layers.set(hintLayer(p.slot));
  button.position.copy(point);
  button.position.y += 1.2;
  cue.paint(p.source as SourceId, p.slot, !simpleControls(p.slot));
  if (!grab(p)) return;
  if (pickup) {
    if (available!.kind === 'rescue' && !bear.start(p)) return;
    if (w) load(available!, w);
    else grip(p, available!, t);
  } else if (held) {
    if (dest) dest.apply();
    else {
      held.pos.copy(seat).addScaledVector(aim, w ? 2.45 : 1.2);
      held.pos.y += 1.2;
      const throwFar = Math.hypot(f.x, f.z) > 0.17;
      launch(held, p, aim.x, aim.z, t, throwFar ? 11 : 1.3);
      if (!throwFar) held.velocity.y = 1;
    }
  }
  ring(point, { color: '#82ffce', radius: 1.3 });
}
export type Pockets = Map<number, { joined: number; item: number; kind: Kind; full: boolean; size: number }>;
export function WorldItems({ anchor, pockets }: { anchor: number; pockets: Pockets }) {
  const bear = useParkEvent('bear');
  const restore = useRef(true);
  const items = useMemo(
    () =>
      places.map(([id, x, z, k]) => {
        const a = district(anchor, id);
        return toy(k, new T.Vector3(x + a.x, 0.52, z + a.z));
      }),
    [anchor]
  );
  const cues = useMemo(() => [0, 1, 2, 3].map(() => makeCue()), []);
  const patient = items.find((i) => i.original === 'rescue')!;
  const hints = useRef<T.Group>(null),
    trailers = useRef<T.Group>(null);
  const bodies = useRef<(RapierRigidBody | null)[]>([]),
    meshes = useRef<T.Group>(null);
  const shapes = useMemo(
    () =>
      new Map(
        items
          .map((i) => i.kind)
          .concat('plate')
          .filter((k, i, a) => a.indexOf(k) === i)
          .map((k) => [k, makeToy(k)])
      ),
    [items]
  );
  const racks = useMemo(() => [3, 4, 6].map(trailer), []);
  useEffect(() => {
    for (const i of items) toys.add(i);
    debugInfo.playItems = items;
    return () => {
      for (const i of items) toys.delete(i);
      delete debugInfo.playItems;
      cues.forEach((c) => c.map.dispose());
      shapes.forEach((g) => g.dispose());
      racks.forEach((g) => g.dispose());
    };
  }, [items, cues, shapes, racks]);
  useGameFrame((_, dt) => {
    if (!dt || !hints.current || !trailers.current || !meshes.current) return;
    const t = gameClock.time;
    for (const h of hints.current.children) h.visible = false;
    const active = [...players.values()].filter(playing);
    if (restore.current && active.length) {
      for (const [slot, memory] of pockets) {
        const p = players.get(slot),
          i = items[memory.item];
        if (p && i && useGame.getState().players.some((child) => child.slot === slot && child.joinedAt === memory.joined)) {
          i.holder = p;
          i.kind = memory.kind;
          i.full = memory.full;
          i.size = memory.size;
        }
      }
      restore.current = false;
    }
    if (!restore.current) pockets.clear();
    // Let the clinic render its patient after delivery. Don't leave a second
    // bear in a trailer or a child's hand when surprises are turned off.
    const available = bear.phase === 'invited' || (bear.phase === 'active' && bear.step === 0);
    if (!available && patient.ready !== Infinity) recycle(patient, t, Infinity);
    if (available && patient.ready === Infinity) patient.ready = 0;
    if (patient.holder && location(anchor, patient.holder.position).id !== -1) recycle(patient, t, 1);
    if (patient.car && !patient.car.unit.riders?.length && !active.some((p) => p.position.distanceTo(patient.pos) < 9)) recycle(patient, t, 1);
    for (const p of active) interact(p, anchor, t, hints.current.children[p.slot] as T.Group, cues[p.slot], bear);
    const vehicles = Array.from(wagons);
    trailers.current.children.forEach((obj, n) => {
      const w = vehicles[n];
      obj.visible = !!w;
      if (!w) return;
      (obj as T.Mesh).geometry = racks[w.capacity === 3 ? 0 : w.capacity === 4 ? 1 : 2];
      obj.position.copy(bay(w, 1));
      obj.position.y -= 0.4;
      if (w.capacity > 3) obj.position.addScaledVector(new T.Vector3(Math.sin(w.unit.yaw), 0, Math.cos(w.unit.yaw)), -0.325);
      obj.rotation.y = w.unit.yaw;
    });
    items.forEach((i, j) => {
      const b = bodies.current[j],
        m = meshes.current!.children[j];
      if (!b) return;
      if (i.ready && t >= i.ready) i.ready = 0;
      if (i.holder && !active.includes(i.holder)) recycle(i, t, 1);
      const p = i.holder;
      if (p) {
        const child = useGame.getState().players.find((child) => child.slot === p.slot);
        if (child) pockets.set(p.slot, { joined: child.joinedAt, item: j, kind: i.kind, full: i.full, size: i.size });
        i.pos.copy(p.position).addScaledVector(forward(p), 1.08);
        i.pos.y += 0.86;
        if (i.kind === 'snow' && vehicleOf.has(p)) i.pos.y += 0.46;
        if (i.kind === 'bucket') {
          const here = location(anchor, p.position);
          if ((here.id === -1 && inPond(here.x, here.z)) || p.swimming || (here.id === -7 && here.z > 8)) i.full = true;
        }
      } else if (i.car) i.pos.copy(bay(i.car, i.index));
      else if (i.tied) {
        if (t >= i.flight || i.tied.ready || i.tied.car || i.tied.holder) recycle(i, t, 2);
        else {
          i.pos.copy(i.tied.pos);
          i.pos.y += 1.05;
        }
      }
      if (
        i.kind === 'balloon' &&
        !i.ready &&
        !i.holder &&
        !i.car &&
        active.some((q) => q.position.distanceTo(i.pos) < 1.75 && q.velocity.y > 3)
      ) {
        emit('star', i.pos, { count: 22, up: 5 });
        playPop(i.pos);
        recycle(i, t, 2.4);
      }
      const close = active.some((k) => k.position.distanceToSquared(i.pos) < 32 * 32);
      if (i.moving && !i.ready) {
        if (!b.isEnabled()) {
          b.setEnabled(true);
          b.setTranslation(i.pos, true);
          b.setLinvel(i.velocity, true);
          b.setAngvel({ x: i.velocity.z, y: 0, z: -i.velocity.x }, true);
        }
        const pos = b.translation();
        i.pos.set(pos.x, pos.y, pos.z);
        const v = b.linvel();
        if (i.kind === 'ball' && i.pos.y < 1.13) {
          const a = location(anchor, i.pos),
            k = a.id === -3 ? groundPiece(a.x, a.z) : -1;
          if ((k === 1 || k === 2) && v.y <= 0) b.setLinvel({ x: v.x, y: 11, z: v.z }, true);
          if (k === 6) b.setLinvel({ x: v.x, y: 3, z: -12 }, true);
        }
        if (i.kind === 'balloon' && t < i.flight) b.setLinvel({ x: v.x, y: 3, z: v.z }, true);
        if (i.kind === 'snow') i.size = Math.min(2.2, i.size + Math.hypot(v.x, v.z) * dt * 0.045);
        if (items.some((a) => a.tied === i)) b.setLinvel({ x: v.x, y: Math.min(3, 5 - pos.y), z: v.z }, true);
        if (t - i.last > (i === patient ? 7 : 30) || i.pos.y < -3 || !close || i.pos.y > 18) recycle(i, t, 1);
      } else if (!p && !i.car && !i.tied && !i.ready && close) {
        const kicker = active.find((q) => q.position.distanceToSquared(i.pos) < 1.36 && Math.hypot(q.velocity.x, q.velocity.z) > 2);
        if (kicker && (i.kind === 'ball' || i.kind === 'snow')) {
          launch(i, kicker, Math.sin(kicker.facing), Math.cos(kicker.facing), t, 6);
          i.velocity.y = 2;
        }
      }
      if (!i.moving && b.isEnabled()) b.setEnabled(false);
      m.visible = !i.ready && close && !(p && hiddenKids.has(p));
      if (!m.visible) return;
      (m.children[0] as T.Mesh).geometry = shapes.get(i.kind)!;
      m.position.copy(i.pos);
      if (i.kind === 'balloon' && i.car) m.position.y += 1.36 + 0.13 * Math.sin(t * 4);
      m.rotation.y = p?.facing ?? i.car?.unit.yaw ?? 0;
      if (i.moving && ['ball', 'block', 'snow'].includes(i.kind)) m.quaternion.copy(b.rotation());
      if (!p && !i.car && !i.moving && !i.tied) m.position.y += 0.08 * Math.sin(3 * t + j);
      m.scale.setScalar(i.car ? 0.65 : i.size);
      m.children[1].visible = i.full;
    });
  }, -4);
  return (
    <>
      <group ref={meshes} name="Speelgoed">
        {items.map((i, j) => (
          <group key={j} visible={false}>
            <mesh geometry={shapes.get(i.kind)}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh visible={false} position-y={0.36}>
              <cylinderGeometry args={[0.36, 0.36, 0.06, 12]} />
              <meshBasicMaterial color="#6fffff" />
            </mesh>
          </group>
        ))}
      </group>
      <SillyCombos items={items} models={meshes} />
      {items.map((i, j) => (
        <RigidBody
          key={j}
          ref={(b) => {
            bodies.current[j] = b;
          }}
          colliders={false}
          position={i.home}
          ccd
        >
          <BallCollider args={[0.4]} restitution={i.kind === 'ball' ? 0.83 : 0.26} density={0.5} />
        </RigidBody>
      ))}
      <group ref={trailers}>
        {[0, 1, 2, 3, 4].map((j) => (
          <mesh key={j} visible={false} geometry={racks[0]}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={hints}>
        {cues.map((cue, j) => (
          <group key={j} visible={false}>
            <mesh rotation-x={-Math.PI / 2}>
              <ringGeometry args={[0.48, 0.61, 20]} />
              <meshBasicMaterial color="#94ffbf" transparent opacity={0.72} />
            </mesh>
            <sprite scale={0.87}>
              <spriteMaterial map={cue.map} depthTest={false} toneMapped={false} />
            </sprite>
          </group>
        ))}
      </group>
    </>
  );
}
