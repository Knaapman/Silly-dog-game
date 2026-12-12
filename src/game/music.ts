import { getBus } from './audio';
import { DREAM, VILLAGE, useJourney } from './islands/journey';

// A tiny cheerful loop (I–vi–IV–V) played on a marimba-ish synth. Scheduled ahead on the
// AudioContext clock so it stays in time even when frames drop.

const BPM = 104;
const STEP = 60 / BPM / 2; // eighth notes
const STEPS_PER_BAR = 8;

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

// C4 = 60. null = rest. Two 4-bar phrases: question, answer.
const MELODY: (number | null)[] = [
  76,
  null,
  79,
  null,
  76,
  74,
  72,
  null,
  69,
  null,
  72,
  null,
  76,
  null,
  74,
  null,
  69,
  72,
  77,
  null,
  76,
  74,
  72,
  null,
  74,
  null,
  67,
  null,
  71,
  null,
  74,
  null,
  76,
  null,
  79,
  null,
  81,
  79,
  76,
  null,
  69,
  null,
  72,
  74,
  76,
  null,
  72,
  null,
  77,
  null,
  76,
  null,
  74,
  null,
  72,
  69,
  71,
  null,
  74,
  null,
  72,
  null,
  null,
  null
];

const BASS_ROOTS = [48, 45, 41, 43, 48, 45, 41, 43];

let timer: number | null = null;
let nextTime = 0;
let step = 0;

function note(freq: number, at: number, dur: number, gain: number, type: OscillatorType, attack = 0.008, hold = 0) {
  const bus = getBus('music');
  if (!bus) return;
  const { ctx, bus: out } = bus;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(gain, at + attack);
  if (hold) g.gain.linearRampToValueAtTime(gain * 0.83, at + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
}

function tick(at: number, index: number) {
  const bar = Math.floor(index / STEPS_PER_BAR) % BASS_ROOTS.length;
  const inBar = index % STEPS_PER_BAR;
  const m = MELODY[index % MELODY.length];
  if (m != null) {
    note(midi(m), at, 0.32, 0.075, 'sine');
    note(midi(m + 12), at, 0.12, 0.025, 'triangle');
  }
  const root = BASS_ROOTS[bar];
  if (inBar === 0 || inBar === 4) note(midi(root), at, 0.35, 0.11, 'triangle');
  if (inBar === 6) note(midi(root + 12), at, 0.2, 0.07, 'triangle');
  // soft chord stab on the off-beats
  if (inBar === 2 || inBar === 6) {
    const third = bar % 4 === 1 ? 3 : 4; // the vi chord is minor
    [root + 24, root + 24 + third, root + 31].forEach((n) => note(midi(n), at, 0.14, 0.018, 'square'));
  }
}

// Sixteen bars in G. The first four columns are the bass and three strings.
// The last eight are the tune, with 0 for a rest. The second half answers
// the plucks with a softer, longer whistle and leaves the last bar open.
const stroll = [
  [43, 55, 59, 62, 71, 0, 74, 76, 0, 74, 71, 0],
  [47, 54, 59, 62, 66, 0, 0, 67, 69, 0, 0, 0],
  [40, 55, 59, 64, 64, 67, 71, 0, 0, 69, 67, 0],
  [38, 54, 57, 62, 66, 0, 69, 0, 0, 0, 0, 0],
  [48, 55, 60, 64, 72, 0, 76, 79, 0, 76, 72, 0],
  [45, 57, 60, 64, 69, 0, 0, 0, 72, 0, 0, 71],
  [38, 54, 57, 60, 69, 0, 66, 69, 74, 0, 72, 0],
  [43, 55, 59, 62, 71, 0, 67, 0, 0, 0, 0, 0],
  [43, 55, 59, 62, 0, 71, 74, 0, 76, 0, 0, 74],
  [38, 54, 57, 62, 69, 0, 0, 0, 66, 0, 69, 0],
  [40, 55, 59, 64, 71, 0, 0, 0, 0, 0, 0, 0],
  [48, 55, 60, 64, 67, 0, 72, 0, 76, 0, 0, 0],
  [43, 55, 59, 62, 74, 0, 0, 0, 71, 0, 0, 0],
  [48, 55, 60, 64, 72, 0, 0, 71, 67, 0, 64, 0],
  [38, 54, 57, 60, 66, 0, 69, 0, 0, 0, 0, 66],
  [43, 55, 59, 62, 67, 0, 0, 0, 0, 0, 0, 0]
];

function village(at: number, index: number) {
  const eighth = 60 / 109 / 2;
  const bar = Math.floor(index / 8),
    beat = index % 8;
  const row = stroll[bar];
  const short = bar % 4 === 3;
  const t = at + (beat % 2 ? eighth * 0.14 : 0); // a lilt without moving the bar line
  if (beat === 0 || (beat === 4 && !short)) {
    note(midi(row[0] + (beat === 4 ? 7 : 0)), t, 0.59, 0.093, 'triangle');
  }
  if (beat === 2 || (beat === 6 && !short)) {
    for (let i = 1; i <= 3; i++) note(midi(row[i]), t + i * 0.011, 0.27, 0.029, 'triangle');
  }
  const pitch = row[beat + 4];
  if (pitch) {
    const whistle = bar >= 8 && !row[beat + 5];
    if (whistle) {
      note(midi(pitch), t, 0.7, 0.062, 'sine', 0.052, 0.23);
      note(midi(pitch + 12), t + 0.023, 0.45, 0.009, 'sine', 0.055, 0.19);
    } else {
      note(midi(pitch), t, 0.51, 0.079, 'sine');
      note(midi(pitch + 12), t, 0.13, 0.019, 'triangle', 0.003);
    }
  }
  return eighth;
}

// A music box in 6/8, above slowly swelling chords. The last three
// columns are chimes on eighths 1, 3 and 4. A quiet echo fills the gaps.
const drift = [
  [40, 55, 59, 62, 76, 0, 71],
  [48, 55, 60, 64, 0, 67, 74],
  [43, 55, 59, 62, 71, 0, 0],
  [38, 54, 57, 62, 0, 0, 69],
  [40, 55, 59, 64, 67, 71, 76],
  [48, 55, 60, 64, 79, 0, 0],
  [45, 55, 60, 64, 76, 0, 74],
  [38, 54, 57, 62, 0, 0, 0],
  [43, 55, 59, 62, 74, 0, 79],
  [47, 54, 59, 62, 0, 0, 78],
  [48, 55, 59, 64, 76, 74, 71],
  [43, 55, 59, 62, 0, 0, 0],
  [45, 55, 60, 64, 72, 0, 76],
  [38, 54, 57, 62, 74, 0, 69],
  [43, 55, 59, 62, 67, 0, 0],
  [43, 55, 59, 62, 0, 0, 0]
];

function dream(at: number, index: number) {
  const row = drift[Math.floor(index / 6)],
    beat = index % 6;
  if (beat === 0) {
    note(midi(row[0]), at, 3.8, 0.063, 'sine', 0.47, 1.34);
    for (let i = 1; i <= 3; i++) note(midi(row[i]), at + i * 0.062, 3.25, 0.027, 'sine', 0.68, 0.96);
  }
  const n = beat === 0 ? row[4] : beat === 2 ? row[5] : beat === 3 ? row[6] : 0;
  if (n) {
    note(midi(n), at, 2.4, 0.052, 'sine', 0.022);
    note(midi(n) * 2.01, at, 0.74, 0.012, 'sine', 0.012);
    note(midi(n), at + 0.61, 1.93, 0.014, 'sine', 0.041);
  }
  return 60 / 72 / 2;
}

type Theme = 'park' | 'village' | 'dream';
let theme: Theme = 'park';
function schedule(at: number) {
  const world = useJourney.getState().island;
  const next = world === DREAM ? 'dream' : world === VILLAGE ? 'village' : 'park';
  if (next !== theme) {
    theme = next;
    step = 0;
  }
  if (theme === 'park') tick(at, step);
  const duration = theme === 'dream' ? dream(at, step) : theme === 'village' ? village(at, step) : STEP;
  const period = theme === 'dream' ? drift.length * 6 : theme === 'village' ? stroll.length * 8 : MELODY.length;
  step = (step + 1) % period;
  return duration;
}

export function startMusic() {
  if (timer != null) return;
  const bus = getBus('music');
  if (!bus || bus.ctx.state !== 'running') return;
  nextTime = bus.ctx.currentTime + 0.1;
  timer = window.setInterval(() => {
    const b = getBus('music');
    if (!b) return;
    // After the tab was hidden, skip ahead instead of firing a burst of stale notes.
    if (nextTime < b.ctx.currentTime - 0.2) nextTime = b.ctx.currentTime + 0.05;
    while (nextTime < b.ctx.currentTime + 0.15) {
      nextTime += schedule(nextTime);
    }
  }, 30);
}

export function stopMusic() {
  if (timer != null) window.clearInterval(timer);
  timer = null;
}

export function isMusicScheduled() {
  return timer != null;
}
