// The bridge is a row of short slopes, so paws feel the same dip as the
// planks and the loose hand ropes. Its lowest point leaves the lane open.
export const spanStart = -6,
  spanEnd = 26,
  bridgeZ = -18;
export const bridgeWidth = 5.4;
export const sag = (u: number) => 6 - 4.8 * u * (1 - u);
export const spans = Array.from({ length: 16 }, (_, i) => {
  const x = spanStart + i * 2,
    lo = sag(i / 16),
    hi = sag((i + 1) / 16);
  const tilt = Math.atan2(hi - lo, 2);
  return { x, lo, hi, tilt, length: Math.hypot(2, hi - lo) };
});

export const nestX = 30,
  nestZ = -18,
  nestHeight = 6,
  netHeight = 5.05,
  perchRadius = 2.2;
export const perches = [
  { x: 37, z: -18, y: 6.25, color: '#fc7850' },
  { x: 43.5, z: -18, y: 6.65, color: '#e95892' },
  { x: 43.5, z: -25, y: 6.4, color: '#8e6ae3' },
  { x: 37.5, z: -30, y: 6.75, color: '#2a99e0' },
  { x: 30, z: -28, y: 6.3, color: '#1cb895' }
];
export const trunks = [
  [30, -21],
  [43.5, -18],
  [37.5, -30],
  [30, -28]
];

export function makeFamily() {
  return {
    wake: perches.map(() => -1),
    returned: false,
    crowned: false,
    flight: -10,
    // These are individual runs. The chicks themselves belong to everyone.
    streaks: new Map<number, { last: number; count: number; step: number }>()
  };
}
export type Family = ReturnType<typeof makeFamily>;
export function footing(x: number, y: number, z: number) {
  if (Math.abs(x - nestX) < 4 && Math.abs(z - nestZ) < 4 && Math.abs(y - nestHeight) < 0.28) return 'home';
  return perches.findIndex((p) => Math.hypot(x - p.x, z - p.z) <= perchRadius + 0.08 && Math.abs(y - p.y) < 0.28);
}

// Players can run the circuit clockwise or backwards. Only the optional
// crown cares about touching the net. Missing or teaming up never costs a chick.
export function visit(f: Family, slot: number, place: number | 'home', t: number) {
  const run = f.streaks.get(slot);
  if (place === 'home') {
    if (run?.count !== 0) f.streaks.set(slot, { last: -1, count: 0, step: 1 });
    if (!f.wake.every((a) => a >= 0)) return;
    if (!f.crowned && run?.count === perches.length) {
      f.crowned = f.returned = true;
      f.flight = t;
      return 'crown';
    }
    if (!f.returned) {
      f.returned = true;
      f.flight = t;
      return 'family';
    }
    return;
  }
  if (place < 0) {
    f.streaks.delete(slot);
    return;
  }
  if (run && place !== run.last) {
    if (run.count === 0 ? place === 0 || place === perches.length - 1 : place === run.last + run.step) {
      if (!run.count) run.step = place === 0 ? 1 : -1;
      run.last = place;
      run.count++;
    } else f.streaks.delete(slot);
  }
  if (f.wake[place] === -1) {
    f.wake[place] = t;
    return 'wake';
  }
}

// When a child wants to replay, show the next jump in the world. The
// runner chooses the direction by jumping onto either end of the circuit.
export function nextStep(f: Family, slot: number) {
  const run = f.streaks.get(slot);
  if (!run || run.count === perches.length) return 'home';
  return run.count ? run.last + run.step : 'either';
}

// Close the shoulders of both wider landings without blocking either approach.
export const landingRails = [spanStart, spanEnd].flatMap(x =>
  [-1, 1].map(side => {
    const inner = bridgeWidth / 2 - 0.14;
    return { x, z: bridgeZ + side * (4 + inner) / 2, width: 0.16, depth: 4 - inner };
  })
);
