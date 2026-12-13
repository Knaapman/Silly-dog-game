import { afterEach, expect, it, vi } from 'vitest';
import { loadJson, saveJson, useSaveWarning } from '../../src/game/storage';

afterEach(() => {
  vi.unstubAllGlobals();
  useSaveWarning.setState(false);
});

it('leaves room for later discoveries when a photo would fill storage', () => {
  const values = new Map<string, string>();
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => values.get(key),
      setItem(key: string, value: string) {
        if (value.length > 33000) throw new Error('quota');
        values.set(key, value);
      }
    }
  });
  expect(saveJson('memory:0:wake', 'first')).toBe(true);
  expect(saveJson('memory:0:bounce', 'a'.repeat(1000))).toBe(false);
  expect(useSaveWarning.getState()).toBe(true);
  expect(saveJson('village:v1', ['wake', 'bounce'])).toBe(true);
  expect(loadJson('memory:0:wake')).toBe('first');
  expect(loadJson('memory:0:bounce')).toBeUndefined();
  expect(loadJson('village:v1')).toEqual(['wake', 'bounce']);
});
