import * as T from 'three';
import { useEffect, useMemo, useRef } from 'react';
import { gameClock, useGameFrame } from '../clock';
import { canBoard, players, debugInfo, type PlayerRuntime } from '../runtime';
import { roomX } from '../village/bedroom-plan';
import { PLAYER_COLORS } from '../config';
import { playXylo, playGiggle, playBoing } from '../audio';
import { emit, ring } from '../fx';
import { hintLayer } from '../views';
import { simpleControls } from '../assist';
import { makeCue } from '../noiseCue';
import type { SourceId } from '../input';
import { cells, care, place, pieces, saveHome, home, useGardens } from './Companions';
import { decor, resident } from './gardenArt';
import { controls, grab, playing, take } from './Interactions';
import { carried } from './items';
import { pets } from '../world/dino-care';
import { worldPoint } from '../worldspace';

function Garden({ slot, art }: { slot: number; art: T.BufferGeometry[] }) {
  const x = roomX[slot],
    c = PLAYER_COLORS[slot],
    garden = useGardens((s) => s.homes[slot]);
  const cue = useMemo(() => makeCue(), []);
  const marker = useRef<T.Sprite>(null),
    preview = useRef<T.Mesh>(null),
    yard = useRef<T.Group>(null),
    brood = useRef<T.Group>(null);
  const state = useRef({
    source: -2,
    kind: 0,
    child: null as PlayerRuntime | null,
    bounce: new WeakMap<PlayerRuntime, number>(),
    cycle: 0
  });
  useEffect(() => () => cue.map.dispose(), [cue]);
  const models = useMemo(() => garden.residents.map((d) => resident(d.color)), [garden.residents]);
  useEffect(() => () => models.forEach((m) => m.dispose()), [models]);
  useGameFrame((_, dt) => {
    if (!dt || !preview.current || !marker.current || !yard.current || !brood.current) return;
    const s = state.current,
      t = gameClock.time,
      h = home(slot);
    marker.current.visible = preview.current.visible = false;
    brood.current.children.forEach((m, j) => {
      m.position.y = 0.23 + 0.1 * Math.abs(Math.sin(t * 3 + j));
      m.rotation.y = 0.35 * Math.sin(t * 2 + j);
    });
    yard.current.children.forEach((m, j) => {
      const k = h.plots[j];
      m.visible = k >= 0 && s.source !== j;
      if (k === 14) m.rotation.x = 0.25 * Math.sin(t * 4);
    });
    for (const q of players.values()) {
      if (!playing(q) || !canBoard(q) || Math.abs(q.position.x - x) > 6 || Math.abs(q.position.z + 22.4) > 4) continue;
      const j = cells.findIndex((a) => Math.hypot(a.x + x - q.position.x, a.z - q.position.z) < 1);
      const k = h.plots[j];
      if (q.position.y < 1.6 && (s.bounce.get(q) ?? 0) < t && k >= 11 && k <= 14) {
        s.bounce.set(q, t + 0.86);
        if (k === 11) {
          emit('drop', q.position, { count: 10, up: 3 });
          continue;
        }
        if (k === 13) q.launchTo(new T.Vector3(q.position.x, 0, q.position.z + 3.4), q.position.y + 1.3);
        else q.hop(k === 12 ? 13 : 8);
        playBoing(q.position, 1.3);
      }
    }
    const p = players.get(slot);
    if (!p || !playing(p) || !canBoard(p) || carried(p) || Math.abs(p.position.x - x) > 6 || p.position.z < -27.8 || p.position.z > -18.3) {
      s.source = -2;
      return;
    }
    if (p !== s.child) {
      s.child = p;
      s.source = -2;
    }
    const dx = p.position.x - x,
      z = p.position.z;
    const near = (a: number, b: number) => Math.hypot(dx - a, z - b);
    const nest = h.residents.findIndex((_, j) => near((j - 1) * 2, -26.44) < 1.07);
    const crate = near(-5, -19.01) < 1.23;
    if (!crate) s.cycle = 0;
    const held = s.source !== -2;
    const aimed = (dist: number) =>
      cells.findIndex((a) => Math.abs(a.x - dx - dist * Math.sin(p.facing)) < 0.99 && Math.abs(a.z - z - dist * Math.cos(p.facing)) < 1.06);
    let j = aimed(held ? 1.55 : 0);
    if (j < 0 || (!held && h.plots[j] === -1)) j = aimed(held ? 0 : 1.55);
    const hint = (grip: boolean) => {
      const button = marker.current!;
      button.visible = true;
      button.layers.set(hintLayer(slot));
      button.position.set(dx, 2.52, z);
      cue.paint(p.source as SourceId, slot, grip && !simpleControls(slot));
    };
    if (!held && nest >= 0) {
      hint(false);
      const d = h.residents[nest];
      if (take(p, 'noise')) {
        saveHome(slot, { active: h.active === nest ? -1 : nest });
        emit('heart', p.position, { count: 6 });
        playGiggle(p.position);
      } else if (take(p, 'lick')) {
        care(slot, nest, { hat: (d.hat + 1) % 4 });
        emit('star', p.position, { count: 6 });
      }
      return;
    }
    if (!held && crate) {
      hint(true);
      if (take(p, 'lick')) {
        s.source = -1;
        s.kind = h.shelf;
        s.cycle = 0;
      } else if (simpleControls(slot)) {
        const pad = controls(p);
        if (take(p, 'noise')) s.cycle = t;
        else if (s.cycle && t - s.cycle > 0.45) {
          s.cycle = 0;
          s.source = -1;
          s.kind = h.shelf;
        } else if (s.cycle && !pad.held.noise) {
          s.cycle = 0;
          saveHome(slot, { shelf: (h.shelf + 1) % pieces });
          playXylo(h.shelf % 7, p.position);
        }
        if (s.cycle) cue.paint(p.source as SourceId, slot, false, (t - s.cycle) / 0.45);
      } else if (take(p, 'noise')) {
        saveHome(slot, { shelf: (h.shelf + 1) % pieces });
        playXylo(h.shelf % 7, p.position);
      }
      return;
    }
    if (!held && j >= 0 && h.plots[j] >= 0) {
      hint(true);
      if (grab(p)) {
        s.source = j;
        s.kind = h.plots[j];
        playXylo(3, p.position);
        return;
      }
      if (take(p, 'noise')) {
        const k = h.plots[j];
        const pet = Array.from(pets).find((a) => a.slot === slot);
        if (k === 16 && pet && pet.friend.fed < 3 && pet.eating < t) {
          pet.friend.fed++;
          pet.eating = t + 0.45;
        }
        if (k === 11 || k === 16 || k === 17 || k === 15) {
          const q = pet?.entry.getBody();
          if (q && pet?.entry.enabled && pet.entry.heldBy == null) {
            const target = worldPoint(p.position);
            q.setTranslation({ x: target.x, y: target.y + 1, z: target.z + 1 }, true);
            q.setLinvel({ x: 0, y: k === 17 ? 8 : 1, z: 0 }, true);
          }
        }
        emit(k === 11 ? 'drop' : 'heart', p.position, { count: 9, up: 4 });
        playGiggle(p.position);
      }
    }
    if (!held) return;
    const ghost = preview.current;
    ghost.visible = true;
    ghost.layers.set(hintLayer(slot));
    ghost.geometry = art[s.kind];
    const allowed = crate || (j >= 0 && (h.plots[j] === -1 || s.source === j));
    ghost.position.set(j >= 0 ? cells[j].x : dx, 0.2 + 0.12 * Math.sin(t * 5), j >= 0 ? cells[j].z : z);
    (ghost.material as T.MeshBasicMaterial).color.set(allowed ? '#e4ffeb' : '#ff3939');
    hint(true);
    if (grab(p) && allowed && place(slot, s.source, crate ? -1 : j, s.kind)) {
      s.source = -2;
      ring(p.position, { color: c, radius: 1.7 });
      playXylo(6, p.position);
    }
  }, -3);
  return (
    <group name={'Speeltuin ' + slot} position-x={x} userData={{ plots: garden.plots }}>
      <mesh position={[0, 0.025, -22.4]} receiveShadow>
        <boxGeometry args={[10.2, 0.05, 6.45]} />
        <meshLambertMaterial color="#a6df83" />
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[5.14 * d, 0.08, -22.4]}>
          <boxGeometry args={[0.15, 0.16, 6.5]} />
          <meshLambertMaterial color={c} />
        </mesh>
      ))}
      <mesh position={[-5, 0, -19.01]} geometry={art[17]}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh position={[-5, 1.13, -19.01]} geometry={art[garden.shelf]} scale={0.65}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={yard}>
        {cells.map((a, j) => (
          <mesh key={j} position={[a.x, 0.065, a.z]} geometry={art[Math.max(0, garden.plots[j])]} visible={false}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={brood}>
        {models.map((m, j) => (
          <mesh key={j} position={[(j - 1) * 2, 0.1, -26.44]} geometry={m} scale={0.6 + garden.residents[j].fed * 0.1}>
            <meshLambertMaterial vertexColors />
            <mesh position-y={-0.12}>
              <cylinderGeometry args={[0.92, 0.94, 0.18, 14]} />
              <meshLambertMaterial color={garden.active === j ? c : '#f0ca85'} />
            </mesh>
            {garden.residents[j].hat > 0 && (
              <mesh position-y={1.59}>
                <coneGeometry args={[0.26, 0.4, 8]} />
                <meshLambertMaterial color={['', '#ff6699', '#39dcbc', '#ffdb31'][garden.residents[j].hat]} />
              </mesh>
            )}
          </mesh>
        ))}
      </group>
      <mesh ref={preview} visible={false} geometry={art[0]}>
        <meshBasicMaterial transparent opacity={0.62} depthWrite={false} vertexColors />
      </mesh>
      <sprite ref={marker} visible={false} scale={0.88}>
        <spriteMaterial map={cue.map} depthTest={false} toneMapped={false} />
      </sprite>
    </group>
  );
}
export function Gardens() {
  const art = useMemo(() => Array.from({ length: pieces }, (_, k) => decor(k)), []);
  useEffect(() => {
    debugInfo.gardens = useGardens;
    return () => {
      delete debugInfo.gardens;
      art.forEach((g) => g.dispose());
    };
  }, [art]);
  return (
    <>
      {roomX.map((_, slot) => (
        <Garden key={slot} slot={slot} art={art} />
      ))}
    </>
  );
}
