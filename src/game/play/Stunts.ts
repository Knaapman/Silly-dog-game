import { useRef } from 'react';
import { markMoment } from './moments';
import { useStudio } from './studio';
import { gameClock, useGameFrame } from '../clock';
import { emit, burstConfetti, ring } from '../fx';
import { debugInfo, players, vehicleOf, type PlayerRuntime } from '../runtime';
import { playXylo } from '../audio';
import { useGame } from '../store';
import { useJourney } from '../islands/journey';
import { location } from '../worldspace';
import { wagons, carried, nearestItem, launch, center } from './items';
import { playing, controls } from './Interactions';
import { pets } from '../world/dino-care';
import { groundPiece } from '../yard/lot';

type Trick = 'spin' | 'roll' | 'roof' | 'truck' | 'pilot' | 'together' | 'bounce' | 'saddle' | 'tunnel' | 'arch';
function track() {
  return { last: -20, chain: 0, ride: false, air: false, over: false, land: -10, talent: 0, events: new Map<Trick, number>() };
}
const stats = new WeakMap<PlayerRuntime, ReturnType<typeof track>>();
function status(p: PlayerRuntime) {
  let s = stats.get(p);
  if (!s) {
    s = track();
    stats.set(p, s);
  }
  return s;
}
export function stunt(p: PlayerRuntime, k: Trick) {
  const s = status(p),
    t = gameClock.time;
  if (t - (s.events.get(k) ?? -10) < 1.1) return;
  s.events.set(k, t);
  markMoment(k, p);
  s.chain = t - s.last < 3 ? Math.min(5, s.chain + 1) : 1;
  s.last = t;
  const color = ['#fddb46', '#fe9a5d', '#ee6386', '#90ffcd', '#9befff'][s.chain - 1];
  ring(p.position, { radius: s.chain * 0.32 + 1, color });
  emit('star', p.position, { color, count: s.chain * 3, up: 3 });
  playXylo(s.chain + 1, p.position);
  if (s.chain === 5) burstConfetti(p.position, 18, 4);
  debugInfo.stunt = { slot: p.slot, kind: k, chain: s.chain };
}
export function Stunts() {
  const last = useRef(-10);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const t = gameClock.time;
    const { editing, watching } = useStudio.getState();
    for (const p of players.values()) {
      if (!playing(p) || editing.includes(p.slot) || watching.includes(p.slot)) continue;
      const s = status(p),
        { x, z, id } = location(useJourney.getState().island, p.position);
      const ride = vehicleOf.has(p);
      const tile = id === -3 ? groundPiece(x, z) : -1;
      if (ride && !s.ride && (s.air || s.land > t - 0.72)) {
        const dino = [...pets].some((d) => d.slot === p.slot && !d.entry.enabled);
        stunt(p, dino ? 'saddle' : 'pilot');
      }
      if (!p.grounded && !ride && p.position.y > 3.1 && !s.over) {
        for (const w of wagons)
          if (w.id.toLowerCase().includes('truck') && Math.hypot(center(w).x - p.position.x, center(w).z - p.position.z) < 1.88)
            s.over = true;
      }
      if (p.grounded && s.air && !ride) {
        if (s.over) stunt(p, 'truck');
        if (p.position.y > 2.05 && Math.hypot(p.velocity.x, p.velocity.z) < 3) stunt(p, 'roof');
        if (t - last.current < 0.21)
          for (const q of players.values()) {
            if (p !== q && playing(q) && t - status(q).land < 0.21 && q.position.distanceTo(p.position) < 5) {
              stunt(p, 'together');
              stunt(q, 'together');
            }
          }
        last.current = s.land = t;
      }
      if (p.grounded || ride) s.over = false;
      s.air = !p.grounded && !p.isLaunched() && p.velocity.y < -0.8;
      s.ride = ride;
      if (
        (tile === 5 || tile === 4) &&
        p.position.y < 1.38 &&
        Math.abs(z - 4 - Math.round((z - 4) / 2.08) * 2.08) < 0.19 &&
        Math.abs(p.velocity.z) > 2
      )
        stunt(p, 'tunnel');
      if (
        id === -2 &&
        Math.abs(x + 34) < 0.5 &&
        z < -17 &&
        z > -24 &&
        p.position.y > 1.3 &&
        p.position.y < (-z - 7) * 0.315 &&
        Math.abs(p.velocity.x) > 2
      )
        stunt(p, 'arch');
      if (ride || s.talent > t) continue;
      const animal = useGame.getState().players.find((q) => q.slot === p.slot)?.species,
        buttons = controls(p);
      if (
        animal === 'cat' &&
        id === -3 &&
        x < -27 &&
        x > -40 &&
        z > 2 &&
        z < 12 &&
        !p.grounded &&
        buttons.held.jump &&
        Math.hypot(buttons.x, buttons.z) > 0.65 &&
        Math.hypot(p.velocity.x, p.velocity.z) < 0.65
      ) {
        s.talent = t + 1.6;
        p.hop(10);
        emit('star', p.position, { count: 5 });
      }
      if (!buttons.pressed.noise && !buttons.pressed.bonk) continue;
      const toy = nearestItem(p.position, animal === 'dog' ? 10 : animal === 'cow' ? 7 : 3.6);
      if (animal === 'dog' && toy && !carried(p) && buttons.pressed.noise) {
        for (let j = 1; j <= 7; j++) emit('star', p.position.clone().lerp(toy.pos, j / 7), { count: 1, color: '#ffe46c' });
      }
      if (toy && (animal === 'goat' || animal === 'cow' || animal === 'pig' || animal === 'unicorn' || animal === 'unisheep')) {
        launch(toy, p, Math.sin(p.facing), Math.cos(p.facing), t, animal === 'goat' ? 16 : 7);
        if (animal === 'pig') toy.velocity.y = 1;
        if (animal === 'unicorn' || animal === 'unisheep') {
          toy.velocity.y = 12;
          burstConfetti(toy.pos, 15, 4);
        }
      }
      if (animal === 'duck' && p.swimming && carried(p)?.kind === 'bucket') carried(p)!.full = true;
      if (animal === 'sheep' || animal === 'unisheep')
        for (const q of players.values())
          if (q !== p && q.position.distanceTo(p.position) < 3 && playing(q) && !q.isLaunched() && controls(q).held.jump) {
            q.hop(13);
            stunt(q, 'bounce');
          }
      s.talent = t + 0.8;
    }
  }, -0.8);
  return null;
}
