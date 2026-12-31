import { useEffect, useMemo, useRef } from 'react';
import { Group, Vector3 } from 'three';
import { playClack, playHonk, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit } from '../fx';
import type { SourceId } from '../input';
import { makeCue } from '../noiseCue';
import { LabelSprite } from '../nameplates';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { useWorldOffset } from '../worldspace';
import { Parts, amber, cherry, gold, ink, milk, sea, shades, sky } from '../yard/toys';
import { DeliveryGuide } from './DeliveryGuide';
import { take } from './Interactions';
import { recycle, targets, toys, type Item } from './items';
import { useParkEvent } from './ParkEvents';
import { places } from './park-rounds';
import { makeToy } from './toyArt';

const crossing = new Vector3(places.bridge.x, 0, places.bridge.z);
const waiting = -4.46;
function scenery() {
  const banks = new Parts(), span = new Parts(), lights = new Parts(), car = new Parts();
  // A low plank crossing over a shallow ford. The existing flat road underneath
  // supports wheels and feet even when a family switches off the surprises.
  banks.oval(sky, [0, 0.045, 0], [3.51, 0.024, 4.65], 24);
  for (const d of [-1, 1]) {
    banks.box('#e59140', [3.1 * d, 0.05, 0], [1.01, 0.1, 4.41], 0.05);
    banks.box(milk, [3.1 * d, 0.11, 0], [0.26, 0.025, 3.9]);
    banks.rod(ink, [-2.7, 0.75, d * 2.26], [2.7, 0.75, d * 2.26], 0.07);
    for (const x of [-2.69, 0, 2.69]) {
      banks.disc(sea, [x, 0.51, d * 2.26], 0.16, 1.02);
      banks.disc(milk, [x, 1.04, d * 2.26], 0.19, 0.12);
      banks.oval('#91e5ff', [x * 0.65, 0.076, d * 3.17], [0.51, 0.018, 0.09]);
    }
    for (let i = 0; i < 9; i++) lights.oval(shades[i % shades.length], [(i - 4) * 0.675, 0.76, 2.26 * d], [0.17, 0.18, 0.17]);
  }
  for (let i = -1; i <= 1; i++) {
    span.box(i ? gold : amber, [i * 0.86, 0, 0], [0.835, 0.095, 4.34], 0.045);
    for (const d of [-1, 1]) span.disc(ink, [i * 0.86, 0.045, d * 1.8], 0.078, 0.024);
  }
  car.box(cherry, [0, 0.6, 0], [1.38, 0.82, 2.01], 0.23);
  car.box('#9ee7ff', [0, 1.09, 0.22], [1.19, 0.5, 1.03], 0.17);
  car.box(milk, [0, 1.37, 0.22], [1.24, 0.14, 1.13], 0.07);
  car.disc(gold, [0, 1.56, 0.22], 0.2, 0.26);
  car.smile(0.65, 1.01, 0.78);
  for (const x of [-0.67, 0.67]) for (const z of [-0.6, 0.6]) {
    car.disc(ink, [x, 0.32, z], 0.33, 0.25, [0, 0, Math.PI / 2]);
    car.disc(milk, [x * 1.18, 0.32, z], 0.16, 0.05, [0, 0, Math.PI / 2]);
  }
  return { banks: banks.merge(), span: span.merge(), lights: lights.merge(), car: car.merge(), block: makeToy('block') };
}

export function BridgeRepair() {
  const e = useParkEvent('bridge'), offset = useWorldOffset();
  const root = useRef<Group>(null);
  const art = useMemo(scenery, []);
  const cues = useMemo(() => [0, 1, 2, 3].map(() => makeCue()), []);
  useEffect(() => {
    const receive = (item: Item, p: PlayerRuntime) => {
      if (item.kind !== 'block' || (e.phase !== 'invited' && e.phase !== 'active') || !e.can(p)) return;
      const x = crossing.x + offset.x, z = crossing.z + offset.z;
      if (Math.hypot(p.position.x - x, p.position.z - z) > 4.16) return;
      const point = new Vector3(x + (e.step ? 1.3 : -1.3), 0.5, z);
      return {
        point,
        apply: () => {
          if (!e.start(p)) return;
          recycle(item, gameClock.time, 3);
          e.step++;
          playClack(point);
          emit('star', point, { count: 10, up: 4, color: gold });
          if (e.step === 2) {
            e.finish();
            playHonk(point);
            burstConfetti(point, 30, 5);
          }
        }
      };
    };
    targets.add(receive);
    return () => {
      targets.delete(receive);
      Object.values(art).forEach((geo) => geo.dispose());
      cues.forEach((c) => c.map.dispose());
    };
  }, [e, offset, art, cues]);

  function goal(p: PlayerRuntime) {
    let best = Infinity, next: { x: number; z: number } | undefined;
    for (const i of toys) {
      if (i.kind !== 'block' || i.ready) continue;
      if (i.holder === p || (i.car && vehicleOf.get(p) === i.car.unit)) return crossing;
      if (i.holder || i.car) continue;
      const x = i.pos.x - offset.x, z = i.pos.z - offset.z;
      const d = Math.hypot(x - p.position.x, z - p.position.z);
      if (d < best) {
        best = d;
        next = { x, z };
      }
    }
    return next;
  }

  useGameFrame((_, dt) => {
    if (!dt || !root.current) return;
    const group = root.current;
    const open = e.phase === 'invited' || e.phase === 'active';
    const built = e.step === 2;
    group.visible = open || built;
    if (!group.visible) return;
    const [, sections, lamps, truck, block, buttons] = group.children;
    const t = gameClock.time;
    sections.children.forEach((node, i) => {
      const [deck, ghost] = node.children;
      deck.visible = built || e.step > i;
      ghost.visible = !deck.visible;
      ghost.position.y = 0.18 + Math.sin(t * 3 + i) * 0.13;
    });
    lamps.visible = built;
    lamps.scale.y = 1 + 0.1 * Math.sin(t * 6);
    const crossingNow = e.phase === 'celebrating';
    truck.visible = open || crossingNow;
    truck.position.x = crossingNow ? waiting * (1 - 2 * Math.min(1, e.age / 3.8)) : waiting;
    truck.position.y = crossingNow ? 0.11 + 0.035 * Math.sin(t * 15) : 0.025;
    truck.rotation.z = crossingNow ? 0.08 * Math.sin(t * 8) : 0;
    block.visible = open;
    block.position.y = 2.58 + 0.24 * Math.sin(t * 4);
    buttons.children.forEach((b) => (b.visible = false));
    if (!open) return;
    // Calling beside the stranded vehicle asks it for directions. A child
    // already carrying a block can also deliver immediately without calling.
    for (const p of players.values()) {
      if (!e.can(p) || !canBoard(p) || e.helpers.has(p.slot) ||
        Math.hypot(p.position.x - crossing.x - waiting, p.position.z - crossing.z) > 2.5) continue;
      const cue = buttons.children[p.slot];
      cue.visible = true;
      cue.layers.set(hintLayer(p.slot));
      cues[p.slot].paint(p.source as SourceId, p.slot);
      if (take(p, 'noise') && e.start(p)) playXylo(3, p.position);
    }
  }, -3);
  return (
    <>
      <group ref={root} position={crossing} visible={false} name="Hulpbrug">
        <mesh geometry={art.banks}><meshLambertMaterial vertexColors /></mesh>
        <group>
          {[-1.3, 1.3].map((x) => (
            <group key={x} position={[x, 0.09, 0]}>
              <mesh geometry={art.span}><meshLambertMaterial vertexColors /></mesh>
              <mesh geometry={art.span}><meshBasicMaterial transparent opacity={0.43} color="#fff4bc" depthWrite={false} /></mesh>
            </group>
          ))}
        </group>
        <mesh geometry={art.lights}><meshBasicMaterial vertexColors /></mesh>
        <mesh geometry={art.car} rotation-y={Math.PI / 2}><meshLambertMaterial vertexColors /></mesh>
        <mesh geometry={art.block} position-x={waiting}><meshLambertMaterial vertexColors /></mesh>
        <group>{cues.map((cue, i) => (
          <LabelSprite key={i} visible={false} position={[waiting, 3.8, 0]} scale={1.18}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} />
          </LabelSprite>
        ))}</group>
      </group>
      <DeliveryGuide name="bridge" goal={goal} />
    </>
  );
}
