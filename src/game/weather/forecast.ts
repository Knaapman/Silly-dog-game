import type { useRapier } from '@react-three/rapier';
import { playBoing, playTwinkle, playWhoosh, playXylo } from '../audio';
import { canEnter } from '../campaign/state';
import { gameNow } from '../clock';
import { burstConfetti, emit } from '../fx';
import { playing } from '../play/Interactions';
import { inPlaySession, racing } from '../play/busy';
import { club, earnTrophy } from '../play/club-rewards';
import { places } from '../play/park-rounds';
import { canBoard, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { useSky } from '../sky/state';
import { distanceToZone, location, onLand, zone, zones, type Spot } from '../worldspace';
import { spectrum } from './weather-art';

type Physics = ReturnType<typeof useRapier>;
const seasons = ['sun', 'rain', 'rainbow', 'wind', 'snow'] as const;
export type Sky = typeof seasons[number];
const duration = { sun: 26, rain: 44, rainbow: 34, wind: 38, snow: 48 };
const invitations = Object.values(places);
const offsets = [[0, -5], [4.3, -4], [-4.3, -4], [6.8, -2], [-6.8, -2], [0, -8], [5, 3], [-5, 3], [0, 6]];
const upright = { x: 0, y: 0, z: 0, w: 1 };
const distance = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);
export const leaves = ['#ffc32d', '#88d319', '#fe7645'];

export type Patch = Spot & { born: number; hits: number; pulse: number };
type Print = Spot & { facing: number; at: number; color: string };
const newFeet = () => ({
  underBow: false, color: '', until: 0, stride: 0, x: 0, z: 0, jumpedAt: -1, flying: false, last: -Infinity
});
type Feet = ReturnType<typeof newFeet>;

/** One weather clock for all views. Patches are not colliders, and can be
 * shared by any number of children. Spread them out only as players split up. */
export class Forecast {
  phase: Sky = 'sun';
  age = 0;
  time = 0;
  patches: Patch[] = [];
  prints: Print[] = [];
  centres: Spot[] = [];
  jumpers = new Set<PlayerRuntime>();
  private nextScan = 0;
  private feet = new WeakMap<PlayerRuntime, Feet>();
  private anchor = 0;
  get strength() {
    return Math.max(0, Math.min(1, this.age / 1.6, (duration[this.phase] - this.age) / 1.6));
  }

  tick(dt: number, anchor: number, physics: Physics) {
    this.age += dt;
    this.time += dt;
    if (this.anchor !== anchor) {
      this.anchor = anchor;
      this.patches = [];
      this.prints.length = 0;
      this.feet = new WeakMap();
      this.nextScan = 0;
    }
    if (this.age >= duration[this.phase]) {
      this.age = 0;
      this.phase = seasons[(seasons.indexOf(this.phase) + 1) % seasons.length];
      this.patches = [];
      this.nextScan = 0;
    }
    while (this.prints.length && this.time - this.prints[0].at > 6) this.prints.shift();
    this.centres.length = 0;
    this.jumpers.clear();
    if (this.phase === 'sun' && !this.prints.length) return;

    // Rain falls around the children, but only the fixed ponds and mud baths
    // can wet their paws. Keep wandering play spots for the other three skies.
    const scan = this.time >= this.nextScan && this.phase !== 'sun' && this.phase !== 'rain';
    if (scan) {
      this.nextScan = this.time + .75;
      // Recycle faraway toys, but never move one out from under a sibling.
      const keep = this.patches.filter(p => {
        for (const q of players.values()) if (playing(q) && distance(q.position, p) < 22) return true;
        return false;
      });
      if (keep.length !== this.patches.length) this.patches = keep;
    }
    for (const player of players.values()) {
      if (!playing(player) || useSky.getState().slots[player.slot]) continue;
      const p = player.position;
      if (!this.centres.some(q => distance(p, q) < 12)) this.centres.push(p);
      if (racing.has(player) || inPlaySession.has(player) || !canBoard(player) || vehicleOf.has(player) || player.swimming) {
        if (player.swimming && this.feet.get(player)?.color === 'mud') {
          playTwinkle(p);
          emit('star', p, { count: 10, color: spectrum });
        }
        this.feet.delete(player);
        continue;
      }
      if (scan && player.grounded && p.y < 1.7 && this.patches.length < 4 && !this.patches.some(q => distance(p, q) < 17)) {
        this.makePatch(p, physics);
      }
      let feet = this.feet.get(player);
      if (!feet) this.feet.set(player, feet = newFeet());
      this.play(player, feet);
    }
  }

  private makePatch(p: Spot, { world, rapier }: Physics) {
    const shape = new rapier.Cylinder(1.8, 2.92);
    const origin = zone(this.anchor);
    for (const [dx, dz] of offsets) {
      const x = p.x + dx, z = p.z + dz, here = location(this.anchor, { x, z });
      if (!onLand(this.anchor, { x, z }, -4)) continue;
      // The physics query only checks the immediate footprint. Leave space
      // for a run-up and for the entire rainbow in front of a locked hedge.
      if (zones.some(b => distanceToZone(x + origin.x, z + origin.z, b) < 10 && !canEnter(b.id))) continue;
      if (here.id === -1 && Math.abs(here.x - club.x) < 13 && Math.abs(here.z - club.z) < 12) continue;
      if (invitations.some(q => q.id === here.id && distance(q, here) < 5.5)) continue;
      if (world.intersectionWithShape({ x, y: 2.1, z }, upright, shape,
        rapier.QueryFilterFlags.EXCLUDE_SENSORS | rapier.QueryFilterFlags.EXCLUDE_DYNAMIC)) continue;
      this.patches = [...this.patches, { x, z, born: this.time, hits: 0, pulse: -10 }];
      return;
    }
  }

  private play(player: PlayerRuntime, feet: Feet) {
    const p = player.position, t = this.time;
    if (t >= feet.until) feet.color = '';
    const patch = this.patches.find(q => distance(q, p) < 3.4 && t - q.born > .55);
    const justJumped = player.jumpedAt > 0 && gameNow() - player.jumpedAt < 120;
    const jumped = justJumped && player.jumpedAt !== feet.jumpedAt;
    feet.jumpedAt = player.jumpedAt;
    const landed = feet.flying && player.grounded;
    if (player.grounded) feet.flying = false;
    if (justJumped && !player.grounded) feet.flying = true;
    if (this.phase === 'rain' && player.grounded && player.inMud) {
      feet.color = 'mud';
      feet.until = t + 10;
    }
    let underBow = false;
    if (patch && this.strength > .3 && p.y < 1.75) {
      const x = p.x - patch.x, z = p.z - patch.z;
      const inside = x * x + z * z < 4;
      const standing = player.grounded && p.y < 1.5;
      if (inside && standing && (this.phase === 'wind' || (this.phase === 'snow' && patch.hits < 3))) {
        this.jumpers.add(player);
      }
      underBow = this.phase === 'rainbow' && standing && Math.abs(x) < 1.96 && Math.abs(z) < 1.1;
      if (underBow && !feet.underBow && t - feet.last > 3) {
        feet.color = 'rainbow';
        feet.until = t + 12;
        feet.last = patch.pulse = t;
        playTwinkle(p);
        earnTrophy('weather');
        burstConfetti(p, 40, 4);
        emit('heart', p, { count: 7, color: spectrum });
      }
      if (this.phase === 'wind' && inside && jumped && t - feet.last > .9) {
        // Only add height to a child's own jump. Never move a walker sideways.
        feet.last = patch.pulse = t;
        player.hop(14.4);
        playWhoosh(p);
        emit('feather', p, { color: leaves, count: 16, up: 7 });
      }
      if (this.phase === 'snow' && inside && landed && standing) {
        patch.pulse = t;
        patch.hits = Math.min(3, patch.hits + 1);
        playBoing(p, .85 + patch.hits * .2);
        playXylo([0, 2, 4, 7][patch.hits], p);
        emit('puff', p, { count: 16, color: ['#ffffff', '#b3e8ff'], up: 3, speed: 3 });
        if (patch.hits === 3) emit('heart', [patch.x, 2.4, patch.z - 1.4], { count: 7 });
      }
    }
    feet.underBow = underBow;
    if (feet.color && player.grounded && p.y < 1.5 && distance(feet, p) > .67) {
      const side = feet.stride % 2 ? .18 : -.18;
      const color = feet.color === 'mud' ? '#78391f' : spectrum[feet.stride % spectrum.length];
      feet.x = p.x;
      feet.z = p.z;
      feet.stride++;
      if (this.prints.length >= 96) this.prints.shift();
      this.prints.push({
        x: p.x + side * Math.cos(player.facing), z: p.z - side * Math.sin(player.facing),
        facing: player.facing, at: t, color
      });
    }
  }
}
