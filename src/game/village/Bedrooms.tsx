import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef, useEffect } from 'react';
import { create } from 'zustand';
import * as T from 'three';
import { playXylo, playTwinkle, playToot } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { emit, ring } from '../fx';
import { usePhotos } from '../photo';
import { canBoard, debugInfo, players, type PlayerRuntime } from '../runtime';
import { loadJson, saveJson, removeKey } from '../storage';
import { useGame } from '../store';
import { discover, useBook } from './book';
import * as art from './bedroom-art';
import { roomX, roomZ, readRoom, nextItem, nextPicture, roomStation, stations, type Bedroom, type Station } from './bedroom-plan';
import { callSign, furnishing } from './home-art';
import { bed } from './house-art';

const roomKey = (slot: number) => 'bedroom:v1:' + slot;
const useRooms = create<{ rooms: Bedroom[] }>(() => ({ rooms: roomX.map((_, slot) => readRoom(loadJson(roomKey(slot)))) }));
function keepRoom(slot: number, room: Bedroom) {
  const rooms = useRooms.getState().rooms.slice();
  rooms[slot] = room;
  useRooms.setState({ rooms });
  saveJson(roomKey(slot), room);
}

const waitingForPhoto = new Set<number>();
usePhotos.subscribe((state, prev) => {
  if (!state.latest || state.latest === prev.latest) return;
  for (const slot of waitingForPhoto) {
    keepRoom(slot, { ...useRooms.getState().rooms[slot], photo: state.latest.photo.id });
  }
  waitingForPhoto.clear();
});
useBook.subscribe((b, prev) => {
  if (b.personal === prev.personal || b.found.length) return;
  waitingForPhoto.clear();
  roomX.forEach((_, slot) => removeKey(roomKey(slot)));
  useRooms.setState({ rooms: roomX.map(() => readRoom()) });
});
function memory(slot: number, id: string) {
  const url = loadJson<unknown>('memory:' + slot + ':' + id);
  return typeof url === 'string' && url.startsWith('data:image/jpeg;base64,') ? url : undefined;
}
type Adopt = (p: PlayerRuntime, x: number, z: number) => void;
function decorate(p: PlayerRuntime, s: Station, adopt: Adopt) {
  const slot = p.slot;
  const x = roomX[slot] + s.x,
    z = roomZ + s.z;
  if (s.item === 'pet') return adopt(p, x, z);
  const room = { ...useRooms.getState().rooms[slot] };
  if (s.item === 'photo') {
    const photos = usePhotos.getState().photos;
    const next = nextPicture(room.photo, photos, useBook.getState().personal[slot], (id) => !!memory(slot, id));
    if (next === null && room.photo === null) {
      waitingForPhoto.add(slot);
      usePhotos.getState().request();
      return;
    }
    room.photo = next;
  } else {
    const count = useBook.getState().personal[slot].length;
    room[s.item] = nextItem(s.item, room[s.item], count);
  }
  keepRoom(slot, room);
  discover('decor', slot);
  playTwinkle(p.position, 1 + stations.indexOf(s) * 0.08);
  emit('star', [x, 1.25, z], { color: [PLAYER_COLORS[slot], '#fff', '#ffda5c'], count: 12, up: 3.34, speed: 2.41 });
}

// Store just the camera roll or discovery ID. A deleted photograph also leaves the wall.
function Picture({ id, slot }: { id: Bedroom['photo']; slot: number }) {
  const camera = usePhotos((state) => state.photos.find((photo) => photo.id === id)?.url);
  const own = useMemo(() => (typeof id === 'string' ? memory(slot, id) : undefined), [slot, id]);
  const url = own ?? camera;
  const texture = useMemo(() => {
    const map = new T.CanvasTexture(art.postcard(slot));
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }, [slot, url]);
  useEffect(() => {
    const photo = new Image();
    if (url && /^data:image\/(?:jpeg|png|webp);base64,/.test(url)) {
      photo.onload = () => {
        const c = texture.image as HTMLCanvasElement;
        const ctx = c.getContext('2d')!;
        const factor = Math.min(c.width / photo.width, c.height / photo.height);
        const w = photo.width * factor,
          h = photo.height * factor;
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(photo, (c.width - w) / 2, (c.height - h) / 2, w, h);
        texture.needsUpdate = true;
      };
      photo.src = url;
    }
    return () => {
      photo.onload = null;
      texture.dispose();
    };
  }, [url, texture]);
  return (
    <mesh position={[0, 2.414, -3.91]}>
      <planeGeometry args={[3.8, 2.85]} />
      <meshBasicMaterial map={texture} />
    </mesh>
  );
}

function Room({ slot, room, sign, adopt }: { slot: number; room: Bedroom; sign: T.BufferGeometry; adopt: Adopt }) {
  const x = roomX[slot];
  const theme = art.themeFor(slot, room.paint);
  const finds = useBook((state) => Math.min(12, state.personal[slot].length));
  const floor = useMemo(() => art.floor(slot, theme, finds), [slot, theme, finds]);
  const wall = useMemo(() => art.wall(theme, slot), [slot, theme]);
  const bunk = useMemo(() => bed(slot, theme), [slot, theme]);
  const plush = useMemo(() => art.plush(room.plush, slot), [slot, room.plush]);
  const piece = useMemo(() => furnishing(room.furniture + 1), [room.furniture]);
  useEffect(() => () => floor.dispose(), [floor]);
  useEffect(() => () => wall.dispose(), [wall]);
  useEffect(() => () => bunk.dispose(), [bunk]);
  useEffect(() => () => plush.dispose(), [plush]);
  useEffect(() => () => piece.dispose(), [piece]);
  const prompt = useRef<T.Mesh>(null);
  const rear = useRef<T.Group>(null);
  const toy = useRef<T.Mesh>(null);
  const furniture = useRef<T.Mesh>(null);
  const heard = useRef(new WeakMap<PlayerRuntime, number>());
  const bounced = useRef(new WeakMap<PlayerRuntime, number>());
  const wave = useRef<{ began: number; beat: number }>({ began: -Infinity, beat: stations.length });
  const nextGlow = useRef(0);
  useGameFrame((_, dt) => {
    if (!dt || !prompt.current || !rear.current || !toy.current || !furniture.current) return;
    const now = gameNow();
    prompt.current.visible = false;
    rear.current.visible = true;
    const game = useGame.getState();
    if (game.phase !== 'play') return;
    let squeeze = false;
    for (const p of players.values()) {
      const dx = p.position.x - x,
        dz = p.position.z - roomZ;
      if (p.bot || p.asleep || Math.abs(dx) > 7) continue;
      if (dz < -4.7 && dz > -15) rear.current.visible = false;
      if (Math.abs(dz) > 5.1 || !canBoard(p) || game.players.find((a) => a.slot === p.slot)?.picking) continue;
      if (Math.hypot(dx - 4.68, dz + 1.42) < 1.22) squeeze = true;
      // Visiting siblings can start a pillow concert but never redecorate.
      if (
        p.grounded &&
        p.position.y > 1 &&
        p.jumpedAt > 0 &&
        now - p.jumpedAt < 1300 &&
        Math.abs(dx + 3.76) < 1.66 &&
        Math.abs(dz + 2.24) < 1.8 &&
        bounced.current.get(p) !== p.jumpedAt
      ) {
        bounced.current.set(p, p.jumpedAt);
        wave.current = { began: now, beat: 0 };
      }
      if (slot !== p.slot) continue;
      const s = roomStation(slot, p.position);
      if (!s) continue;
      if (p.noiseAt > 0 && now - p.noiseAt < 120 && heard.current.get(p) !== p.noiseAt) {
        heard.current.set(p, p.noiseAt);
        decorate(p, s, adopt);
      } else if (now - p.noiseAt > 780 && Math.hypot(p.velocity.x, p.velocity.z) < 2.1) {
        prompt.current.position.set(dx + 0.8, p.position.y + 1.63 + 0.09 * Math.sin(now * 0.004), dz);
        prompt.current.visible = true;
        if (now > nextGlow.current) {
          nextGlow.current = now + 1450;
          ring([x + s.x, s.item === 'plush' ? 0.9 : 0.35, roomZ + s.z], { color: '#ffdc4a', radius: 1.55, duration: 1 });
        }
      }
    }
    const elapsed = now - wave.current.began,
      beat = wave.current.beat;
    if (beat < stations.length && elapsed >= beat * 165) {
      const s = stations[[1, 0, 2, 4, 3][beat]];
      const at: [number, number, number] = [x + s.x, 1, roomZ + s.z];
      if (beat === 4) playToot(at);
      else playXylo([0, 2, 4, 7][beat], at, 0.88);
      emit(beat === 4 ? 'confetti' : 'feather', at, {
        color: ['#fff', PLAYER_COLORS[slot], '#ffdc4a'],
        count: beat === 4 ? 25 : 9,
        up: 4.29,
        speed: 2.82
      });
      wave.current.beat++;
    }
    toy.current.position.y = 0.79 + (elapsed < 700 ? 1.54 * Math.sin((elapsed * Math.PI) / 700) : 0);
    toy.current.rotation.z = 0.049 * Math.sin(now * 0.003 + slot);
    const jump = elapsed > 660 && elapsed < 1260 ? Math.sin(((elapsed - 660) * Math.PI) / 600) : 0;
    furniture.current.position.y = 0.074 + jump * 0.94;
    furniture.current.rotation.z = jump * -0.35;
    furniture.current.scale.y += ((squeeze ? 0.25 : 1.36) - furniture.current.scale.y) * (1 - Math.exp(-14 * dt));
  });
  return (
    <group name={'Speelkamer ' + (slot + 1)} position={[x, 0, roomZ]}>
      <mesh geometry={floor} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={rear}>
        <mesh geometry={wall} receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <Picture slot={slot} id={room.photo} />
      </group>
      <mesh geometry={bunk} position={[-3.76, 0.05, -2.24]} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={toy} geometry={plush} position={[-3.76, 0.79, -2.64]} rotation-y={0.29} scale={1.61}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={furniture} geometry={piece} position={[4.68, 0.074, -1.42]} rotation-y={-0.25} scale={1.25}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={prompt} visible={false} geometry={sign} scale={1.38} rotation={[-0.59, 0.04, 0.16]}>
        <meshBasicMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[-1.76, 2.12, -4.59]} args={[4.1, 2.13, 0.185]} />
        <CuboidCollider position={[5.53, 2.12, -4.59]} args={[.33, 2.13, .185]} />
        <CuboidCollider position={[3.77, 3.87, -4.59]} args={[1.43, .37, .185]} />
        {[-1, 1].map((side) => (
          <CuboidCollider key={side} position={[side * 5.74, 1.05, -3.39]} args={[0.145, 1.05, 1.195]} />
        ))}
        <CuboidCollider position={[-3.76, 0.39, -2.24]} args={[1.56, 0.39, 1.66]} />
      </RigidBody>
    </group>
  );
}

export function Bedrooms({ adopt }: { adopt: Adopt }) {
  const rooms = useRooms((s) => s.rooms);
  const sign = useMemo(callSign, []);
  const directions = useMemo(art.signpost, []);
  useEffect(
    () => () => {
      sign.dispose();
      directions.dispose();
    },
    [sign, directions]
  );
  useEffect(() => {
    debugInfo.bedrooms = rooms;
    return () => {
      delete debugInfo.bedrooms;
    };
  }, [rooms]);
  return (
    <>
      <mesh position={[-3.23, 0, -21.51]} geometry={directions} rotation-y={0.09}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {rooms.map((room, slot) => (
        <Room key={slot} slot={slot} room={room} sign={sign} adopt={adopt} />
      ))}
    </>
  );
}
