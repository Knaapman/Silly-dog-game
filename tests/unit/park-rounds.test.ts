import { afterEach, expect, it } from 'vitest';
import { snapshot } from '../../play-stats-plugin';
import { parkRounds, places } from '../../src/game/play/park-rounds';
import { zones } from '../../src/game/worldspace';
import { activityRows, clearPlayStats, playStatsFile, setPlayStatsEnabled } from '../../src/game/playStats';
import type { PlayerRuntime } from '../../src/game/runtime';

const child = (slot: number) => ({ slot } as PlayerRuntime);
const session = () => parkRounds((p) => p.slot < 4, () => 0);
afterEach(() => {
  clearPlayStats();
  setPlayStatsEnabled(true);
});

it('offers a reachable surprise in all nine districts and keeps map markers only for unfinished rounds', () => {
  expect(new Set(Object.values(places).map(place => place.id))).toEqual(new Set(zones.map(zone => zone.id)));
  for (const zone of zones) {
    const { tick, events } = session();
    const here = Object.values(places).find(p => p.id === zone.id)!;
    tick(30, [here]);
    const invited = Object.values(events).filter(e => e.phase === 'invited');
    expect(invited).toHaveLength(1);
    const [round] = invited;
    expect(round.place.id).toBe(zone.id);
    expect(round.inProgress).toBe(false);
    round.start(child(0));
    expect(round.inProgress).toBe(true);
    round.trailFor = 1;
    round.start(child(1));
    expect(round.trailFor).toBeNull();
    round.finish();
    expect(round.inProgress).toBe(false);
  }
});

it('waits for free play near the attraction, ignores pauses and retires an unanswered invitation', () => {
  const { events: { chick }, tick } = session();
  const here = [chick.place];
  tick(60, []);
  tick(60, [{ id: 0, x: 0, z: 0 }]);
  tick(29, here);
  tick(0, here);
  expect(chick.phase).toBe('idle');
  tick(1, [{ ...chick.place, x: 39 }]);
  expect(chick.phase).toBe('idle');
  tick(0.5, here);
  expect(chick.phase).toBe('invited');
  tick(44, here);
  expect(chick.phase).toBe('invited');
  tick(1, here);
  expect(chick.phase).toBe('cooldown');
  tick(299, here);
  expect(chick.phase).toBe('cooldown');
  tick(1, here);
  expect(chick.phase).toBe('invited');
  expect(activityRows()).toEqual([]);
});

it('spaces invitations, keeps one per area and two park-wide, and does not expire ongoing rounds', () => {
  const { events: { bear, hat, chick, dino }, tick } = session();
  tick(30, [bear.place]);
  expect(bear.start(child(0))).toBe(true);
  bear.step = 2;
  tick(89, [chick.place]);
  expect(chick.phase).toBe('idle');
  tick(1, [hat.place]);
  expect(hat.phase).toBe('idle');
  tick(0.5, [chick.place]);
  expect(chick.start(child(1))).toBe(true);
  tick(900, [bear.place, chick.place, dino.place]);
  expect(dino.phase).toBe('idle');
  expect(bear.step).toBe(2);
  expect(bear.phase).toBe('active');
  bear.finish();
  tick(4, [chick.place, dino.place]);
  expect(bear.phase).toBe('celebrating');
  tick(1, [dino.place]);
  expect(dino.phase).toBe('invited');
});

it('retains an unattended job while other districts are playing and resumes without another start', () => {
  const { events: { bear, chick, dino }, tick, reset } = session();
  tick(30, [bear.place]);
  bear.start(child(0));
  bear.step = 2;
  tick(90, [chick.place]);
  chick.start(child(1));
  tick(90, [chick.place, dino.place]);
  expect(bear.parked).toBe(true);
  expect(bear.inProgress).toBe(true);
  expect(chick.phase).toBe('active');
  expect(dino.phase).toBe('invited');
  tick(45, [bear.place]);
  expect(bear.phase).toBe('active');
  expect(bear.step).toBe(2);
  reset();
  for (const row of activityRows()) expect(row.counts).toEqual({ start: 1, leave: 1 });
});

it('prefers a new activity over a replay, including after a long trip away', () => {
  const { events: { hat, ice }, tick } = session();
  tick(30, [hat.place]);
  hat.start(child(0));
  hat.finish();
  tick(5, []);
  tick(301, [hat.place, ice.place]);
  expect(hat.phase).toBe('idle');
  expect(ice.phase).toBe('invited');
});

it('counts one shared result per activity, never the invitation or the number of helpers', () => {
  const { events, reset } = session();
  for (const e of Object.values(events)) {
    expect(e.start(child(0))).toBe(false);
    e.setPhase('invited');
    expect(e.start(child(4))).toBe(false);
    for (let slot = 0; slot < 4; slot++) expect(e.start(child(slot))).toBe(true);
    expect(e.helpers.size).toBe(4);
    e.finish();
    e.finish();
    e.advance(5);
    e.advance(300);
    e.setPhase('invited');
    e.start(child(0));
  }
  reset();
  reset();
  const exported = JSON.parse(snapshot(playStatsFile())!).activities;
  expect(exported).toHaveLength(Object.keys(places).length);
  for (const row of exported) expect(row.counts).toEqual({ start: 2, finish: 1, replay: 1, leave: 1 });
});

it('respects disabled or cleared statistics even when the change happens during play', () => {
  const { events: { bridge } } = session();
  bridge.setPhase('invited');
  bridge.start(child(1));
  clearPlayStats();
  bridge.finish();
  setPlayStatsEnabled(false);
  bridge.setPhase('invited');
  bridge.start(child(1));
  setPlayStatsEnabled(true);
  bridge.finish();
  expect(activityRows()).toEqual([]);
});
