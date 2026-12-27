import type { PlayerRuntime } from '../runtime';
import { playStatsEnabled, playStatsGeneration, recordPlay } from '../playStats';
import { parkEventNames } from '../playStatsSchema';
import { earnTrophy } from './club-rewards';

export type ParkEventId = keyof typeof parkEventNames;
type Phase = 'idle' | 'invited' | 'active' | 'celebrating' | 'cooldown';
type Spot = { id: number; x: number; z: number };
type Eligible = (p: PlayerRuntime, area: number) => boolean;

// District-local centres. Only invite children who can actually see the surprise.
export const places: Record<ParkEventId, Spot> = {
  chick: { id: -5, x: -12, z: 6 },
  bear: { id: -1, x: 0, z: 29 },
  dino: { id: -4, x: 2, z: 10 },
  hat: { id: -1, x: -15, z: -3.4 },
  bridge: { id: -3, x: -17, z: 19.5 },
  ice: { id: -1, x: -5.5, z: 12 },
  penguin: { id: -6, x: -6, z: 22 },
  crab: { id: -7, x: 1, z: 10 },
  balloons: { id: -8, x: 6, z: 8 },
  lights: { id: -9, x: -4, z: 1 },
  cloud: { id: -2, x: -11, z: 12 }
};
const districts = new Set(Object.values(places).map((p) => p.id));

export class ParkRound {
  private state: Phase = 'idle';
  parked = false;
  get phase(): Phase {
    return this.parked ? 'idle' : this.state;
  }
  // Parked rounds still have a place on the map while other children play.
  get inProgress() {
    return this.state === 'active';
  }
  age = 0;
  step = 0;
  played = false;
  readonly helpers = new Set<number>();
  // The child who picked this picture on the map gets their own short trail.
  trailFor: number | null = null;
  readonly place: Spot;
  readonly label: string;
  private generation?: number;

  constructor(readonly id: ParkEventId, private eligible: Eligible) {
    this.place = places[id];
    this.label = 'Verrassing · ' + parkEventNames[id];
  }

  can(p: PlayerRuntime) {
    return this.eligible(p, this.place.id);
  }

  setPhase(phase: Phase) {
    this.state = phase;
    this.parked = false;
    this.trailFor = null;
    this.age = 0;
    if (phase === 'idle' || phase === 'invited') {
      this.step = 0;
      this.helpers.clear();
    }
  }

  start(p: PlayerRuntime) {
    if ((this.phase !== 'invited' && this.phase !== 'active') || !this.can(p)) return false;
    if (this.phase === 'invited') {
      this.setPhase('active');
      this.played = true;
      if (playStatsEnabled()) {
        this.generation = playStatsGeneration();
        recordPlay(this.label, 'start');
      }
    }
    this.helpers.add(p.slot);
    if (this.trailFor === p.slot) this.trailFor = null;
    return true;
  }

  finish() {
    if (this.phase !== 'active') return;
    earnTrophy('park');
    if (this.generation === playStatsGeneration()) recordPlay(this.label, 'finish');
    this.generation = undefined;
    this.setPhase('celebrating');
  }

  cancel() {
    if (this.state === 'active' && this.generation === playStatsGeneration()) recordPlay(this.label, 'leave');
    this.generation = undefined;
    this.played = false;
    this.setPhase('idle');
  }

  advance(dt: number) {
    if (this.parked) return;
    this.age += dt;
    if (this.phase === 'invited' && this.age >= 45) this.setPhase('cooldown');
    else if (this.phase === 'celebrating' && this.age >= 5) this.setPhase('cooldown');
    else if (this.phase === 'cooldown' && this.age >= 300) this.setPhase('idle');
  }
}

export function parkRounds(eligible: Eligible, random: () => number) {
  const ids = Object.keys(places) as ParkEventId[];
  const rounds = ids.map((id) => new ParkRound(id, eligible));
  const events = Object.fromEntries(rounds.map((e) => [e.id, e])) as Record<ParkEventId, ParkRound>;
  let wait = 30;
  let forced = false;

  function reset() {
    for (const e of rounds) e.cancel();
    wait = 30;
    forced = false;
  }

  // An unfinished encounter in an empty district shouldn't block play in a
  // third district. Keep its progress, and give it priority on the next visit.
  function makeRoom(visitors: Spot[]) {
    const live = rounds.filter((e) => e.phase !== 'idle' && e.phase !== 'cooldown');
    if (live.length < 2) return true;
    const away = live.find((e) => e.phase === 'active' && !visitors.some((p) => p.id === e.place.id));
    if (!away) return false;
    away.parked = true;
    return true;
  }

  function tick(dt: number, visitors: Spot[], invite?: string | null) {
    if (!dt) return;
    for (const e of rounds) e.advance(dt);
    if (!visitors.some((p) => districts.has(p.id))) return;
    if (invite) {
      // Only supplied by the test harness, once per session.
      const fixed = rounds.find((e) => e.id === invite);
      if (!forced && fixed && visitors.some((p) => p.id === fixed.place.id)) {
        fixed.setPhase('invited');
        forced = true;
      }
      return;
    }
    for (const e of rounds) {
      if (e.parked && visitors.some((p) => p.id === e.place.id) && makeRoom(visitors)) e.parked = false;
    }
    wait -= dt;
    if (wait > 0) return;
    // Once due, sample twice a second until a suitable child is nearby.
    wait = 0.5;
    const occupied = rounds.filter((e) => e.parked || (e.phase !== 'idle' && e.phase !== 'cooldown'));
    const nearby = rounds.filter(({ phase, place }) =>
      phase === 'idle' && !occupied.some((e) => e.place.id === place.id) &&
      visitors.some((p) => p.id === place.id && Math.hypot(p.x - place.x, p.z - place.z) <= 16)
    );
    if (!nearby.length || !makeRoom(visitors)) return;
    const fresh = nearby.filter((e) => !e.played);
    const pool = fresh.length ? fresh : nearby;
    pool[Math.floor(random() * pool.length)].setPhase('invited');
    wait = 90 + random() * 60;
  }

  return { events, reset, tick };
}
