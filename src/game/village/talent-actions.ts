import * as T from 'three';
import { playBigFart, playBoing, playFlutter, playRustle, playSpin, playSplash, playStomp, playTwinkle, playWhoosh } from '../audio';
import { gameNow } from '../clock';
import type { Species } from '../config';
import { bonkStars, emit, ring } from '../fx';
import { getInput, rumble } from '../input';
import { RADIUS } from '../player/constants';
import { randomStream } from '../rng';
import { canBoard, players, props, type PlayerRuntime } from '../runtime';
import { useGame, type PlayerInfo } from '../store';
import { discover } from './book';
import { roomStation } from './bedroom-plan';
import { nearestSpot, stageX, stageZ } from './home-spots';
import { hearth } from './festival-art';
import { DIG_SPOTS, inPond, inPuddle } from './talent-ground';

export const rainbow = ['#ff4e78', '#ff922f', '#ffde40', '#62db92', '#58cdf9', '#986bff'];
const water = ['#d1f6ff', '#4bc4ff', '#ffffff'];
const soil = ['#ecaf70', '#9a5432', '#b37547'];
const random = randomStream('village.talents');
export const DIG_RESET = 18000;
export const PRINTS = 104;

function newTrack(p: PlayerRuntime, species: Species) {
  return {
    p,
    species,
    voice: -Infinity,
    next: 0,
    paired: -Infinity,
    wet: 0,
    dirty: 0,
    wool: 0,
    dash: 0,
    direction: p.facing,
    hits: new Set<number>(),
    nextPuff: 0,
    gliding: 0,
    stomping: false,
    left: false,
    lastPaw: new T.Vector3(),
    lastMagic: 0
  };
}
type Track = ReturnType<typeof newTrack>;
type Print = { x: number; z: number; yaw: number; at: number; span: number; color: string; scale: number };

export function createTalents(spots: readonly { x: number; z: number; treat: 'giant' | 'beans' }[] = DIG_SPOTS) {
  return {
    tracks: new Map<number, Track>(),
    spots: spots.map((spot) => ({ ...spot, at: -Infinity })),
    prints: [] as Print[],
    cursor: 0
  };
}
type Game = ReturnType<typeof createTalents>;

function print(game: Game, mark: Print) {
  game.prints[game.cursor] = mark;
  game.cursor = (game.cursor + 1) % PRINTS;
}

function trackFor(game: Game, p: PlayerRuntime, info: PlayerInfo) {
  let track = game.tracks.get(p.slot);
  if (!track || track.p !== p || track.species !== info.species) {
    track = newTrack(p, info.species);
    game.tracks.set(p.slot, track);
  }
  return track;
}

export function fetchBalls(p: PlayerRuntime) {
  const { x, y, z } = p.position;
  // Fetch loose balls. Their trajectory ends near the puppy, ready for the tongue.
  for (const prop of props.values()) {
    if (!prop.enabled || prop.heldBy != null || !['soccer', 'ball', 'beachball'].includes(prop.kind)) continue;
    const body = prop.getBody();
    if (!body?.isDynamic()) continue;
    const b = body.translation();
    const d = Math.hypot(b.x - x, b.z - z);
    if (d >= 2 && d <= 9 && Math.abs(y - b.y) < 2.5) {
      body.setLinvel({ x: (x - b.x) * 1.45, y: 6, z: (z - b.z) * 1.45 }, true);
    }
  }
}

export function nose(game: Game, track: Pick<Track, 'p' | 'species'>, bonk: boolean) {
  const { p, species } = track;
  const { x, y, z } = p.position;
  const now = gameNow();
  let closest = Infinity;
  let goal: Game['spots'][number] | null = null;
  for (const s of game.spots) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (now - s.at >= DIG_RESET && d < closest) {
      closest = d;
      goal = s;
    }
  }
  if (!goal) return;
  if (closest <= (species === 'dog' || species === 'pig' ? 2.55 : 1.75) && y < 1.85) {
    goal.at = now;
    const at = new T.Vector3(goal.x, 0.35, goal.z);
    playRustle(at);
    emit('chunk', at, { color: soil, count: 24, up: 6, speed: 4, size: 0.16 });
    emit('star', at, { color: ['#fff1a0', '#fffde8', '#ffd117'], count: 14, up: 6, speed: 2.5, size: 0.19 });
    ring(at, { color: '#ffdf44', radius: 2.5 });
    p.feed();
    p.powerUp(goal.treat);
    discover('dig', p.slot);
  } else if (!bonk && species === 'dog') {
    const a = Math.atan2(goal.x - x, goal.z - z);
    const dx = Math.sin(a),
      dz = Math.cos(a);
    // Reveal a few paw prints at a time instead of a permanent marker.
    for (let i = 1; i <= 12 && i * 0.8 < closest - 0.6; i++) {
      const side = i % 2 ? 0.17 : -0.17;
      print(game, {
        x: x + dx * i * 0.8 + dz * side,
        z: z + dz * i * 0.8 - dx * side,
        yaw: a,
        at: now + 60 * i,
        span: 3200,
        color: i % 2 ? '#ffbf00' : '#fff6b8',
        scale: 1.52
      });
    }
    emit('star', [goal.x, 0.74, goal.z], { color: ['#fff7ad', '#ffc224'], count: 9, up: 2, speed: 0.7, gravity: 1, life: 1.4 });
  }
}

export function scatter(p: PlayerRuntime, radius: number, speed: number, up: number, track?: Pick<Track, 'hits'>) {
  const at = p.position;
  for (const item of props.values()) {
    if (!item.enabled || item.heldBy != null || track?.hits.has(item.id)) continue;
    const body = item.getBody();
    if (!body?.isDynamic()) continue;
    const pos = body.translation();
    const d = Math.hypot(pos.x - at.x, pos.z - at.z, pos.y - at.y);
    if (d > radius + item.radius) continue;
    track?.hits.add(item.id);
    const dir = new T.Vector3(pos.x - at.x, 0, pos.z - at.z);
    if (dir.lengthSq() < 0.001) dir.set(Math.sin(p.facing), 0, Math.cos(p.facing));
    dir.normalize();
    body.setLinvel({ x: dir.x * speed, y: up, z: dir.z * speed }, true);
    if (speed > 8) {
      item.onBonk?.(p.slot, dir);
      bonkStars([pos.x, pos.y, pos.z]);
    }
  }
}

function sprinkler(track: Track) {
  const { p } = track;
  const { x, y, z } = p.position;
  track.wet = 0;
  playSplash(p.position);
  emit('drop', [x, y + 0.6, z], { color: water, count: 64, speed: 8, up: 7, size: 0.19 });
  ring([x, 0.15, z], { color: '#8eddfb', radius: 4.7 });
  scatter(p, 4.7, 6, 9);
  discover('combo', p.slot);
}

function duet(game: Game, self: Track) {
  const now = gameNow();
  const p = self.p;
  for (const other of game.tracks.values()) {
    const q = other.p;
    if (
      self === other ||
      now - other.voice > 2000 ||
      now - other.paired < 2100 ||
      now - self.paired < 2100 ||
      p.position.distanceTo(q.position) > 6 ||
      !canBoard(q) ||
      !canBoard(p)
    )
      continue;
    self.paired = other.paired = now;
    for (const t of [self, other]) {
      const pet = t.p;
      if (t.wet > now) sprinkler(t);
      t.dash = 0;
      t.gliding = now + 1450;
      if (pet.position.y < 5) pet.hop(11);
      emit('star', pet.position, { count: 15, color: rainbow, speed: 4, up: 5 });
    }
    for (let i = 0; i < rainbow.length; i++) {
      const u = (i + 1) / (rainbow.length + 1);
      const spot = p.position.clone().lerp(q.position, u);
      spot.y += 1 + Math.sin(u * Math.PI);
      emit('heart', spot, { count: 2, color: rainbow[i], up: 1, speed: 0.4, size: 0.3, life: 1.4 });
    }
    playTwinkle(p.position, 1.2);
    discover('combo', p.slot);
    break;
  }
}

function talent(game: Game, track: Track, info: PlayerInfo) {
  const { p, species } = track;
  const { x, y, z } = p.position;
  const now = gameNow();
  const input = getInput(info.source);
  track.voice = now;
  track.next = now + 600;
  rumble(info.source, 0.29, 0.45, 100);
  nose(game, track, false);
  switch (species) {
    case 'dog':
      fetchBalls(p);
      break;
    case 'goat':
    case 'pig': {
      const pig = species === 'pig';
      track.hits.clear();
      track.direction = Math.hypot(input.x, input.z) > 0.25 ? Math.atan2(input.x, input.z) : p.facing;
      track.dash = now + (pig ? (track.dirty > now ? 850 : 470) : 350);
      if (pig) playBigFart(p.position);
      else playWhoosh(p.position);
      break;
    }
    case 'cat': {
      scatter(p, 2.4, 9, 7);
      if (p.grounded) p.hop(14.5);
      emit('puff', [x, y - 0.15, z], { count: 12, color: '#fff6e2', speed: 2, up: 0.1, size: 0.21 });
      playWhoosh(p.position);
      break;
    }
    case 'duck': {
      if (y < 5.4) p.hop(8.7);
      track.next = now + 350;
      emit('feather', p.position, { color: ['#ffe574', '#fffbe1'], count: 8, up: 2, speed: 3, size: 0.63 });
      playFlutter(p.position);
      break;
    }
    case 'cow': {
      // The usual moo starts the shockwave. The heavier landing follows it.
      if (p.grounded) {
        p.hop(12.7);
        track.stomping = true;
      }
      emit('drop', [x, y + 0.44, z], { count: 28, color: '#fffef2', speed: 5, up: 6 });
      for (const partner of game.tracks.values()) {
        if (partner.wet > now && partner.p.position.distanceTo(p.position) < 6) {
          sprinkler(partner);
          partner.p.hop(13);
        }
      }
      break;
    }
    case 'sheep': {
      const soaked = track.wet > now;
      track.wool = now + 1060;
      if (soaked) sprinkler(track);
      else emit('puff', p.position, { count: 12, color: '#fff8eb', size: 0.42, up: 0.5, speed: 2 });
      if (y < 5.3) p.hop(soaked ? 14 : 11.5);
      playBoing(p.position, 0.9);
      break;
    }
    case 'unicorn':
    case 'unisheep': {
      if (species === 'unisheep') {
        // A different surprise from the last cast. No extra buttons to learn.
        track.lastMagic = (track.lastMagic + 1 + Math.floor(random() * 2)) % 3;
        if (track.lastMagic !== 0) p.powerUp(track.lastMagic === 1 ? 'giant' : 'beans');
        track.wool = now + 1300;
      }
      if (species === 'unicorn' || track.lastMagic === 0) {
        if (y < 5.3) p.hop(11.5);
        track.gliding = now + 2450;
        scatter(p, 4.3, 1, 11);
      }
      playSpin(p.position);
      emit('star', [x, y + 0.36, z], { count: 22, up: 5, speed: 3, color: rainbow });
      discover('magic', p.slot);
      break;
    }
  }
  duet(game, track);
}

function activeEffects(game: Game, track: Track) {
  const { p, species } = track;
  const now = gameNow();
  const { x, y, z } = p.position;
  const body = p.getBody();
  if (!body) return;
  if (species === 'sheep' && p.swimming) track.wet = now + 30000;
  if (y < 1.3 && inPuddle(x, z)) {
    if (track.dirty <= now) discover('mud', p.slot);
    track.dirty = now + 12000;
  } else if (p.swimming) track.dirty = 0;

  if (track.stomping && now - track.voice > 370 && p.grounded) {
    track.stomping = false;
    playStomp(p.position);
    ring([x, y - 0.33, z], { color: '#fffef1', radius: 4.2, duration: 0.6 });
    scatter(p, 4.2, 5, 8);
    emit('drop', [x, y, z], { color: '#fffef1', count: 34, speed: 7, up: 5 });
  }
  if (track.wool > now && p.grounded && now - track.voice > 500) {
    track.wool = 0;
    scatter(p, 3, 4, 10);
  }
  const rushing = track.dash > now;
  const gliding = track.gliding > now;
  if (rushing) {
    const pig = species === 'pig';
    const speed = pig ? 14 : 17;
    body.setLinvel({ x: speed * Math.sin(track.direction), y: body.linvel().y, z: speed * Math.cos(track.direction) }, true);
    if (!pig) scatter(p, 1.27, 13, 9, track);
  }
  if (gliding && body.linvel().y < -1.5) {
    const v = body.linvel();
    body.setLinvel({ x: v.x, y: -1.5, z: v.z }, true);
  }
  if (now >= track.nextPuff) {
    if (gliding) {
      emit('star', [x, y - 0.12, z], { color: rainbow, count: 2, size: 0.13, speed: 0.58, up: 0.3, gravity: 0.2, life: 0.74 });
      track.nextPuff = now + 90;
    } else if (rushing) {
      const dirty = track.dirty > now;
      emit(dirty ? 'chunk' : 'puff', [x, y - 0.25, z], {
        count: 3,
        color: dirty ? soil : species === 'pig' ? ['#c6eb95', '#a6f1ac'] : '#fff7db',
        size: 0.25,
        up: 2,
        speed: 1.6
      });
      track.nextPuff = now + 55;
    } else if (track.wet > now) {
      emit('drop', [x, y + 0.45, z], { color: water, count: 2, size: 0.12, up: 0.2, speed: 1.4 });
      track.nextPuff = now + 165;
    }
  }
  if (
    (track.dirty > now || track.wet > now) &&
    p.grounded &&
    y < RADIUS * p.size + 0.19 &&
    !inPond(x, z) &&
    !inPuddle(x, z) &&
    p.position.distanceTo(track.lastPaw) > 0.63
  ) {
    track.left = !track.left;
    track.lastPaw.copy(p.position);
    const d = track.left ? 0.19 : -0.19;
    print(game, {
      x: x + d * Math.cos(p.facing),
      z: z - d * Math.sin(p.facing),
      yaw: p.facing,
      at: now,
      span: 7000,
      color: track.dirty > now ? '#935338' : '#66cef1',
      scale: p.size * 1.03
    });
  }
}

// The same yellow button operates the furniture, camera and campfire.
// Let children pose or decorate without jumping or dashing out of the picture.
export function reservedCall(p: PlayerRuntime) {
  const { x, y, z } = p.position;
  return (
    !!roomStation(p.slot, p.position) ||
    (y < 2.53 && (nearestSpot(p) >= 0 || (Math.abs(x + 10) < 9.15 && z > -18.46 && z < -5.15))) ||
    (y > 2.82 && Math.abs(x - stageX) < 2.78 && Math.abs(z - stageZ) < 2) ||
    Math.hypot(x + 13, z - 0.7) <= 2.45 ||
    (y < 3 && Math.hypot(x - hearth[0], z - hearth[2]) <= 3.2)
  );
}

// Runs after Player has consumed the input. A button used to leave a picker,
// wake up, or sit on a ride cannot also activate a dash.
export function updateTalents(game: Game) {
  const now = gameNow();
  const list = useGame.getState().players;
  for (const [slot, track] of game.tracks) {
    const p = track.p;
    const info = list.find((q) => q.slot === slot);
    if (players.get(slot) !== p || !info || info.picking || !canBoard(p) || p.asleep || info.asleep) game.tracks.delete(slot);
  }
  for (const info of list) {
    const p = players.get(info.slot);
    if (!p || info.bot || p.bot || info.picking || p.asleep || info.asleep) continue;
    // Children also get the mud photo for rolling straight through the puddle.
    if (
      p.flopped &&
      !p.isLaunched() &&
      p.grabbedBy === null &&
      p.ridingOn === null &&
      p.position.y < 1.3 &&
      inPuddle(p.position.x, p.position.z)
    ) {
      discover('mud', p.slot);
    }
    if (!canBoard(p)) continue;
    const previous = game.tracks.get(p.slot);
    const track = trackFor(game, p, info);
    activeEffects(game, track);
    if (p.noiseAt === now && now > 0 && reservedCall(p)) {
      track.dash = 0;
      track.voice = -Infinity;
      continue;
    }
    if (p.noiseAt === now && now > 0 && now >= track.next) talent(game, track, info);
    else if (previous === track && getInput(info.source).pressed.bonk) nose(game, track, true);
  }
}
