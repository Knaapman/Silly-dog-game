import { afterEach, expect, it, vi } from 'vitest';
import { discover, key, readFinds, useBook } from '../../src/game/village/book';
import { readFlip, useVillageMemory } from '../../src/game/village/memory';
import { rememberFlip, takeFlip } from '../../src/game/village/stunt';
import { decorMask, decorMesh } from '../../src/game/village/KeepsakeDecor';
import { loadJson } from '../../src/game/storage';
import { usePhotos } from '../../src/game/photo';

afterEach(() => {
  useBook.getState().reset();
  usePhotos.setState({ startedAt: null });
  vi.unstubAllGlobals();
});

it('remembers the stunt even when the camera is busy, restores built decorations and resets both', () => {
  const values = new Map<string, string>();
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k)
    }
  });
  values.set('silly-park:village:flip:v1', '"true"');
  expect(readFlip()).toBe(false);
  usePhotos.setState({ startedAt: 10 });
  rememberFlip();
  expect(takeFlip()).toBe(false);
  expect(readFlip()).toBe(true);
  expect(useVillageMemory.getState().flip).toBe(true);
  const loadedArt = () => decorMask(readFinds(loadJson(key)));
  discover('taxi', 0);
  expect(loadedArt()).toBe(0);
  discover('treehouse', 1);
  discover('water', 0);
  expect(loadedArt()).toBe(decorMask(['water', 'treehouse']));
  expect(loadedArt()).not.toBe(0);
  useBook.getState().reset();
  expect(readFlip()).toBe(false);
  expect(useVillageMemory.getState().flip).toBe(false);
  expect(loadedArt()).toBe(0);
});

it('paints every decoration into one mesh without changing physics', () => {
  expect(decorMesh(0)).toBeNull();
  const ids = ['cat', 'tower', 'dream', 'treehouse', 'water'] as const;
  const count = (bits: number) => {
    const mesh = decorMesh(bits)!;
    mesh.computeBoundingSphere();
    expect(Number.isFinite(mesh.boundingSphere?.radius)).toBe(true);
    const n = mesh.getAttribute('position').count;
    expect(mesh.getAttribute('color').count).toBe(n);
    mesh.dispose();
    return n;
  };
  const full = count(decorMask(ids));
  expect(full).toBe(ids.reduce((n, id) => n + count(decorMask([id])), 0));
});
