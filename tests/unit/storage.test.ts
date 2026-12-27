import { afterEach, expect, it, vi } from 'vitest';
import { loadJson, restartOnce, saveJson, useSaveWarning } from '../../src/game/storage';

it('starts the requested park from scratch once, leaving the device and other apps alone', () => {
  const store = Object.assign(Object.create({
    getItem(this: Storage, name: string) { return this[name] ?? null; },
    setItem(this: Storage, name: string, value: string) { this[name] = value; },
    removeItem(this: Storage, name: string) { delete this[name]; }
  }), {
    'silly-park:stories:v1': 'done', 'silly-park:progress:v1': '100',
    'silly-park:play:club:v1': 'full', 'silly-park:memory:0:bounce': 'old',
    'silly-park:switch-buttons:usb:pad': 'custom', 'silly-park:settings:v1': 'parent',
    'other:progress': 'kept'
  });
  restartOnce(store, '');
  expect(store.getItem('silly-park:stories:v1')).toBe('done');
  restartOnce(store, 'once');
  for (const key of ['stories:v1', 'progress:v1', 'play:club:v1', 'memory:0:bounce'])
    expect(store.getItem('silly-park:' + key)).toBeNull();
  expect(store.getItem('silly-park:settings:v1')).toBe('parent');
  expect(store.getItem('silly-park:switch-buttons:usb:pad')).toBe('custom');
  expect(store.getItem('other:progress')).toBe('kept');
  store.setItem('silly-park:stories:v1', 'beginning');
  restartOnce(store, 'once');
  expect(store.getItem('silly-park:stories:v1')).toBe('beginning');
});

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
