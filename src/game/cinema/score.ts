import { getAudioState, getBus, playBoing, playGiggle, playSlideWhistle, playWhoosh, playSplash } from '../audio';
import { cut, impact } from './reel';

// A rising minor arpeggio, breath before the impact, then a short major
// answer. Cue each note from the film clock so pauses never build a backlog.
const melody = [50, 57, 62, 65, 69, 65, 69, 72, 76, 77, 81, 82, 81, 82, 81, 0,
  38, 0, 0, 0, 0, 0, 57, 62, 66, 69, 74, 0, 69, 71, 74, 78, 81, 0, 74];
function note(pitch: number, bass: boolean) {
  const audio = getAudioState();
  if (!pitch || !audio.running || audio.muted || !audio.music) return;
  const channel = getBus('music');
  if (!channel) return;
  const { ctx, bus } = channel;
  const start = ctx.currentTime, end = start + (bass ? 0.31 : 0.19);
  const osc = ctx.createOscillator(), swell = ctx.createGain();
  osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  osc.type = bass ? 'sine' : 'triangle';
  swell.gain.setValueAtTime(0, start);
  swell.gain.linearRampToValueAtTime(bass ? 0.148 : 0.083, start + 0.021);
  swell.gain.exponentialRampToValueAtTime(0.0001, end);
  osc.connect(swell).connect(bus);
  osc.onended = () => { osc.disconnect(); swell.disconnect(); };
  osc.start(start);
  osc.stop(end);
}

export function score(prev: number, time: number, kind: string) {
  const beat = Math.floor(time / 0.175);
  if (prev === 0 || beat > Math.floor(prev / 0.175)) {
    note(melody[beat], false);
    if (beat % 4 === 0 && beat < 36) note(beat < 16 ? 38 : beat < 24 ? 33 : 50, true);
  }
  if (prev < 1.47 && time >= 1.47) playSlideWhistle('up');
  if (prev < impact && time >= impact) {
    if (kind === 'fish') playSplash();
    else playBoing(undefined, 0.74);
  }
  if (prev < cut && time >= cut) playWhoosh();
  if (prev < 5.2 && time >= 5.2) playGiggle();
}
