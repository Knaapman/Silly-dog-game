import { afterEach, describe, expect, it, vi } from 'vitest';
import { HATS, RACK_HATS } from '../../src/game/config';

afterEach(() => {
  vi.unstubAllGlobals();
});

async function loadProgress(stored?: string) {
  vi.resetModules();
  const saved = new Map<string, string>();
  if (stored != null) saved.set('silly-park:progress:v1', stored);
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => saved.get(k) ?? null,
      setItem: (k: string, v: string) => saved.set(k, v),
      removeItem: (k: string) => saved.delete(k)
    }
  });
  return { ...(await import('../../src/game/progress')), saved };
}

describe('hat choices and stars', () => {
  it('has seven wearable hats before the first star and counts real finds separately', async () => {
    const { useProgress } = await loadProgress();
    expect(RACK_HATS).toHaveLength(7);
    expect(new Set(HATS)).toEqual(new Set(['none', ...RACK_HATS]));
    expect(useProgress.getState().starsEver).toBe(0);
    for (let i = 0; i < 12; i += 1) useProgress.getState().addStar();
    expect(useProgress.getState().starsEver).toBe(12);
  });

  it('remembers stars between visits, and can be reset', async () => {
    const first = await loadProgress();
    for (let i = 0; i < 3; i += 1) first.useProgress.getState().addStar();
    const again = await loadProgress(first.saved.get('silly-park:progress:v1'));
    expect(again.useProgress.getState().starsEver).toBe(3);
    again.useProgress.getState().reset();
    expect(again.saved.has('silly-park:progress:v1')).toBe(false);
    expect(again.useProgress.getState().starsEver).toBe(0);
  });

  it('ignores nonsense in storage', async () => {
    const { useProgress } = await loadProgress('{"starsEver":"lots"}');
    expect(useProgress.getState().starsEver).toBe(0);
  });
});
