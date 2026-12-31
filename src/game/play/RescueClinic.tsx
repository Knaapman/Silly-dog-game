import { useEffect, useMemo, useRef } from 'react';
import { Group, Vector3 } from 'three';
import { playGiggle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeCue } from '../noiseCue';
import { LabelSprite } from '../nameplates';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { useWorldOffset } from '../worldspace';
import { Parts, cherry, milk } from '../yard/toys';
import { DeliveryGuide } from './DeliveryGuide';
import { take } from './Interactions';
import { recycle, targets, toys, type Item } from './items';
import { useParkEvent } from './ParkEvents';
import { rescueBear } from './toyArt';

const table = new Vector3(-22, 1.63, 32);
const check = new Vector3(-24.8, 1.3, 32);

function badge() {
  const m = new Parts();
  m.disc(milk, [0, 0, 0], 0.53, 0.12, [Math.PI / 2, 0, 0]);
  m.box(cherry, [0, 0, 0.08], [0.74, 0.24, 0.08], 0.03);
  m.box(cherry, [0, 0, 0.08], [0.24, 0.74, 0.08], 0.03);
  return m.merge();
}

export function RescueClinic() {
  const e = useParkEvent('bear'), offset = useWorldOffset();
  const group = useRef<Group>(null);
  const art = useMemo(() => ({
    hurt: rescueBear(false), well: rescueBear(true), badge: badge(),
    cues: [0, 1, 2, 3].map(() => makeCue())
  }), []);
  const hug = useMemo(() => ({ from: table.clone(), to: table.clone(), last: -1, friends: [] as PlayerRuntime[] }), []);
  useEffect(() => {
    const point = new Vector3(table.x + offset.x, 1, table.z + offset.z);
    const deliver = (item: Item, p: PlayerRuntime) => {
      if (item.kind !== 'rescue' || e.phase !== 'active' || e.step !== 0 || !e.can(p) || p.position.distanceTo(point) > 3.65) return;
      return {
        point,
        apply: () => {
          if (!e.start(p)) return;
          e.step = 1;
          recycle(item, gameClock.time, Infinity);
          emit('heart', point, { count: 6 });
          playXylo(3, point);
        }
      };
    };
    targets.add(deliver);
    return () => {
      targets.delete(deliver);
      art.hurt.dispose();
      art.well.dispose();
      art.badge.dispose();
      art.cues.forEach((c) => c.map.dispose());
    };
  }, [e, offset, art]);

  function goal(p: PlayerRuntime) {
    if (e.step > 0) return e.step === 1 ? check : table;
    for (const i of toys) if (i.kind === 'rescue' && !i.ready) {
      if (i.holder || (i.car && vehicleOf.get(p) === i.car.unit)) return table;
      return { x: i.pos.x - offset.x, z: i.pos.z - offset.z };
    }
  }
  useGameFrame((_, dt) => {
    if (!dt || !group.current) return;
    const root = group.current, t = gameClock.time;
    root.visible = e.phase === 'active' || e.phase === 'invited' || e.phase === 'celebrating';
    if (!root.visible) return;
    const [hurt, healed, sign, marker, cues] = root.children;
    hurt.visible = e.phase === 'active' && e.step > 0;
    healed.visible = e.phase === 'celebrating';
    marker.visible = hurt.visible;
    sign.visible = false;
    for (const cue of cues.children) cue.visible = false;
    if (healed.visible) {
      // Jump from the table to each nearby rescuer, pause for a hug, then flip.
      const progress = Math.min(e.age / 3.6, 1) * hug.friends.length;
      const index = Math.floor(progress);
      const child = hug.friends[index];
      if (index !== hug.last) {
        hug.last = index;
        hug.from.copy(hug.to);
        if (child && players.get(child.slot) === child && child.position.distanceTo(table) < 12) {
          hug.to.copy(child.position);
          hug.to.z += 0.55 * child.size;
          hug.to.y += 0.35 * child.size;
        }
      }
      const jump = Math.min(1, (progress - index) * 1.65);
      const flip = Math.min(1, Math.max(0, e.age - 3.6));
      healed.position.lerpVectors(hug.from, hug.to, jump);
      healed.position.y += 1.45 * Math.sin(jump * Math.PI) + 2.4 * Math.sin(flip * Math.PI);
      healed.rotation.set(flip * Math.PI * 2, Math.PI * Math.min(jump, 1 - flip), 0);
      if (child && jump === 1 && (progress - index) - dt * hug.friends.length / 3.6 < 1 / 1.65) {
        emit('heart', healed.position, { count: 8, up: 3 });
        playGiggle(healed.position);
      }
      return;
    }
    if (!hurt.visible) {
      for (const i of toys) if (i.kind === 'rescue' && !i.ready) {
        sign.visible = true;
        if (i.car || i.holder) sign.position.copy(table);
        else sign.position.set(i.pos.x - offset.x, i.pos.y, i.pos.z - offset.z);
        sign.position.y += 1.96 + 0.18 * Math.sin(t * 4);
      }
      return;
    }
    const station = e.step === 1 ? check : table;
    sign.visible = true;
    sign.position.set(station.x, 2.71 + 0.21 * Math.sin(t * 4), station.z);
    hurt.position.copy(table);
    hurt.rotation.z = Math.sin(t * 3) * 0.12;
    marker.position.set(station.x, 0.16, station.z);
    marker.scale.setScalar(1 + Math.sin(t * 5) * 0.12);
    for (const p of players.values()) {
      if (!e.can(p) || !canBoard(p) || p.position.distanceTo(station) > 2.12) continue;
      const cue = cues.children[p.slot];
      sign.visible = false;
      cue.visible = true;
      cue.position.set(station.x, 3.1, station.z);
      cue.layers.set(hintLayer(p.slot));
      art.cues[p.slot].paint(p.source as SourceId, p.slot);
      if (!take(p, 'noise') || !e.start(p)) continue;
      if (e.step === 1) {
        e.step = 2;
        ring(table, { radius: 1.6, color: cherry });
        emit('heart', table, { count: 5 });
        playXylo(5, table);
      } else {
        hug.friends = [...players.values()].filter((q) => e.helpers.has(q.slot) && q.position.distanceTo(table) < 12);
        hug.last = -1;
        hug.to.copy(table);
        e.finish();
        burstConfetti(table, 28, 4);
        playXylo(7, table);
      }
      break;
    }
  }, -3);
  return (
    <>
      <group ref={group} visible={false} name="Knuffelredding">
        <mesh geometry={art.hurt}><meshLambertMaterial vertexColors /></mesh>
        <mesh geometry={art.well}><meshLambertMaterial vertexColors /></mesh>
        <mesh geometry={art.badge}><meshBasicMaterial vertexColors /></mesh>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.93, 1.19, 24]} />
          <meshBasicMaterial color="#ffec62" />
        </mesh>
        <group>
          {art.cues.map((cue, i) => (
            <LabelSprite key={i} visible={false} scale={1.2}>
              <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
            </LabelSprite>
          ))}
        </group>
      </group>
      <DeliveryGuide name="bear" goal={goal} />
    </>
  );
}
