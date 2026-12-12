import * as THREE from 'three';
import { create } from 'zustand';
import { trailFrom, type Trail } from './trails';
import { gameNow } from './clock';
import {
  BALLOONS,
  BOWLING,
  EGG_NEST,
  FERRIS,
  GEYSERS,
  GIANT_CARROT,
  GOLDEN_STARS,
  HAT_RACK,
  HIGH_STRIKER,
  LAKE,
  LAUNCH_PADS,
  MAZE,
  MUSHROOMS,
  PAINT_BUCKETS,
  SEESAWS,
  SHIP,
  SLIDE_TOWER,
  SNACKS,
  SNOWBALLS,
  SNOWMAN_BUILD,
  SOCCER,
  TOILET,
  TRAIN,
  TRAMPOLINES,
  TREX,
  VOLCANO,
  WINDMILL,
  XYLOPHONE,
  BRONTO,
  CHICKEN_COOP,
  BUMPER,
  distXZ,
  SKY_COURSE,
  TRACTOR,
  ZIPLINE,
  SLED_RUN,
  TREES,
  SNOW_PILES,
  BUBBLE_MACHINE,
  BALL_PIT,
  SWINGS,
  DOMINOES,
  BALLOON,
  HAMSTER,
  FISHING_SPOT,
  PENGUIN_SHY,
  MOLES,
  BLOCKS,
  ROUNDABOUT,
  KITES,
  TUBE_RIDE,
  WATER_SLIDE
} from './layout';
import { nearestTreasure, useHunt } from './hunt';
import { flocks, parkCats, useChase } from './chase';
import { players } from './runtime';
import { useStickers, type StickerId } from './stickers';
import { useGame } from './store';

// "Show me where": pick a sticker you haven't got in the album, and an arrow over your animal
// points the way to where it can be earned, with a beam of light there. No reading needed.

/** Stickers that need a friend playing too. */
export const FRIEND_STICKERS: StickerId[] = ['ride', 'tower', 'throw', 'seesaw', 'trailer', 'carrotfriends', 'slidetogether', 'snowballfight', 'swingpush', 'hotairfriends', 'hamsterbump', 'fishslap', 'molefriends', 'blockfriends', 'roundaboutfriends', 'kitefriends'];
/** Friend stickers that happen somewhere in particular (the guide goes there, not to the nearest friend). */
const FRIEND_PLACES: StickerId[] = ['seesaw', 'trailer', 'carrotfriends', 'slidetogether', 'snowballfight', 'swingpush', 'hotairfriends', 'hamsterbump', 'fishslap', 'molefriends', 'blockfriends', 'roundaboutfriends', 'kitefriends'];

type P = [number, number];
const snack = (kind: string): P[] => SNACKS.filter((s) => s.kind === kind).map((s) => [s.position[0], s.position[2]]);

/** Where to go to get each star (the launcher that gets you up there, or the star itself). */
const STAR_APPROACH: (P | null)[] = [
  GEYSERS[0],
  [FERRIS.center[0], FERRIS.center[2] + FERRIS.radius + 1],
  [SOCCER.goalCenter[0], SOCCER.goalCenter[2] + 2],
  VOLCANO.center,
  [SLIDE_TOWER.base[0], SLIDE_TOWER.base[2]],
  [SHIP.center[0], SHIP.center[1] - SHIP.width / 2 - 6], // the gangplank up to the cannon
  [LAUNCH_PADS[1].position[0], LAUNCH_PADS[1].position[2]],
  [LAUNCH_PADS[0].position[0], LAUNCH_PADS[0].position[2]],
  MUSHROOMS[4].center,
  MAZE.center,
  BRONTO.center,
  null // on the train: it comes round by itself
];

/** Fixed places for each sticker (the nearest one is used). */
const PLACES: Partial<Record<StickerId, P[]>> = {
  poopbirds: snack('kibble'),
  poop: snack('kibble'),
  golden: snack('kibble'),
  toot: snack('kibble'),
  full: snack('kibble'),
  flush: [[TOILET.position[0], TOILET.position[2]]],
  geyser: GEYSERS,
  pad: LAUNCH_PADS.map((p) => [p.position[0], p.position[2]] as P),
  cannon: [STAR_APPROACH[5]!],
  volcano: [VOLCANO.center],
  seesaw: SEESAWS.map((s) => s.center),
  bellyflop: TRAMPOLINES.map((t) => [t.position[0], t.position[2]] as P),
  giant: snack('mushroom'),
  rocket: snack('beans'),
  fire: snack('chili'),
  goal: [[SOCCER.kickoff[0], SOCCER.kickoff[2]]],
  strike: [[BOWLING.ballStart[0], BOWLING.ballStart[2]]],
  bell: [[HIGH_STRIKER.position[0], HIGH_STRIKER.position[2] + 1.5]],
  dino: [EGG_NEST.center],
  roar: [[TREX.position[0], TREX.position[2]]],
  balloon: BALLOONS.map((b) => [b[0], b[2]] as P),
  hat: [HAT_RACK.center],
  swim: [[LAKE.center[0] + 4, LAKE.center[1] - 4]],
  snowball: SNOWBALLS.map((s) => [s[0], s[2]] as P),
  windmill: [[WINDMILL.position[0] + 3, WINDMILL.position[2]]],
  tube: [[TUBE_RIDE.jettyFrom + 3, TUBE_RIDE.jettyZ]],
  sled: SLED_RUN.starts,
  // the animals' tricks: somewhere each one works well (you need to be that animal, of course)
  climb: TREES.map((t) => t.at),
  glide: [[SLIDE_TOWER.base[0], SLIDE_TOWER.base[2]]],
  sheepbounce: TRAMPOLINES.map((t) => [t.position[0], t.position[2]] as P),
  goatbonk: [[SOCCER.kickoff[0], SOCCER.kickoff[2]]],
  moo: [[BOWLING.pins[0][0], BOWLING.pins[0][1] - 3]],
  tractor: [TRACTOR.home],
  zipline: [ZIPLINE.from],
  chickens: [[CHICKEN_COOP.center[0], CHICKEN_COOP.center[1] - CHICKEN_COOP.size / 2 - 3]],
  bumper: [[BUMPER.center[0], BUMPER.center[1] + BUMPER.size[1] / 2 + 1]],
  trailer: [TRACTOR.home],
  course: [SKY_COURSE.pad],
  snowman: [[SNOWMAN_BUILD.center[0] - 2.5, SNOWMAN_BUILD.center[1] + 1.5]],
  tune: [[XYLOPHONE.center[0], XYLOPHONE.center[1] + 3.5]],
  bigtune: [[XYLOPHONE.center[0], XYLOPHONE.center[1] + 3.5]],
  carrot: [[GIANT_CARROT.at[0], GIANT_CARROT.at[1] + 3.5]],
  carrotfriends: [[GIANT_CARROT.at[0], GIANT_CARROT.at[1] + 3.5]],
  waterslide: [[WATER_SLIDE.tower[0], WATER_SLIDE.tower[1] - 1.6 - WATER_SLIDE.stairs - 1.5]],
  slidetogether: [[WATER_SLIDE.tower[0], WATER_SLIDE.tower[1] - 1.6 - WATER_SLIDE.stairs - 1.5]],
  snowballfight: SNOW_PILES.map(([x, z]): P => [x, z - 1.8]),
  paint: [[PAINT_BUCKETS.center[0], PAINT_BUCKETS.center[1] + 2.5]],
  bubble: [[BUBBLE_MACHINE.at[0] - 3, BUBBLE_MACHINE.at[1] - 3]],
  rainbowpaint: [[PAINT_BUCKETS.center[0], PAINT_BUCKETS.center[1] + 2.5]],
  ballpit: [[BALL_PIT.center[0], BALL_PIT.center[1] - BALL_PIT.size / 2 - 1.5]],
  swing: [[SWINGS.center[0], SWINGS.center[1] + 3]],
  swingpush: [[SWINGS.center[0], SWINGS.center[1] - 3]],
  dominoes: [[DOMINOES.points[0][0] - 1.5, DOMINOES.points[0][1]]],
  hotair: [[BALLOON.pad[0], BALLOON.pad[1] + 2.5]],
  hotairfriends: [[BALLOON.pad[0], BALLOON.pad[1] + 2.5]],
  hamster: [[HAMSTER.homes[0][0] - 2.5, HAMSTER.homes[0][1]]],
  hamsterbump: [[HAMSTER.homes[0][0] - 2.5, HAMSTER.homes[0][1]]],
  fish: [FISHING_SPOT],
  fishslap: [FISHING_SPOT],
  catfish: [FISHING_SPOT],
  penguins: [[PENGUIN_SHY.center[0] - 5, PENGUIN_SHY.center[1] - 2]],
  moles: [[MOLES.center[0] + 3.5, MOLES.center[1]]],
  molefriends: [[MOLES.center[0] + 3.5, MOLES.center[1]]],
  blocks: [[BLOCKS.center[0], BLOCKS.center[1] - 3.5]],
  blockfriends: [[BLOCKS.center[0], BLOCKS.center[1] - 3.5]],
  sneeze: [[BRONTO.center[0], BRONTO.center[1] + 3.5]],
  roundabout: [[ROUNDABOUT.center[0] - 3.8, ROUNDABOUT.center[1]]],
  roundaboutfriends: [[ROUNDABOUT.center[0] - 3.8, ROUNDABOUT.center[1]]],
  kite: [[KITES.hill[0], KITES.hill[1] + 2.5]],
  kitefriends: [[KITES.hill[0], KITES.hill[1] + 2.5]]
};

/** Stickers for the treasure hunt: the guide leads to the nearest treasure still hidden. */
const TREASURE_STICKERS: StickerId[] = ['treasure', 'hunt', 'sniff'];

/** Stickers found by chasing: the guide leads to the nearest cat or flock of birds. */
const CAT_STICKERS: StickerId[] = ['cattag', 'cattree', 'allcats'];
const BIRD_STICKERS: StickerId[] = ['birds', 'birdbonk'];

/** Is there somewhere to go for this sticker (right now)? */
export function hasGuide(id: StickerId) {
  // friends: lead to the nearest friend (the see-saw has a place of its own)
  const toFriend = FRIEND_STICKERS.includes(id) && !FRIEND_PLACES.includes(id);
  return toFriend || id === 'star' || id === 'allstars' || TREASURE_STICKERS.includes(id) || CAT_STICKERS.includes(id) || BIRD_STICKERS.includes(id) || !!PLACES[id];
}

const nearest = (from: THREE.Vector3, places: P[], out: THREE.Vector3) => {
  let best = Infinity;
  for (const [x, z] of places) {
    const d = distXZ(from.x, from.z, x, z);
    if (d < best) {
      best = d;
      out.set(x, 0, z);
    }
  }
  return best < Infinity;
};

/**
 * Where the guide for `id` points, seen from `from` (a player). Some targets move: the
 * nearest friend, the nearest star still to find. Returns false when there's nowhere to go.
 */
export function guideTarget(id: StickerId, from: THREE.Vector3, fromSlot: number, out: THREE.Vector3) {
  if (FRIEND_STICKERS.includes(id) && !FRIEND_PLACES.includes(id)) {
    let best = Infinity;
    players.forEach((p) => {
      if (p.slot === fromSlot || p.asleep) return;
      const d = p.position.distanceTo(from);
      if (d < best) {
        best = d;
        out.set(p.position.x, 0, p.position.z);
      }
    });
    return best < Infinity;
  }
  if (TREASURE_STICKERS.includes(id)) return nearestTreasure(from, out);
  if (CAT_STICKERS.includes(id)) {
    // a cat up a tree for that one, if there is one; any cat will do otherwise
    if (id === 'allcats') {
      const { tagged } = useChase.getState();
      return nearest(from, parkCats.filter((c) => !tagged[c.index]).map((c): P => [c.position.x, c.position.z]), out);
    }
    const inTree = parkCats.filter((c) => c.mode === 'tree');
    const list = id === 'cattree' && inTree.length ? inTree : parkCats.filter((c) => c.mode !== 'tree');
    return nearest(from, (list.length ? list : parkCats).map((c) => [c.position.x, c.position.z] as P), out);
  }
  if (BIRD_STICKERS.includes(id)) {
    const landed = flocks.filter((f) => f.landed);
    return nearest(from, (landed.length ? landed : flocks).map((f) => [f.center.x, f.center.z] as P), out);
  }
  if (id === 'star' || id === 'allstars') {
    const stars = useGame.getState().stars;
    const open: P[] = [];
    GOLDEN_STARS.forEach((s, i) => {
      if (stars[i] || s === 'train' || !STAR_APPROACH[i]) return;
      open.push(STAR_APPROACH[i]!);
    });
    // With only the moving star left, lead the children to the station.
    if (!open.length && !stars[GOLDEN_STARS.indexOf('train')]) {
      open.push([TRAIN.center[0] + TRAIN.halfX - 1.8, (TRAIN.station.from + TRAIN.station.to) / 2]);
    }
    return nearest(from, open, out);
  }
  const places = PLACES[id];
  return !!places && nearest(from, places, out);
}

/** What the guide arrows are doing (for tests). */
export const guideDebug = { arrows: [] as { visible: boolean; yaw: number }[], beams: [] as { visible: boolean; x: number; z: number }[] };

/** How long a guide stays up without being followed (seconds). */
export const GUIDE_TIME = 120;

interface Guide {
  sticker: StickerId | null;
  trail: Trail | null;
  since: number;
  start: (id: StickerId) => void;
  explore: (start: number) => void;
  stop: () => void;
}

export const useGuide = create<Guide>((set) => ({
  sticker: null,
  trail: null,
  since: 0,
  start: (id) => set({ sticker: id, trail: null, since: gameNow() }),
  explore: (start) => set({ sticker: null, trail: trailFrom(start) }),
  stop: () => set({ sticker: null, trail: null })
}));

useGame.subscribe((s, prev) => {
  if (s.phase !== prev.phase || s.resetToken !== prev.resetToken) useGuide.getState().stop();
});

// The guide ends when its sticker is earned.
useStickers.subscribe((s, prev) => {
  const g = useGuide.getState();
  if (g.sticker && !prev.got.includes(g.sticker) && s.got.includes(g.sticker)) g.stop();
});

// The three counters can guide another round even after their stickers were earned.
function finishRound(id: StickerId, slots: boolean[]) {
  const guide = useGuide.getState();
  if (guide.sticker === id && slots.every(Boolean)) guide.stop();
}
useChase.subscribe((s) => finishRound('allcats', s.tagged));
useHunt.subscribe((s) => finishRound('hunt', s.found));
useGame.subscribe((s, prev) => {
  if (s.stars !== prev.stars) finishRound('allstars', s.stars);
});
