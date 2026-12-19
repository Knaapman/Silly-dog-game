import type { Run } from './state';

// Sides are relative to the starting flags, looking toward the finish.
// The firefly course mirrors the other two treetop routes.
export function routeCue(run: Pick<Run, 'id' | 'level' | 'checkpoint' | 'mask' | 'secret' | 'finished'>, completed: boolean) {
  const { id, level, checkpoint, mask, secret, finished } = run;
  const goldLeft = id === -9 && (level === 2 ? checkpoint !== 1 : checkpoint === 1);
  const pinkRight = (level === 2 && (id === -9 || id === -5)) || (id === -8 && level > 1);
  const pinkSection = id === -5 && level === 1 ? 2 : 1;
  const showGold = !finished && !(mask & (1 << checkpoint));
  const showPink = !finished && !secret && checkpoint === pinkSection && (level === 1 || completed);
  return {
    gold: showGold ? (goldLeft ? 'links' : 'rechts') : null,
    pink: showPink ? (pinkRight ? 'rechts' : 'links') : null
  };
}
