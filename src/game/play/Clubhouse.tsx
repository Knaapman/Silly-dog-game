import { PartyAlbum } from '../campaign/PartyAlbum';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Vector3, type Mesh, type Group, type Sprite, type MeshLambertMaterial } from 'three';
import { simpleControls } from '../assist';
import { playGiggle, playXylo } from '../audio';
import { gameClock, useGameFrame, useSafeFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import type { SourceId } from '../input';
import { makeCue, makeJumpCue } from '../noiseCue';
import { Easel } from '../drawing/Easel';
import { CinemaScreen } from '../cinema/CinemaScreen';
import { enterStudio } from './studio';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { useSeeThrough } from '../world/seeThrough';
import { useWorldOffset } from '../worldspace';
import { inPlaySession, racing } from './busy';
import { clubPiece, deck, ledge, lodge, mats } from './club-art';
import {
  choosePiece, club, cups, displayTreasure, furniture, movePiece, paintClub,
  themes, treasures, useClub, type Piece
} from './club-rewards';
import { playing, take } from './Interactions';
import { carried, recycle, targets, type Item } from './items';

function matAt(x: number, z: number) {
  const i = Math.round(x / 2.86 + 1.5);
  if (i < 0 || i > 3 || Math.abs(z) > 3.04) return -1;
  const index = i + (z < 0 ? 0 : 4);
  return Math.hypot(mats[index].x - x, mats[index].z - z) < 1.72 ? index : -1;
}
const tune = [0, 2, 4, 5, 4, 2, 0, 0, 3, 5, 6, 5, 4, 2, 1, 0];

export function Clubhouse() {
  const [near, setNear] = useState(false);
  const mounted = useRef(false);
  const offset = useWorldOffset();
  // Keep the club visible to children approaching from Dinovallei too.
  useSafeFrame(() => {
    let visible = false;
    for (const p of players.values()) {
      if (Math.hypot(p.position.x - offset.x - club.x, p.position.z - offset.z - club.z) < (mounted.current ? 48 : 40)) visible = true;
    }
    if (visible !== mounted.current) {
      mounted.current = visible;
      setNear(visible);
    }
  });
  return near ? <Room /> : null;
}

function Room() {
  const { theme, cabinet, spots } = useClub();
  const offset = useWorldOffset();
  const floor = useMemo(deck, []);
  const wall = useMemo(() => lodge(themes[theme]), [theme]);
  const art = useMemo(() => new Map([...furniture, ...treasures, ...cups].map(k => [k, clubPiece(k)])), []);
  const cues = useMemo(() => PLAYER_COLORS.map(() => ({ call: makeCue(), move: makeCue(), choose: makeJumpCue() })), []);
  const roof = useRef<Mesh>(null);
  useSeeThrough(roof, club.x, club.z - 3.09, 7.6, 0.14);
  const markers = useRef<Group>(null);
  const display = useRef<Group>(null);
  const moves = useRef(new Map<PlayerRuntime, { from: number; piece: Piece }>());
  const music = useRef({ start: -10, beat: 0 });
  const jumps = useRef(new WeakMap<PlayerRuntime, number>());
  useEffect(() => () => wall.dispose(), [wall]);
  useEffect(() => () => {
    floor.dispose();
    art.forEach(g => g.dispose());
    cues.forEach(c => { c.call.map.dispose(); c.move.map.dispose(); c.choose.map.dispose(); });
  }, [floor, art, cues]);

  // WorldItems evaluates delivery targets outside the village's local frame.
  useEffect(() => {
    function deposit(item: Item, p: PlayerRuntime) {
      const x = offset.x + club.x, z = offset.z + club.z;
      const index = matAt(p.position.x - x, p.position.z - z);
      if (index < 0) return;
      const toy = treasures.find(k => k === item.kind);
      if (!toy) return;
      const point = new Vector3(x + mats[index].x, 1, z + mats[index].z);
      return { point, apply() {
        displayTreasure(index, toy);
        recycle(item, gameClock.time, 3);
        emit('heart', point, { count: 8 });
        playGiggle(point);
      } };
    }
    targets.add(deposit);
    return () => { targets.delete(deposit); };
  }, [offset]);

  useGameFrame((_, dt) => {
    if (!dt || !markers.current || !roof.current || !display.current) return;
    const t = gameClock.time;
    const song = music.current;
    const beat = Math.floor((t - song.start) / 0.26);
    const party = beat >= 0 && beat < tune.length;
    if (party && song.beat !== beat) {
      song.beat = beat;
      const radio = new Vector3(club.x + 6.14, 1.9, club.z + 2.6);
      playXylo(tune[beat], radio);
      emit('star', radio, { count: 3, up: 3 });
    }
    display.current.children.forEach((g, i) => {
      g.position.y = 0.15 + (party ? 0.35 * Math.abs(Math.sin((t - song.start) * Math.PI / 0.26 + i)) : 0);
      g.rotation.z = party ? 0.12 * Math.sin(t * 12 + i) : 0;
      const piece = g.children[0] as Mesh | undefined;
      if (piece) {
        const material = piece.material as MeshLambertMaterial;
        let close = false;
        for (const p of players.values()) {
          const dz = club.z + mats[i].z - p.position.z;
          if (dz > -.55 && dz < 2 && Math.abs(club.x + mats[i].x - p.position.x) < 1.07) close = true;
        }
        material.opacity = close ? .36 : 1;
        material.depthWrite = !close;
      }
    });
    markers.current.children.forEach(m => { m.visible = false; });
    for (const p of moves.current.keys()) if (players.get(p.slot) !== p) moves.current.delete(p);
    for (const p of players.values()) {
      const x = p.position.x - club.x, z = p.position.z - club.z;
      if (Math.abs(x) > 7.3 || Math.abs(z) > 5.2 || !playing(p) || !canBoard(p) ||
        carried(p) || racing.has(p) || inPlaySession.has(p) || vehicleOf.has(p)) {
        moves.current.delete(p);
        continue;
      }
      const index = matAt(x, z);
      const items = useClub.getState().spots;
      const move = moves.current.get(p);
      const marker = markers.current.children[p.slot];
      const [cue, grip, ghost, highlight, choose] = marker.children as [Sprite, Sprite, Mesh, Mesh, Sprite];
      marker.position.set(x, p.position.y, z);
      choose.visible = false;
      const studio = !move && Math.hypot(Math.abs(x) - 6.1, z + 2.95) < 1.47;
      if (studio) {
        marker.visible = choose.visible = true;
        cue.visible = grip.visible = ghost.visible = highlight.visible = false;
        choose.layers.set(hintLayer(p.slot));
        cues[p.slot].choose.paint(p.source as SourceId, p.slot);
        if (p.grounded && (take(p, 'jump') || take(p, 'noise'))) {
          enterStudio(p, x < 0 ? 'editing' : 'watching');
          playXylo(x < 0 ? 3 : 6, p.position);
        }
        continue;
      }
      const control = !move && Math.abs(x) > 5.3 && Math.hypot(Math.abs(x) - 6.14, z - 2.6) < 1.3;
      if (move && items[move.from] !== move.piece) {
        moves.current.delete(p);
        continue;
      }
      if (index < 0 && !move && !control) continue;
      marker.visible = true;
      cue.visible = !move || simpleControls(p.slot);
      grip.visible = !control && !simpleControls(p.slot) && (!!move || !!items[index]);
      cue.position.x = grip.visible ? -.46 : 0;
      grip.position.x = cue.visible ? .46 : 0;
      for (const obj of [cue, grip, highlight]) obj.layers.set(hintLayer(p.slot));
      cues[p.slot].call.paint(p.source as SourceId, p.slot);
      cues[p.slot].move.paint(p.source as SourceId, p.slot, true);
      highlight.visible = !control && index >= 0;
      if (highlight.visible) highlight.position.set(mats[index].x - x, .155 - p.position.y, mats[index].z - z);
      ghost.visible = !!move;
      if (move) {
        ghost.layers.set(hintLayer(p.slot));
        ghost.geometry = art.get(move.piece)!;
        if (take(p, 'lick') || take(p, 'noise')) {
          if (movePiece(move.from, index, move.piece)) {
            playXylo(5, p.position);
            emit('star', p.position, { count: 7 });
          }
          moves.current.delete(p);
        }
      } else if (control) {
        if (!take(p, 'noise')) continue;
        if (x < 0) {
          paintClub();
          playGiggle(p.position);
          ring(p.position, { color: themes[useClub.getState().theme], radius: 5 });
        } else {
          music.current = { start: t, beat: -1 };
          burstConfetti(p.position, 32);
        }
      } else if (items[index] && take(p, 'lick')) {
        moves.current.set(p, { from: index, piece: items[index]! });
        playXylo(2, p.position);
      } else if (take(p, 'noise')) {
        choosePiece(index);
        playXylo(index, p.position);
        ring(p.position, { radius: 1.35 });
      } else if (items[index] === 'drum' && p.position.y < 1.55 && (jumps.current.get(p) ?? 0) < t) {
        jumps.current.set(p, t + 1.1);
        p.hop(8);
        playXylo(index, p.position);
        emit('star', p.position, { count: 6 });
      }
    }
  }, -1);

  return (
    <group name="Ons clubhuis" position={[club.x, 0, club.z]}>
      <PartyAlbum/>
      <group position={[-6.1, 0, -3.3]}><Easel /></group>
      <CinemaScreen />
      <mesh geometry={floor} receiveShadow><meshLambertMaterial vertexColors /></mesh>
      <mesh geometry={wall} ref={roof}><meshLambertMaterial vertexColors /></mesh>
      {cups.map((c, i) => cabinet.includes(c) && (
        <mesh key={c} position={[ledge(i), 1.155, -3.75]} geometry={art.get(c)}>
          <meshStandardMaterial metalness={0.28} roughness={0.26} vertexColors />
        </mesh>
      ))}
      <group ref={display}>
        {spots.map((piece, i) => (
          <group key={i} position={[mats[i].x, 0.15, mats[i].z]}>
            {piece && <mesh geometry={art.get(piece)} castShadow><meshLambertMaterial vertexColors transparent /></mesh>}
          </group>
        ))}
      </group>
      <group ref={markers}>
        {cues.map((cue, i) => (
          <group key={i} visible={false}>
            <sprite position-y={2.68} scale={0.83}>
              <spriteMaterial map={cue.call.map} depthTest={false} toneMapped={false} />
            </sprite>
            <sprite position-y={2.68} scale={0.83}>
              <spriteMaterial map={cue.move.map} depthTest={false} toneMapped={false} />
            </sprite>
            <mesh position-y={1.6} scale={0.55} geometry={art.get('plant')}>
              <meshBasicMaterial transparent opacity={0.78} depthWrite={false} vertexColors />
            </mesh>
            <mesh rotation-x={-Math.PI / 2}>
              <ringGeometry args={[1.03, 1.16, 36]} />
              <meshBasicMaterial color={PLAYER_COLORS[i]} />
            </mesh>
            <sprite position-y={2.68} scale={[1.92, .96, 1]}>
              <spriteMaterial map={cue.choose.map} depthTest={false} toneMapped={false} />
            </sprite>
          </group>
        ))}
      </group>
    </group>
  );
}
