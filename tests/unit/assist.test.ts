import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  assistance,
  practice,
  resetAssistance,
  setSimpleControls,
  simpleControls,
  resetSimpleControls,
  grabScore,
  bufferSeconds,
  ledgeSeconds
} from '../../src/game/assist';

beforeEach(() => {
  resetAssistance();
  resetSimpleControls();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test('both children have their own grace period and remain at least as capable as in the original game', () => {
  for (let i = 0; i < 30; i++) {
    practice(0, 'retry');
    practice(1, 'success');
  }
  expect(assistance(0)).toBe(1);
  expect(assistance(1)).toBe(0);
  expect(assistance(2)).toBe(0.3);
  expect(bufferSeconds(assistance(1))).toBe(0.19);
  expect(ledgeSeconds(assistance(1))).toBe(0.14);
  expect(bufferSeconds(assistance(0))).toBeCloseTo(0.35);
  expect(ledgeSeconds(assistance(0))).toBeCloseTo(0.26);
  practice(0, 'success');
  expect(assistance(0)).toBeGreaterThan(0.9);
  resetAssistance(0);
  expect(assistance(0)).toBe(0.3);
  expect(assistance(1)).toBe(0);
});

test('three retries help reach a near-miss without stealing a better target or grabbing behind the player', () => {
  expect(grabScore(3.6, 1, 1, assistance(0))).toBe(-1);
  for (let i = 0; i < 3; i++) practice(0, 'retry');
  const help = assistance(0);
  expect(grabScore(3.6, 1, 1, help)).toBeGreaterThan(grabScore(2.5, 0.2, 1, help));
  expect(grabScore(1.7, -0.05, 1, help)).toBeGreaterThan(0);
  expect(grabScore(1.7, -1, 1, help)).toBe(-1);
  expect(grabScore(5, 1, 1, help)).toBe(-1);
  expect(grabScore(3.6, 1, 1, assistance(1))).toBe(-1);
});

test('simple controls persist per seat, with validation for corrupt data and separate resets', async () => {
  const values = new Map<string, string>();
  vi.stubGlobal('window', {
    location: { search: '' },
    localStorage: {
      getItem: (k: string) => values.get(k) ?? null,
      setItem: (k: string, v: string) => values.set(k, v),
      removeItem: (k: string) => values.delete(k)
    }
  });
  setSimpleControls(2, true);
  resetAssistance();
  expect(simpleControls(2)).toBe(true);
  vi.resetModules();
  const afterReload = await import('../../src/game/assist');
  expect([0, 1, 2, 3].map(afterReload.simpleControls)).toEqual([false, false, true, false]);
  afterReload.resetSimpleControls();
  expect(values.size).toBe(0);
  values.set('silly-park:simple-controls:v1', '[1,true,null,"true",true]');
  vi.resetModules();
  const corrupt = await import('../../src/game/assist');
  expect([0, 1, 2, 3, 4].map(corrupt.simpleControls)).toEqual([false, true, false, false, false]);
});
