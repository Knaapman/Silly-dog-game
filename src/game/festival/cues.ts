// The campaign and the replay pads use the same stage. Commands go to the
// mounted stage only, so starting a new park can't replay a previous show.
export type FestivalCue = 'lights' | 'music' | 'fireworks' | 'concert';
type Listener = (slot: number, kind: FestivalCue) => void;
const listeners = new Set<Listener>();
export function listenToFestival(listener: Listener) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function festivalCue(slot: number, kind: FestivalCue) {
  for (const listener of listeners) listener(slot, kind);
}

export const stage = {x: -34, z: 15};
export const controls = ['lights', 'music', 'fireworks'] as const;
export const buttonX = (i: number) => (i - 1) * 4;
const example = [0, 0, 1, 0, 1, 1, 0, 1];
// The two sprints are optional. A child who skipped one still gets a full
// eight-note show. A choice of zero is meaningful (blue).
export const choice = (choices: readonly number[], i: number) =>
  choices[i] === 0 || choices[i] === 1 ? choices[i] : example[i % 8];
