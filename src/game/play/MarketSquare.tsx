import { useEffect, useMemo, useRef } from 'react';
import { Group, Vector3, Mesh, MeshLambertMaterial } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard } from '../runtime';
import { emit, burstConfetti, ring } from '../fx';
import { playGiggle, playSplash, playXylo } from '../audio';
import { hintLayer } from '../views';
import { useWorldOffset } from '../worldspace';
import { makeCue } from '../noiseCue';
import type { SourceId } from '../input';
import { gold, cherry, sky, milk, sea } from '../yard/toys';
import { booth, stalls, tones, uniform } from './shopArt';
import { makeToy } from './toyArt';
import { resident } from './gardenArt';
import { Ambulance } from './Ambulance';
import { RescueClinic } from './RescueClinic';
import { BridgeRepair } from './BridgeRepair';
import { useParkEvent } from './ParkEvents';
import { playing, take } from './Interactions';
import { carried, targets, recycle, center, wagons, type Item, type Wagon, type Use } from './items';
import { pets } from '../world/dino-care';
import { useSeeThrough } from '../world/seeThrough';
import type { PlayerRuntime } from '../runtime';

const street = 32;
const treatments = [-24.8, -22, -19.2];
const destinations = [
  [-14, 21],
  [14, 21]
];
export function MarketSquare({ area }: { area: number }) {
  return area === -1 ? (
    <>
      <Clinics />
      <RescueClinic />
      <Ambulance />
      <Workshop x={22} z={32} />
    </>
  ) : area === -3 ? (
    <>
      <Workshop x={-15} z={29} />
      <BridgeRepair />
    </>
  ) : area === -5 ? (
    <Workshop x={30} z={30} />
  ) : null;
}
function Clinics() {
  const bear = useParkEvent('bear');
  const offset = useWorldOffset(),
    view = useRef<Group>(null);
  const state = useMemo(
    () => ({ served: 0, mail: 0, treated: 0, patient: false, check: 0, bandage: 0, guest: 0, react: [0, 0, 0], wash: 0 }),
    []
  );
  const art = useMemo(
    () => ({
      shops: [0, 1, 2].map(booth),
      bodies: [sea, '#dd8b4e', sky].map(resident),
      hats: [0, 1, 2].map(uniform),
      patient: makeToy('bear'),
      post: [makeToy('square'), makeToy('round')],
      cue: makeCue()
    }),
    []
  );
  useEffect(() => {
    const action = (item: Item, p: PlayerRuntime): Use | undefined => {
      const t = gameClock.time;
      const near = (x: number, z: number, r = 3.45) => Math.hypot(p.position.x - offset.x - x, p.position.z - offset.z - z) < r;
      const spot = (x: number, z: number) => new Vector3(offset.x + x, 1, offset.z + z);
      const finish = (n: number, v: Vector3) => {
        state.react[n] = t + 2;
        burstConfetti(v, 20, 4);
        playGiggle(v);
        recycle(item, t, 3);
      };
      const guest = state.guest % 2 ? -4 : -14;
      if (item.kind === 'apple' || item.kind === 'carrot') {
        if (!near(-9, 32)) return;
        const point = spot(-9, 32);
        return {
          point,
          apply: () => {
            item.kind = 'plate';
            state.react[1] = t + 1.4;
            playXylo(5, point);
            emit('puff', point, { count: 12, up: 3 });
            ring(spot(guest, 28), { color: gold, radius: 1.75 });
          }
        };
      }
      if (item.kind === 'plate' && near(guest, 28)) {
        const point = spot(guest, 28);
        return {
          point,
          apply: () => {
            state.guest++;
            state.served++;
            finish(1, point);
          }
        };
      }
      if (item.kind === 'bear' && near(-22, 32) && !state.patient) {
        const point = spot(-22, 32);
        return {
          point,
          apply: () => {
            state.patient = true;
            state.check = 0;
            state.bandage = 0;
            state.wash = t + 24;
            state.react[0] = t + 2;
            recycle(item, t, 24);
            emit('heart', point, { count: 5 });
          }
        };
      }
      const n = item.kind === 'square' ? 0 : item.kind === 'round' ? 1 : -1;
      if (n < 0) return;
      const [x, z] = destinations[n];
      if (!near(x, z, 3.8)) return;
      const point = spot(x, z);
      return {
        point,
        apply: () => {
          state.mail++;
          finish(2, point);
        }
      };
    };
    targets.add(action);
    return () => {
      targets.delete(action);
      art.cue.map.dispose();
      [...art.shops, ...art.bodies, ...art.hats, art.patient, ...art.post].forEach((g) => g.dispose());
    };
  }, [offset, state, art]);
  useGameFrame((_, dt) => {
    if (!view.current || !dt) return;
    const [shops, locals, guest, patient, cue, mail, band] = view.current.children;
    const t = gameClock.time,
      s = state;
    view.current.userData = { served: s.served, delivered: s.mail, treated: s.treated };
    if (!players.size) {
      view.current.visible = false;
      return;
    }
    view.current.visible = true;
    shops.visible = true;
    cue.visible = false;
    if (t > s.wash) s.patient = false;
    patient.visible = s.patient;
    // Both patients can wait on the same table without replacing one another.
    patient.position.x = bear.phase === 'active' && bear.step > 0 ? -21 : -22;
    band.position.x = patient.position.x;
    patient.position.y = 1.6 + 0.11 * Math.sin(t * 5);
    band.visible = s.patient && s.bandage > t;
    guest.position.x = s.guest % 2 ? -4 : -14;
    guest.position.y = t < s.react[1] ? Math.abs(Math.sin(t * 7)) * 0.55 : 0;
    guest.children[1].visible = [...players.values()].some((p) => carried(p)?.kind === 'plate');
    locals.children.forEach((g, n) => {
      const activity = t < s.react[n];
      const a = t * 0.56 + n * 1.6;
      const x = stalls[n] + (n === 0 ? -2 : n === 1 ? 2 : 0);
      g.position.set(
        x + Math.sin(a) * 1.13,
        0.14 + (activity ? 0.6 * Math.abs(Math.sin(t * 7)) : 0.058 * Math.abs(Math.sin(t * 5))),
        30.49 + Math.cos(a) * 0.64
      );
      g.rotation.y = 0.72 * Math.cos(a);
    });
    for (const p of players.values()) {
      if (!playing(p) || !canBoard(p) || p.position.y > 3.2) continue;
      const { x, z } = p.position;
      const station = treatments.findIndex((dx) => Math.hypot(x - dx, z - 32) < 1.86);
      if (station === -1 && z < 27) continue;
      const pet =
        station === -1
          ? undefined
          : [...pets].find(
              (d) =>
                d.slot === p.slot &&
                d.entry.enabled &&
                d.entry.getBody() &&
                Math.hypot(d.entry.getBody()!.translation().x - offset.x + 22, d.entry.getBody()!.translation().z - offset.z - 32) < 6
            );
      if (station !== -1 && (s.patient || pet)) {
        cue.visible = true;
        cue.position.set(treatments[station], 3, 32);
        art.cue.paint(p.source as SourceId, p.slot);
        cue.layers.set(hintLayer(p.slot));
        if (!take(p, 'noise')) continue;
        const at = pet?.entry.getBody()?.translation();
        const pos = s.patient ? patient.position : at ? new Vector3(at.x - offset.x, at.y + 0.6, at.z - offset.z) : p.position;
        s.react[0] = t + 2;
        if (station === 0) {
          s.check = t + 6;
          ring(pos, { radius: 2, color: cherry });
          playXylo(5, pos);
          emit('heart', pos, { count: 9 });
        }
        if (station === 1) {
          s.bandage = t + 4;
          emit('star', pos, { count: 10 });
          playGiggle(pos);
        }
        if (station === 2) {
          emit('drop', pos, { color: '#83eeff', count: 22, up: 5 });
          playSplash(pos);
        }
        if (station !== 0) {
          s.treated++;
          if (s.check > t) {
            burstConfetti(pos, 22, 4);
            s.check = 0;
          }
        }
      }
      for (const g of locals.children)
        if (g.position.distanceTo(p.position) < 2.1 && take(p, 'noise')) {
          const k = locals.children.indexOf(g);
          s.react[k] = t + 2;
          emit('heart', g.position, { count: 4 });
          playGiggle(p.position);
        }
    }
    mail.children.forEach((g, n) => {
      const wanted = [...players.values()].some((p) => carried(p)?.kind === (n ? 'round' : 'square'));
      g.children[1].position.y = 1.45 + (wanted ? 0.66 * Math.abs(Math.sin(4 * t)) : 0);
    });
  }, -2);
  return (
    <group name="Winkelstraat" ref={view}>
      <group>
        {art.shops.map((a, i) => (
          <mesh key={i} position={[stalls[i], 0, street]} geometry={a}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group>
        {art.bodies.map((b, k) => (
          <group key={k}>
            <mesh geometry={b}>
              <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={art.hats[k]}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <group position={[-14, 0, 28]}>
        <mesh geometry={art.bodies[1]}>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh position-y={2.2}>
          <cylinderGeometry args={[0.68, 0.64, 0.14, 18]} />
          <meshLambertMaterial color={milk} />
        </mesh>
      </group>
      <mesh visible={false} geometry={art.patient} position={[-22, 1.66, 32]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <sprite visible={false} scale={1.18}>
        <spriteMaterial map={art.cue.map} depthTest={false} />
      </sprite>
      <group>
        {destinations.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <mesh position-y={0.53}>
              <cylinderGeometry args={[0.28, 0.42, 1.06, 9]} />
              <meshLambertMaterial color={i ? sky : cherry} />
            </mesh>
            <mesh geometry={art.post[i]} position-y={1.45}>
              <meshLambertMaterial vertexColors />
            </mesh>
          </group>
        ))}
      </group>
      <mesh visible={false} position={[-22, 1.95, 32]}>
        <cylinderGeometry args={[0.46, 0.46, 0.17, 12]} />
        <meshLambertMaterial color={milk} />
      </mesh>
    </group>
  );
}
function Workshop({ x, z }: { x: number; z: number }) {
  const ref = useRef<Group>(null),
    offset = useWorldOffset();
  const building = useRef<Mesh>(null);
  useSeeThrough(building, x, z, 4.5, 0.1);
  const art = useMemo(() => booth(3), []);
  const localParcel = z === 32 ? null : z === 29 ? 'square' : 'round';
  const parcel = useMemo(() => (localParcel ? makeToy(localParcel) : null), [localParcel]);
  const cue = useMemo(() => makeCue(), []);
  useEffect(() => {
    const receive = (item: Item, p: PlayerRuntime) => {
      const point = new Vector3(x + offset.x, 1, z + offset.z);
      if (item.kind !== localParcel || p.position.distanceTo(point) > 4.4) return;
      return {
        point,
        apply: () => {
          burstConfetti(point, 24, 4);
          playGiggle(point);
          recycle(item, gameClock.time, 5);
        }
      };
    };
    targets.add(receive);
    return () => {
      targets.delete(receive);
      parcel?.dispose();
      cue.map.dispose();
    };
  }, [offset, x, z, localParcel, parcel, cue]);
  const s = useMemo(() => new Map<Wagon, { color: number; wheels: boolean; flag: boolean; wet: number }>(), []);
  useEffect(
    () => () => {
      art.dispose();
      s.clear();
    },
    [art, s]
  );
  useGameFrame((_, dt) => {
    if (!ref.current || !dt) return;
    const t = gameClock.time;
    const [, fleet, sign] = ref.current.children;
    sign.visible = false;
    fleet.children.forEach((g) => (g.visible = false));
    for (const w of s.keys()) if (!wagons.has(w)) s.delete(w);
    let index = 0;
    for (const w of wagons) {
      if (w.offset.x !== offset.x || w.offset.z !== offset.z) continue;
      const at = center(w);
      at.x -= offset.x;
      at.z -= offset.z;
      const near = Math.abs(at.x - x) < 4.7 && Math.abs(at.z - z) < 4.2;
      if (near) {
        const owner = w.unit.riders?.[0] ?? w.unit.driver;
        const change = s.get(w) ?? { color: 0, wheels: false, flag: false, wet: 0 };
        if (!s.has(w)) {
          s.set(w, change);
          change.wet = t + 1.7;
          playSplash(at);
        }
        if (owner) {
          sign.visible = true;
          cue.paint(owner.source as SourceId, owner.slot);
          sign.layers.set(hintLayer(owner.slot));
          sign.position.set(at.x, 3.54, at.z);
        }
        if (owner && take(owner, 'noise')) {
          const n = Math.max(0, Math.min(3, Math.floor((at.x - x + 4) / 2)));
          if (n === 0) change.wet = t + 2;
          if (n === 1) change.color = (change.color + 1) % tones.length;
          if (n === 2) change.wheels = !change.wheels;
          if (n === 3) change.flag = !change.flag;
          ring(at, { radius: 2, color: tones[change.color] });
          playXylo(n + 1, at);
        }
      }
      const change = s.get(w);
      if (!change) continue;
      const g = fleet.children[index++];
      if (!g) continue;
      g.visible = true;
      g.position.copy(at);
      g.rotation.y = w.unit.yaw;
      const [trim, flag, l, r] = g.children;
      (trim as Mesh<never, MeshLambertMaterial>).material.color.set(tones[change.color]);
      flag.visible = change.flag;
      l.visible = r.visible = change.wheels;
      if (change.wet > t) emit('drop', at, { count: 2, up: 4, color: '#73faff' });
    }
  }, -2.2);
  return (
    <group ref={ref} name="Wasstraat">
      <mesh ref={building} position={[x, 0, z]} geometry={art}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group>
        {[0, 1, 2].map((j) => (
          <group key={j} visible={false}>
            <mesh position={[0, 0, 1.68]}>
              <boxGeometry args={[2.49, 0.28, 0.22]} />
              <meshLambertMaterial />
            </mesh>
            <group position={[1, 0.42, -1]}>
              <mesh>
                <cylinderGeometry args={[0.055, 0.055, 2.1, 7]} />
                <meshLambertMaterial color={milk} />
              </mesh>
              <mesh position={[0.27, 1, 0]}>
                <boxGeometry args={[0.61, 0.46, 0.07]} />
                <meshLambertMaterial color={gold} />
              </mesh>
            </group>
            {[-1, 1].map((d) => (
              <mesh key={d} position={[d * 1.31, -0.49, 0]} rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.71, 0.71, 0.24, 16]} />
                <meshLambertMaterial color={gold} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      <sprite visible={false} scale={1.15}>
        <spriteMaterial map={cue.map} depthTest={false} />
      </sprite>
      {parcel && (
        <mesh geometry={parcel} position={[x + 2.42, 2.4, z]}>
          <meshLambertMaterial vertexColors />
        </mesh>
      )}
    </group>
  );
}
