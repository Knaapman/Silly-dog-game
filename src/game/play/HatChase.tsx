import { useEffect, useMemo, useRef } from 'react';
import { Group, Object3D, Vector3 } from 'three';
import { assistance, simpleControls } from '../assist';
import { playGiggle, playSneeze, playWhoosh, SNEEZE_AT } from '../audio';
import { gameClock } from '../clock';
import { emit, ring } from '../fx';
import type { SourceId } from '../input';
import { arrow } from '../lands/farm-country';
import { makeCue } from '../noiseCue';
import { SPECIES_SPECS } from '../player/bodies';
import { MODEL_SCALE, RADIUS } from '../player/constants';
import { canBoard, players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { hintLayer } from '../views';
import { gold } from '../yard/toys';
import { grab, playing } from './Interactions';
import { carried } from './items';
import { useParkEvent } from './ParkEvents';
import { places } from './park-rounds';

const stops = [new Vector3(places.hat.x, 0.3, places.hat.z), new Vector3(-10, 0.3, 1), new Vector3(-6, 0.3, 6.2)];
const crossing = new Vector3(-10, 0, 5.2);
const leaves = ['#7abd39', '#ffd050', '#e87928'];

function guide(trail: Object3D, p: PlayerRuntime, target: Vector3) {
  const marker = trail.children[p.slot];
  const angle = Math.atan2(target.x - p.position.x, target.z - p.position.z);
  const length = 2.3 + 0.28 * Math.sin(gameClock.time * 5);
  marker.visible = true;
  marker.layers.set(hintLayer(p.slot));
  marker.rotation.y = angle;
  marker.position.set(p.position.x + length * Math.sin(angle), 0.22, p.position.z + length * Math.cos(angle));
}

// Use the very same hat as the six-second loan. The director keeps the last
// landing across district changes, while the flying hat and its rider are local.
export function useHatChase() {
  const event = useParkEvent('hat');
  const markers = useRef<Group>(null);
  const cues = useMemo(() => Array.from({ length: 4 }, makeCue), []);
  const pointer = useMemo(arrow, []);
  useEffect(() => () => {
    cues.forEach(c => c.map.dispose());
    pointer.dispose();
  }, [cues, pointer]);
  const s = useMemo(() => ({
    stop: -1, launch: 0, from: new Vector3(), wearer: null as PlayerRuntime | null, sneezed: false
  }), []);

  function animate(cap: Object3D, opa: Object3D, borrowed: boolean) {
    const root = markers.current;
    if (!root) return;
    const [halo, trail, buttons] = root.children;
    halo.visible = buttons.visible = false;
    for (const arrow of trail.children) arrow.visible = false;
    for (const prompt of buttons.children) prompt.visible = false;
    const t = gameClock.time;
    if (borrowed || event.phase === 'idle' || event.phase === 'cooldown') {
      s.stop = -1;
      s.wearer = null;
      return;
    }

    if (event.phase === 'celebrating') {
      const age = event.age - SNEEZE_AT;
      const bounce = age < 0 ? 0 : Math.sin(Math.min(1, age / 0.87) * Math.PI);
      cap.rotation.z = Math.PI + 0.4 * Math.cos(t * 8) + bounce * Math.PI * 2;
      cap.position.y += 0.3 + 2.45 * bounce;
      if (age >= 0 && !s.sneezed) {
        s.sneezed = true;
        emit('puff', cap.position, { count: 18, color: '#ffffff', dir: [0, -1, 4] });
        for (const p of players.values()) {
          if (!playing(p) || p.position.distanceTo(opa.position) > 11) continue;
          playGiggle(p.position, 0.94 + p.slot * 0.1);
          emit('heart', p.position, { count: 7 });
        }
      }
      return;
    }

    s.sneezed = false;
    if (event.step === 3) {
      const p = s.wearer;
      if (p && players.get(p.slot) === p && playing(p)) {
        const species = useGame.getState().players.find(k => k.slot === p.slot)!.species;
        const { head, hat } = SPECIES_SPECS[species];
        const forward = (head[2] + hat[2]) * MODEL_SCALE * p.size;
        cap.position.copy(p.position);
        cap.position.y += ((head[1] + hat[1]) * MODEL_SCALE - RADIUS) * p.size;
        cap.position.x += forward * Math.sin(p.facing);
        cap.position.z += forward * Math.cos(p.facing);
        if (p.position.distanceTo(opa.position) < 3.45 && event.can(p)) {
          s.wearer = null;
          playSneeze(opa.position);
          event.finish();
          return;
        }
        // Lead the child along the pavement around the low hedge and apple tree.
        const detour = p.position.z > 3.8 && p.position.x > -8.7 && opa.position.x < -12;
        if (event.can(p)) guide(trail, p, detour ? crossing : opa.position);
        const friend = event.trailFor === null ? null : players.get(event.trailFor);
        if (friend && event.can(friend) && friend.position.distanceTo(p.position) > 3) guide(trail, friend, p.position);
        return;
      }
      // Disconnected, left the district or went to sleep. Anybody can pick it up again.
      event.step = 2;
      s.wearer = null;
    }

    const i = event.step;
    const target = stops[i];
    if (s.stop !== i) {
      s.stop = i;
      s.launch = t;
      s.from.copy(i ? stops[i - 1] : cap.position);
      playWhoosh(s.from);
      emit('feather', s.from, { count: 16, color: leaves, dir: [target.x - s.from.x, 1, target.z - s.from.z] });
    }
    const u = Math.min(1, (t - s.launch) / 1.06);
    cap.position.lerpVectors(s.from, target, u);
    cap.position.y += Math.sin(Math.PI * u) * 2.64 + 0.095 * Math.sin(4 * t);
    cap.rotation.z += Math.PI * 2 * u;
    halo.visible = true;
    halo.position.copy(target);
    halo.position.y = 0.095;
    halo.scale.setScalar(1 + 0.14 * Math.sin(t * 5));
    if (u < 1) return;
    for (const p of players.values()) {
      if (!event.can(p) || !canBoard(p)) continue;
      if (p.position.distanceTo(target) > 2.15 + assistance(p.slot)) {
        const detour = i === 2 && p.position.x < -8.7 && p.position.z < 4.7;
        if (event.helpers.has(p.slot) || event.trailFor === p.slot) guide(trail, p, detour ? crossing : target);
        continue;
      }
      if (i === 2) {
        if (carried(p)) continue;
        buttons.visible = true;
        buttons.position.copy(target);
        buttons.position.y = 2.5;
        const prompt = buttons.children[p.slot];
        prompt.visible = true;
        prompt.layers.set(hintLayer(p.slot));
        cues[p.slot].paint(p.source as SourceId, p.slot, !simpleControls(p.slot));
        if (!grab(p)) continue;
      }
      if (!event.start(p)) continue;
      event.step = i + 1;
      ring(target, { color: gold });
      if (i === 2) {
        s.wearer = p;
        playGiggle(p.position);
      }
      break;
    }
  }
  const view = (
    <group ref={markers} name="Hoedenjacht">
      <mesh rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.94, 1.12, 24]} />
        <meshBasicMaterial color={gold} />
      </mesh>
      <group>
        {cues.map((_, i) => (
          <mesh key={i} geometry={pointer} scale={1.4} visible={false}>
            <meshBasicMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group visible={false}>
        {cues.map((cue, i) => (
          <sprite visible={false} key={i} scale={[1.38, 1.38, 1]}>
            <spriteMaterial map={cue.map} depthTest={false} />
          </sprite>
        ))}
      </group>
    </group>
  );
  return { animate, view, busy: () => event.phase === 'invited' || event.phase === 'active' || event.phase === 'celebrating' };
}
