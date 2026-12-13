import { Vector3, type Group } from 'three';
import { playGiggle, playBoing } from '../audio';
import { burstConfetti, emit } from '../fx';
import { waitingAtCart } from './encore';
import { debugInfo, players, type PlayerRuntime } from '../runtime';
import { gameClock } from '../clock';
import { discover } from './book';
import { rememberFlip } from './stunt';

type Cart = {
  x: number;
  z: number;
  yaw: number;
  riders: PlayerRuntime[];
  waiting: boolean;
  grandpaCall: number;
  grandpaAboard: boolean;
};
export const newTrip = () => ({
  phase: 'home' as 'home' | 'riding' | 'leap' | 'bounce' | 'return',
  start: -100,
  photographed: false,
  encore: false,
  from: new Vector3(),
  seat: new Vector3(),
  mat: new Vector3(12, 0.53, 1)
});

// The passenger is decorative. Both seats and the steering stay with the children.
export function takingGrandpa(trip: ReturnType<typeof newTrip>, model: Group, home: Vector3) {
  const cart = debugInfo.cart as Cart | undefined;
  const t = gameClock.time;
  if (!cart) return false;
  const { riders, x, z, yaw } = cart;
  const move = (phase: typeof trip.phase) => {
    trip.start = t;
    trip.phase = phase;
    if (phase !== 'riding') trip.encore = false;
    trip.from.copy(model.position);
    cart.grandpaAboard = phase === 'riding';
  };
  if (trip.encore && waitingAtCart(players.values(), home, riders.length) === 'home') {
    move('home');
    model.position.copy(home);
    model.rotation.set(0, 0, 0);
    model.scale.setScalar(1);
    return false;
  }
  if (cart.waiting) {
    const action = waitingAtCart(players.values(), home, riders.length);
    if (action === 'wave') {
      model.position.set(x + 1.14 * Math.sin(yaw), 1.48 + 0.08 * Math.sin(t * 7), z + 1.14 * Math.cos(yaw));
      model.rotation.set(0, yaw + 0.46 * Math.sin(t * 2), 0.12 * Math.sin(t * 5));
      model.scale.setScalar(0.62);
      return true;
    }
    cart.waiting = false;
    if (action === 'home') {
      model.position.copy(home);
      model.rotation.set(0, 0, 0);
      model.scale.setScalar(1);
    } else {
      // Already seated. Neither fill a child's seat nor award the taxi photo just for boarding.
      move('riding');
      trip.encore = true;
      trip.start -= 0.85;
      playGiggle(model.position);
    }
  }
  if (trip.phase === 'home') {
    if (!riders.length || t - cart.grandpaCall > 0.16 || cart.grandpaCall <= trip.start) return false;
    move('riding');
    playGiggle(home);
    for (const p of riders) discover('taxi', p.slot);
  }
  if (trip.phase === 'riding' && (!riders.length || t - trip.start > 42)) move('return');
  const age = t - trip.start;
  function arc(to: Vector3, seconds: number, height: number) {
    const u = Math.min(1, age / seconds);
    model.position.lerpVectors(trip.from, to, u);
    model.position.y += 4 * height * u * (1 - u);
    return u;
  }
  if (trip.phase === 'riding') {
    const u = arc(trip.seat.set(x + 1.14 * Math.sin(yaw), 1.48 + 0.08 * Math.sin(t * 7), z + 1.14 * Math.cos(yaw)), 0.85, 4);
    model.rotation.set(0, yaw * u, 0.11 * Math.sin(t * 5));
    model.scale.setScalar(1 - 0.38 * u);
    if (u === 1 && Math.hypot(x - 12, z - 1) < 3.65) move('leap');
  } else if (trip.phase === 'leap') {
    if (arc(trip.mat, 0.48, 1.56) === 1) {
      move('bounce');
      trip.photographed = false;
      playBoing(trip.mat, 0.72);
      burstConfetti(trip.mat, 26, 4);
    }
  } else if (trip.phase === 'bounce') {
    const u = arc(trip.mat, 1.68, 5.25);
    if (u >= 0.45 && !trip.photographed) {
      trip.photographed = true;
      rememberFlip();
    }
    model.rotation.set(2 * Math.PI * u, 0, 0.18 * Math.sin(t * 7));
    model.scale.setScalar(0.62 + 0.23 * Math.sin(Math.PI * u));
    if (u === 1) {
      move('return');
      playBoing(trip.mat, 1.4);
    }
  } else {
    const u = arc(home, 1.65, 7.3);
    model.scale.setScalar(0.62 + 0.38 * u);
    model.rotation.set(0, 0, 0.24 * Math.sin(t * 5) * (1 - u));
    if (u === 1) {
      move('home');
      playGiggle(home);
      emit('heart', home, { count: 7, color: '#ff6590' });
      return false;
    }
  }
  return true;
}
