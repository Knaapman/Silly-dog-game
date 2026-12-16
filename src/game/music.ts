import {location} from './worldspace';
import {players} from './runtime';
import { getBus } from './audio';
import { lands } from './lands/themes';
import { DREAM, VILLAGE, YARD, useJourney } from './islands/journey';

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
let envelope = 1;

function note(freq: number, at: number, dur: number, gain: number, type: OscillatorType, attack = 0.008, hold = 0) {
  const bus = getBus('music');
  if (!bus) return;
  gain*=envelope;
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

// Each group is one bar. The bass line and tune use scale degrees in the
// local major key (8 is the upper tonic, 9 is the next D in C). Dots leave
// space for footsteps, bells and animal sounds. All six tunes have an answer
// in the second eight bars, with a quiet bar before the start of the loop.
type Cue = {
  tonic: number;
  bpm: number;
  bass: string;
  bars: string[];
};
const outings: Record<number, Cue> = {
  [-9]: {
    // Springbos. A wooden whistle and an answering call a fifth above it.
    tonic: 62, bpm: 94, bass: '11451551',
    bars: '3.5..8 6..5.. 4.6.8. 7..5.. 3.5.68 6..3.. 5.2..3 1.....'.split(' ')
  },
  [YARD]: {
    // Toy hammers. The second player replies a beat later.
    tonic: 60,
    bpm: 112,
    bass: '1145152511642451',
    bars: [
      ...'3.5..3.. ..5.8... 6..54.3. 2....... 3.5..3.. ..6.8... 6.4..2.. 5.....2.'.split(' '),
      ...'3..58... ..5.3... 6..58..6 4.....3. 2.4..6.. 8...6.4. 5..32... 1.......'.split(' ')
    ]
  },
  [lands.dino.id]: {
    // A very large dinosaur and its tiny, higher-pitched companion. 6/8.
    tonic: 57,
    bpm: 92,
    bass: '6614645566412451',
    bars: [
      ...'6..3.5 6..... ..35.. 4..1.. 6..3.5 6...4. 2.3.2. 5.....'.split(' '),
      ...'6....8 9..8.. 6..4.. 5..... 4..2.4 6..8.. 7...5. 1.....'.split(' ')
    ]
  },
  [lands.farm.id]: {
    // A little porch song in D with alternating thumb bass.
    tonic: 62,
    bpm: 102,
    bass: '1141155114614251',
    bars: [
      ...'1.3.5..3 2.3.1... 4..56.4. 3....... 3.5.8..6 5.2...3. 5.4.2... 1.....2.'.split(' '),
      ...'3...5.8. 6.4..56. 8.6.3... 5....... 6.8..64. 2.4.6... 5...2.3. 1.......'.split(' ')
    ]
  },
  [lands.winter.id]: {
    // Snowflakes, a descending music-box waltz in E flat.
    tonic: 63,
    bpm: 81,
    bass: '1364152113642451',
    bars: [
      ...'8...5. 7.5.3. 6..... 4...6. 5.3... 2...5. 4.2... 1.....'.split(' '),
      ...'3.5.8. 7..... 6...8. 9.8.6. 4...2. 6..54. 5.2... 1.....'.split(' ')
    ]
  },
  [lands.beach.id]: {
    // Skipping stones. Syncopated pans above a soft, late bass.
    tonic: 59,
    bpm: 96,
    bass: '1465142514642451',
    bars: [
      ...'..3..5.8 ...6.4.. 3..5.6.. ..5..... ..3..5.8 ...9.8.. 6..4..2. 5.......'.split(' '),
      ...'..8.5..3 ..6.4... 3..6.8.. ..6..... 4..2..4. 6..8.6.. 5...2... 1.......'.split(' ')
    ]
  },
  [lands.carnival.id]: {
    // Carousel. Two little waltz phrases with a high whistle at the turn.
    tonic: 61,
    bpm: 117,
    bass: '1514145515334251',
    bars: [
      ...'5.3.1. 2...5. 3.5.8. 6..... 5.3.1. 4...6. 7.5.2. 5.....'.split(' '),
      ...'8.5.3. 7...5. 3.5.7. 9..... 8.6.4. 6...4. 5.2.7. 8.....'.split(' ')
    ]
  }
};

const major = [0, 2, 4, 5, 7, 9, 11];
function degree(cue: Cue, n: number) {
  return cue.tonic + major[(n - 1) % 7] + 12 * Math.floor((n - 1) / 7);
}

function outing(at: number, index: number, id: number, cue: Cue) {
  const eighth = 30 / cue.bpm;
  const beats = cue.bars[0].length,
    bar = Math.floor(index / beats),
    beat = index % beats;
  const chord = Number(cue.bass[bar]);
  const root = degree(cue, chord) - 24;
  const swing = id === YARD ? 0.19 : id === lands.farm.id ? 0.09 : 0;
  const t = at + (beat % 2) * eighth * swing;
  const digit = cue.bars[bar][beat];
  const pitch = digit === '.' ? 0 : degree(cue, Number(digit));
  const cadence = bar % 8 === 7;
  const pluck = (key: number, duration: number, level: number, delay = 0) => note(midi(key), t + delay, duration, level, 'triangle');
  function strum(volume: number, duration: number) {
    for (let k = 0; k < 3; k++) pluck(degree(cue, chord + k * 2) - 12, duration, volume, k * 0.013);
  }

  if (id === -9) {
    if (beat===0) pluck(root+12,0.64,0.051);
    if (pitch) note(midi(pitch),t,0.5,0.046,'sine',0.065,0.08);
    if (beat===3 && bar%2===1) note(midi(root+31),t+eighth*.55,0.27,0.022,'sine',0.055);
  } else if (id === lands.winter.id) {
    if (beat === 0) note(midi(root), t, 2.4, 0.046, 'sine', 0.15, 0.85);
    if (beat === 2 || (beat === 4 && !cadence)) pluck(degree(cue, chord + beat) - 12, 1.3, 0.037);
    if (pitch) {
      note(midi(pitch), t, 1.7, 0.048, 'sine', 0.018);
      note(midi(pitch) * 2.003, t, 1.16, 0.009, 'sine', 0.024);
    }
  } else if (id === lands.dino.id) {
    if (beat === 0 || (beat === 3 && !cadence)) {
      const f = midi(root + (beat === 3 ? 7 : 0));
      note(f, t, 0.79, 0.065, 'sine', 0.028, 0.13);
      note(f * 2, t, 0.23, 0.033, 'triangle', 0.017);
    }
    if (beat === 2 && !cadence) strum(0.016, 0.44);
    if (pitch) {
      note(midi(pitch), t, 0.82, 0.05, 'sine', 0.057, 0.144);
      if (bar % 4 === 1) note(midi(pitch + 12), t + eighth, 0.32, 0.021, 'sine', 0.031);
    }
  } else if (id === lands.carnival.id) {
    if (beat === 0) pluck(root, 0.66, 0.077);
    if ((beat === 2 || beat === 4) && !cadence) strum(0.021, 0.28);
    if (pitch) {
      note(midi(pitch), t, 0.56, 0.05, 'triangle', 0.048, 0.153);
      note(midi(pitch) * 2, t, 0.51, 0.017, 'sine', 0.054, 0.16);
      if (bar % 8 === 6 && beat === 4) note(midi(pitch + 12), t + eighth, 0.38, 0.016, 'sine', 0.047);
    }
  } else if (id === lands.beach.id) {
    if (beat === 0 || (beat === 5 && !cadence)) note(midi(root + (beat === 5 ? 7 : 0)), t, 0.61, 0.084, 'sine', 0.022, 0.08);
    if ((beat === 1 || beat === 4 || beat === 7) && !cadence) strum(0.017, 0.22);
    if (pitch) {
      note(midi(pitch), t, 0.65, 0.062, 'sine');
      note(midi(pitch) * 2.02, t, 0.31, 0.017, 'sine');
      note(midi(pitch) * 3, t, 0.14, 0.006, 'sine');
    }
  } else if (id === lands.farm.id) {
    if (beat === 0 || (beat === 4 && !cadence)) pluck(root + (beat === 4 ? 7 : 0), 0.63, 0.092);
    if (beat === 2 || (beat === 6 && !cadence)) strum(0.024, 0.39);
    if (pitch) {
      pluck(pitch, 0.45, 0.052);
      note(midi(pitch) * 1.003, t + 0.014, 0.6, 0.029, 'sine', 0.03);
    }
  } else {
    if (beat === 0 || (beat === 4 && !cadence)) pluck(root, 0.42, 0.082);
    if (beat === 2 || (beat === 6 && !cadence)) pluck(degree(cue, chord + 2) - 12, 0.25, 0.043);
    if (pitch) {
      note(midi(pitch), t, 0.42, 0.082, 'sine');
      note(midi(pitch) * 2.91, t, 0.102, 0.008, 'sine', 0.004);
    }
  }
  return eighth;
}

type Theme = 'park' | 'village' | 'dream' | number;
let theme: Theme = 'park';
// A walking player can change districts without ever changing the bus
// destination. Use one score on the TV. Keep it while one child is still
// there, even when the other child walks through a portal.
let candidate: Theme = 'park', since=0, changed=-10;
function scoreHere(world:number|null):Theme {
  return world === DREAM ? 'dream' : world === VILLAGE ? 'village' : world !== null && outings[world] ? world : 'park';
}
function schedule(at: number) {
  const anchor = useJourney.getState().island;
  const heard = new Set<Theme>();
  if(anchor!==null && anchor<0){
    for(const p of players.values()) if(!p.bot&&!p.asleep) heard.add(scoreHere(location(anchor,p.position).id));
  }
  const next=heard.has(theme)?theme:heard.values().next().value??scoreHere(anchor);
  if(candidate!==next || since>at){candidate=next;since=at;}
  const elapsed=at-since;
  // Let the last notes ring into the new motif. Brief excursions across
  // a boundary should not restart a tune.
  if(next!==theme && elapsed>=1.15){
    theme=next;changed=at;step=0;
  }
  envelope=next===theme ? Math.min(1,.34+Math.max(0,at-changed)*.56):Math.max(.16,1-elapsed*.77);
  if (typeof theme === 'number') {
    const cue = outings[theme];
    const duration = outing(at, step, theme, cue);
    step = (step + 1) % (cue.bars.length * cue.bars[0].length);
    return duration;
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
