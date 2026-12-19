import {worldPoint,active} from '../worldspace';
import {localPoint} from '../worldspace';
import { useSky } from '../sky/state';
import { byDoor } from './return';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { playBigFart, playBoing, playFlutter, playRustle, playSplash, playTwinkle, playWhoosh } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { emit } from '../fx';
import { getInput, rumble } from '../input';
import { useJourney, VILLAGE, YARD } from '../islands/journey';
import { lands } from '../lands/themes';
import { RADIUS } from '../player/constants';
import { canBoard, physics, players, props, type PlayerRuntime } from '../runtime';
import { settings, SPEED_FACTOR } from '../settings';
import { isPaused, useGame, type PlayerInfo } from '../store';
import { groundHeight } from '../terrain';
import { Biscuit, Tracks } from './Talents';
import { createTalents, fetchBalls, nose, rainbow, reservedCall, scatter } from './talent-actions';
import { balloonCoat } from './talent-art';
import { SkyPaths, startBridge, type Paths } from './talent-bridge';

const WIND_UP = 320;
const milk = ['#fffef1', '#e6fbff', '#ffffff'];

function milkJet(p: PlayerRuntime) {
  const { x, y, z } = p.position;
  const dx = Math.sin(p.facing),
    dz = Math.cos(p.facing);
  emit('drop', [x + dx * 0.85 * p.size, y + 0.29 * p.size, z + dz * 0.85 * p.size], {
    count: 5,
    color: milk,
    dir: [dx * 16, 3, dz * 16],
    up: 0.25,
    size: 0.2,
    speed: 0.8,
    drag: 0.4,
    gravity: 19,
    life: 0.67
  });
  for (const obj of props.values()) {
    if (!obj.enabled || obj.heavy || obj.heldBy != null) continue;
    const body = obj.getBody();
    if (!body?.isDynamic()) continue;
    const point = localPoint(body.translation());
    const rx = point.x - x,
      rz = point.z - z;
    const u = rx * dx + rz * dz;
    if (u < 0 || u > 8 || Math.abs(rx * dz - rz * dx) > obj.radius + 0.59 || Math.abs(point.y - y) > 1.3 + obj.radius) continue;
    const v = body.linvel();
    body.setLinvel({ x: dx * 9, y: Math.max(v.y, 3.8), z: dz * 9 }, true);
  }
}

function atWall(p: PlayerRuntime, dx: number, dz: number) {
  const { world, rapier } = physics;
  if (!world || !rapier) return false;
  const ray = new rapier.Ray(worldPoint(p.position), { x: dx, y: 0, z: dz });
  return !!world.castRay(
    ray,
    RADIUS * p.size + 0.42,
    true,
    rapier.QueryFilterFlags.ONLY_FIXED | rapier.QueryFilterFlags.EXCLUDE_SENSORS
  );
}

function powerState() {
  return {
    owner: null as PlayerRuntime | null,
    start: -Infinity,
    cast: false,
    burst: 0,
    x: 0,
    z: 0,
    hit: { hits: new Set<number>() }
  };
}

type Game = ReturnType<typeof createTalents>;

function extend(p: PlayerRuntime, info: PlayerInfo, game: Game, paths: Paths, s: ReturnType<typeof powerState>, home: boolean) {
  const now = gameNow();
  const { species, slot, source } = info;
  const { x, y, z } = p.position;
  const input = getInput(source);
  const mag = Math.hypot(input.x, input.z);
  const facing = mag > 0.27 ? Math.atan2(input.x, input.z) : p.facing;
  const dx = Math.sin(facing),
    dz = Math.cos(facing);
  const body = p.getBody();
  if (!body) return 0;
  const v = body.linvel();
  if (!s.cast) {
    s.cast = true;
    s.hit.hits.clear();
    s.x = dx;
    s.z = dz;
    s.burst = 0;
    rumble(source, 0.17, 0.28, 80);
    switch (species) {
      case 'dog':
        if (!home) {
          fetchBalls(p);
          nose(game, { p, species }, false);
        } else playRustle(p.position);
        emit('heart', [x + dx, y + 0.6, z + dz], { count: 4, color: '#ff8b89', speed: 0.7, up: 1.9 });
        break;
      case 'goat':
      case 'pig':
        if (!home) {
          if (species === 'goat') playWhoosh(p.position);
          else playBigFart(p.position);
        }
        break;
      case 'sheep':
      case 'unisheep':
        playBoing(p.position, 1.3);
        break;
      case 'duck':
        playFlutter(p.position);
        break;
      case 'cow':
        playSplash(p.position, false);
        break;
      case 'cat':
        playRustle(p.position);
        break;
      case 'unicorn':
        paths.set(slot, startBridge(p));
        playTwinkle(p.position, 1.4);
        emit('star', p.position, { color: rainbow, count: 20, up: 4, speed: 3 });
        break;
    }
  }
  const elapsed = now - s.start - WIND_UP;
  const fx = now >= s.burst;
  if (fx) s.burst = now + (species === 'cow' ? 48 : 108);
  const floor = groundHeight(x, z);
  switch (species) {
    case 'goat':
    case 'pig': {
      const pig = species === 'pig';
      if (elapsed > (pig ? 1050 : 445)) break;
      // For a steering child this is a turnable slide. Let go to brake.
      if (mag > 0.27) {
        s.x = dx;
        s.z = dz;
      }
      const speed = (pig ? 12.4 : 15) * SPEED_FACTOR[settings().speed];
      body.setLinvel({ x: s.x * speed, y: v.y, z: s.z * speed }, true);
      if (!pig) scatter(p, 1.43, 13, 9, s.hit);
      if (fx)
        emit(pig ? 'chunk' : 'puff', [x - s.x, y - 0.2, z - s.z], {
          color: pig ? ['#985237', '#c1855e'] : '#fff9e6',
          count: 5,
          size: 0.16,
          up: 2.5,
          speed: 2.3
        });
      break;
    }
    case 'cat':
      if (mag > 0.27 && y - floor < 6 && atWall(p, dx, dz)) {
        body.setLinvel({ x: v.x, y: Math.max(v.y, 5.4), z: v.z }, true);
        if (fx) emit('puff', [x + dx * 0.46, y - 0.22, z + dz * 0.46], { count: 3, speed: 1, up: 0.2, size: 0.13, color: '#ffe0aa' });
      }
      break;
    case 'sheep':
    case 'unisheep': {
      if (elapsed > 3400) break;
      const lift = Math.max(-1.3, Math.min(3.2, (4.5 + Math.sin(elapsed * 0.005) * 0.3 + floor - y) * 1.8));
      if (v.y < lift) body.setLinvel({ x: v.x, y: lift, z: v.z }, true);
      if (fx)
        emit('puff', [x, y - 0.45, z], {
          color: species === 'sheep' ? '#fffbef' : rainbow,
          count: 3,
          speed: 0.9,
          up: -1.3,
          gravity: 0.2,
          size: 0.19
        });
      return Math.min(1, (elapsed + 50) / 230, (3400 - elapsed) / 340);
    }
    case 'duck': {
      if (elapsed > 2500) break;
      const speed = (p.swimming ? 13 : 8.5) * SPEED_FACTOR[settings().speed];
      const lift = p.swimming ? v.y : Math.max(v.y, y - floor < 1.6 ? 3.5 : -1.2);
      body.setLinvel({ x: input.x * speed, y: lift, z: input.z * speed }, true);
      if (fx) emit('feather', p.position, { count: 3, color: ['#fffef3', '#ffe572'], up: 1, speed: 2.5, size: 0.38 });
      break;
    }
    case 'cow':
      if (elapsed < 1800 && fx) milkJet(p);
      break;
  }
  return 0;
}

function Power({ info, game, paths, home }: { info: PlayerInfo; game: Game; paths: Paths; home: boolean }) {
  const ref = useRef<T.Mesh>(null);
  const state = useMemo(powerState, []);
  const balloon = info.species === 'sheep' || info.species === 'unisheep';
  const wool = useMemo(() => (balloon ? balloonCoat() : null), [balloon]);
  useGameFrame((_, dt) => {
    if (dt <= 0) return;
    const p = players.get(info.slot);
    const scene = useGame.getState();
    const m = ref.current;
    if (m) m.visible = false;
    // Only a new call made on foot can start a trick. Holding a ride button,
    // travelling, getting rescued or changing animals disarms it.
    if (
      !p ||
      scene.phase !== 'play' ||
      isPaused(scene) ||
      info.picking ||
      info.asleep ||
      p.asleep ||
      !canBoard(p) || byDoor(p) || useSky.getState().slots[p.slot]?.finished ||
      p.power === 'chili' ||
      !getInput(info.source).held.noise
    ) {
      state.owner = null;
      return;
    }
    // The duck booth owns the call button. A long press must not also trigger a power.
    const { x, y, z } = p.position;
    if ((active?.id??useJourney.getState().island) === lands.carnival.id && Math.abs(x) < 5.9 && z >= -9 && z <= -2.27 && y < 3) {
      state.owner = null;
      return;
    }
    const now = gameNow();
    if (p.noiseAt === now && now > 0) {
      state.owner = home && reservedCall(p) ? null : p;
      state.start = now;
      state.cast = false;
    }
    if (state.owner !== p || p.rescuedAt >= state.start || now - state.start < WIND_UP) return;
    const size = extend(p, info, game, paths, state, home);
    if (m && size > 0) {
      m.visible = true;
      m.position.copy(p.position);
      m.position.y += 0.04;
      m.rotation.y = p.facing;
      m.scale.setScalar((0.68 + 0.72 * size + 0.045 * Math.sin(now * 0.012)) * p.size);
    }
  }, 0.32);
  return wool ? (
    <mesh ref={ref} visible={false} geometry={wool}>
      <meshLambertMaterial vertexColors />
    </mesh>
  ) : null;
}

export function Powers({area}:{area?:number}) {
  const region = useJourney((s) => area??s.island);
  const reset = useGame((s) => s.resetToken);
  const list = useGame((s) => s.players);
  const key = region + '-' + reset;
  const paths = useMemo<Paths>(() => new Map(), [key]);
  const game = useMemo(
    () =>
      createTalents(
        region !== null && region <= YARD ? [{ x: region % 2 ? 10 : -10, z: 13, treat: region % 2 ? 'beans' : 'giant' }] : []
      ),
    [region, reset]
  );
  return (
    <>
      {game.spots.map((spot) => (
        <Biscuit key={key} spot={spot} />
      ))}
      {game.spots.length > 0 && <Tracks game={game} />}
      {list.map(
        (p) =>
          !p.bot && (
            <Power
              key={key + '-' + p.slot + '-' + p.joinedAt + '-' + p.species}
              info={p}
              game={game}
              paths={paths}
              home={region === VILLAGE}
            />
          )
      )}
      <SkyPaths paths={paths} />
    </>
  );
}
