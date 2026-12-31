import { useEffect, useMemo } from 'react';
import { canBoard, players, rider, vehicleOf, type PlayerRuntime } from '../runtime';
import { buddyMay, settings } from '../settings';

// Classic cars store the driver's slot. The fair keeps the player object.
type Car = { x: number; z: number; driver: number | PlayerRuntime | null };

export class BumperBuddy {
  car: Car | null = null;
  private bot?: PlayerRuntime;
  private waitingSince?: number;
  private turn = 1;
  x = 0;
  z = 0;

  constructor(private cars: Car[], private originX = 0, private originZ = 0) {}

  leave(hop = false) {
    if (this.car) {
      this.car.driver = null;
      if (this.bot && vehicleOf.get(this.bot) === this.car) {
        this.bot.hold(null);
        if (hop && players.get(this.bot.slot) === this.bot) this.bot.hop(5.5);
      }
    }
    this.car = null;
    this.bot = undefined;
    this.waitingSince = undefined;
  }

  // Human drivers always get first pick. Give the child a moment to settle
  // in, then use an empty seat even if the buddy is outside the fence.
  update(now: number) {
    const lead = this.cars.find(c => c !== this.car && c.driver != null);
    if (!lead || players.size !== 2 || !settings().buddy || !buddyMay('join')) return this.leave(true);
    const kid = typeof lead.driver === 'number' ? rider(lead.driver) : lead.driver;
    const bot = [...players.values()].find(p => p.bot);
    if (!kid || kid.bot || kid.asleep || !bot || bot.asleep || rider(bot.slot) !== bot) return this.leave(true);
    if (this.car && (this.bot !== bot || vehicleOf.get(bot) !== this.car)) this.leave();
    this.waitingSince ??= now;
    const elapsed = now - this.waitingSince;
    if (!this.car) {
      if (elapsed < 350 || !canBoard(bot)) return;
      let seat: Car | undefined;
      let best = -Infinity;
      for (const c of this.cars) {
        if (c.driver != null) continue;
        const near = Math.hypot(bot.position.x - this.originX - c.x, bot.position.z - this.originZ - c.z);
        const score = near < 1.65 ? 100 - near : Math.hypot(lead.x - c.x, lead.z - c.z);
        if (score > best) { seat = c; best = score; }
      }
      if (!seat) return;
      this.car = seat;
      this.bot = bot;
      const classic = typeof lead.driver === 'number';
      seat.driver = classic ? bot.slot : bot;
      // The parking rows are on opposite ends of the two courts.
      this.turn = (lead.x < seat.x ? -1 : 1) * (classic ? 1 : -1);
    }
    // Cruise alongside at half throttle. Give the child room to steer or
    // stop, and peel away after a bump instead of pinning them to the rail.
    const dx = lead.x - this.car.x, dz = lead.z - this.car.z;
    const d = Math.max(.01, Math.hypot(dx, dz));
    const follow = Math.max(-.6, Math.min(.54, (d - 3.8) * .34));
    const circle = this.turn * .44 * Math.cos(elapsed * .00077);
    this.x = (follow * dx - circle * dz) / d;
    this.z = (follow * dz + circle * dx) / d;
  }
}

export function useBumperBuddy(cars: Car[], x = 0, z = 0) {
  const buddy = useMemo(() => new BumperBuddy(cars, x, z), [cars, x, z]);
  useEffect(() => () => buddy.leave(), [buddy]);
  return buddy;
}
