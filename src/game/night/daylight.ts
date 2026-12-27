import type { Settings } from '../settings';

const ease = (n: number) => {
  const u = Math.min(1, Math.max(0, n));
  return u * u * (3 - 2 * u);
};

// 120 seconds of day, 40 of sunset, 100 of moonlight, 40 of sunrise.
// Only the shared World Park clock advances. A fixed sky freezes its hand.
export const cycleSeconds = 300;
export class Daylight {
  age = 0;
  dusk = 0;
  level = 0;
  moon = .5;
  phase: 'day' | 'sunset' | 'night' | 'sunrise' = 'day';

  tick(dt: number, setting: Settings['night']) {
    if (setting === 'auto') this.age += dt;
    const t = setting === 'auto' ? this.age % cycleSeconds : setting === 'night' ? 210 : 0;
    this.phase = t < 120 ? 'day' : t < 160 ? 'sunset' : t < 260 ? 'night' : 'sunrise';
    const evening = Math.min(t - 120, 300 - t);
    this.dusk = ease(evening / 22);
    this.level = ease((evening - 16) / 24);
    this.moon = Math.min(1, Math.max(0, (t - 136) / 148));
  }
}

// One scene owns the clock. The light rig, village and rides only sample it.
export const parkClock = new Daylight();
export const nightLight: Readonly<Pick<Daylight, 'dusk' | 'level' | 'moon' | 'phase'>> = parkClock;
