import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { useCampaign, canEnter, noteVisit, restoreCampaign } from '../../src/game/campaign/state';
import { readFinds, useBook, discover } from '../../src/game/village/book';
import { VILLAGE, DREAM, useJourney } from '../../src/game/islands/journey';
import { unlockedSpecies } from '../../src/game/stickers';
import { useProgress } from '../../src/game/progress';

const saved = new Map<string, string>();
afterEach(() => {
  vi.unstubAllGlobals();
});
beforeEach(() => {
  saved.clear();
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => saved.set(k, v),
      removeItem: (k: string) => saved.delete(k)
    }
  });
  useBook.getState().reset();
  useProgress.getState().reset();
  useCampaign.setState(restoreCampaign());
  useJourney.getState().visit(VILLAGE);
});
test('rejects unknown pages, duplicates and corrupt data', () => {
  expect(readFinds(null)).toEqual([]);
  expect(readFinds(['wake', 'wake', 4, '__proto__', 'cat', 'xxx', null])).toEqual(['wake', 'cat']);
});
test('Six discoveries leave the moon closed until its chapter, with travel after the first visit. Changing regions does not clear the old islands or award twice.', () => {
  const journey = useJourney.getState;
  journey().visit(0);
  journey().find(1);
  journey().visit(VILLAGE);
  expect(journey().win()).toBe(false);
  expect(journey().find(0)).toBe(false);
  expect(discover('ducks', 0)).toBe(true);
  expect(discover('ducks', 1)).toBe(false);
  expect(unlockedSpecies(0)).toContain('duck');
  discover('farm', 1);
  discover('dig', 0);
  discover('cart', 0);
  discover('mud', 0);
  journey().visit(DREAM);
  expect(journey().island).toBe(VILLAGE);
  discover('cat', 0);
  expect(canEnter(DREAM)).toBe(false);
  useCampaign.setState({ chapter: 5 });
  expect(canEnter(DREAM)).toBe(true);
  journey().visit(DREAM);
  expect(journey().island).toBe(VILLAGE);
  noteVisit(DREAM);
  expect(JSON.parse(saved.get('silly-park:village:v1')!)).toEqual(['ducks', 'farm', 'dig', 'cart', 'mud', 'cat']);
  expect(useProgress.getState().starsEver).toBe(2);
  journey().visit(DREAM);
  expect(journey().island).toBe(DREAM);
  journey().visit(0);
  expect(journey().found).toEqual([1]);
});

test('each child can collect the same photo, with one shared star and no stolen clue', () => {
  discover('wash',0);
  discover('cart',0);
  useBook.setState({owner:1,target:'ducks'});
  expect(discover('ducks',0)).toBe(true);
  expect(useBook.getState().target).toBe('ducks');
  expect(discover('ducks',1)).toBe(false);
  expect(useBook.getState().target).toBeNull();
  expect(useBook.getState().personal[1]).toEqual(['ducks']);
  expect(useBook.getState().personal[0]).toEqual(['wash','cart','ducks']);
  expect(useProgress.getState().starsEver).toBe(1);
  expect(JSON.parse(saved.get('silly-park:village:personal:v1')!)[1]).toEqual(['ducks']);
  useBook.getState().reset();
  expect(useBook.getState().personal[0]).toEqual([]);
  expect(saved.has('silly-park:village:personal:v1')).toBe(false);
});

test('both helpers see the sixth find together whichever child leads', () => {
  for (const [first,second] of [[1,0],[0,1]]) {
    useBook.getState().reset();
    useProgress.getState().reset();
    for(const id of ['wake','dig','mud','cart','ice'] as const) discover(id,first);
    expect(discover('water',first)).toBe(true);
    expect(discover('water',second)).toBe(false);
    expect(useBook.getState().last).toMatchObject({shared:true,slots:[first,second]});
    for(const slot of [0,1]) expect(useBook.getState().personal[slot]).toContain('water');
    expect(useProgress.getState().starsEver).toBe(2);
  }
});
