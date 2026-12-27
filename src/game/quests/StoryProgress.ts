import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';

type Step = {
  area: number;
  hint: string;
  action: 'call' | 'jump' | 'grab' | 'run';
  object: 'letter' | 'berry' | 'cake' | 'spool' | 'bow' | 'gate' | 'kite';
  spots: [number, number][];
};
export type Story = 'story1' | 'story2';

// Coordinates belong to the destination district. Only the renderer needs
// to know which district the family most recently entered on the map.
export const stories: Record<Story, Step[]> = {
  story1: [
    { area: -1, hint: 'Roep naar Beer bij de uitnodiging.', action: 'call', object: 'letter', spots: [[-8.5, 21]] },
    { area: -5, hint: 'Spring naar drie aardbeien op de boerderij.', action: 'jump', object: 'berry', spots: [[-9, 14], [-5, 17], [-1, 14]] },
    { area: -1, hint: 'Roep bij de taart om de kaarsjes uit te blazen!', action: 'call', object: 'cake', spots: [[-8.5, 21]] }
  ],
  story2: [
    { area: -3, hint: 'Pak de klos op de bouwplaats.', action: 'grab', object: 'spool', spots: [[4, 16]] },
    { area: -9, hint: 'Ren door de drie strikken in het bos.', action: 'run', object: 'bow', spots: [[9, 10], [13, 14], [17, 10]] },
    { area: -7, hint: 'Neem een aanloop door de strandpoorten.', action: 'run', object: 'gate', spots: [[4, 18], [9, 18], [14, 18]] },
    { area: -7, hint: 'Spring om je vlieger op te laten!', action: 'jump', object: 'kite', spots: [[14, 18]] }
  ]
};

const key = 'stories:v1';
type Progress = { stage: number; mask: number };
type Family = Record<Story, Progress> & { active: Story | null };
export const finishedStory = (id: Story, p: Progress) => p.stage === stories[id].length;
function read(id: Story, p?: Progress) {
  const stage = p?.stage;
  if (stage == null || !Number.isInteger(stage) || stage < 0 || stage > stories[id].length) return { stage: 0, mask: 0 };
  const step = stories[id][stage];
  const max = (1 << (step?.spots.length ?? 0)) - 1;
  const mask = p?.mask ?? 0;
  // Only consecutive gates can be completed. Reject a broken save that
  // otherwise leaves every remaining gate waiting on another one.
  const order = step?.object !== 'gate' || (mask & (mask + 1)) === 0;
  return { stage, mask: Number.isInteger(mask) && mask >= 0 && mask < max && order ? mask : 0 };
}
function restore(data?: Family | null): Family {
  const story1 = read('story1', data?.story1);
  const story2 = read('story2', data?.story2);
  const id = data?.active;
  const active = (id === 'story1' || id === 'story2') && !finishedStory(id, { story1, story2 }[id]) ? id : null;
  return { story1, story2, active };
}
export const useStories = create<Family>(() => restore(loadJson(key)));
function save(change: Partial<Family>) {
  useStories.setState(change);
  saveJson(key, useStories.getState());
}
export function resetStories() {
  removeKey(key);
  useStories.setState(restore());
}
export function pauseStories() {
  if (useStories.getState().active) save({ active: null });
}
export function startStory(id: Story) {
  const p = useStories.getState()[id];
  const next = finishedStory(id, p) ? { stage: 0, mask: 0 } : p;
  save({ active: id, [id]: next });
  return stories[id][next.stage].area;
}
export function collectStorySpot(id: Story, index: number) {
  const { stage, mask } = useStories.getState()[id];
  const full = (1 << stories[id][stage].spots.length) - 1;
  const next = mask | (1 << index);
  save({ [id]: next === full ? { stage: stage + 1, mask: 0 } : { stage, mask: next } });
}
