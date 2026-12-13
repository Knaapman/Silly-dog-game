import { starPad, shootingStar, duckRainbow } from '../../src/game/lands/fair-art';
import { rocket } from '../../src/game/yard/toys';
import { expect, test } from 'vitest';
import { newSong, onStar, chime } from '../../src/game/lands/star-shot';

test('Bonus melody only advances from the lit pad with no deadline or penalty', () => {
  const s = newSong();
  expect(onStar(s, 0, -5.7)).toBe(false);
  expect(onStar(s, -3.6, -4)).toBe(false);
  expect(onStar(s, -3.6, -5.7)).toBe(true);
  expect(chime(s, 0, 'dog')).toBe(true);
  expect(chime(s, 0, 'pig')).toBe(false);
  expect(onStar(s, -3.6, -5.7)).toBe(false);
  expect(onStar(s, 3.55, -6)).toBe(true);
  expect(chime(s, 1, 'dog')).toBe(true);
  expect(onStar(s, 0, -5.7)).toBe(true);
  expect(chime(s, 2, 'dog')).toBe(true);
  expect(s).toEqual({ note: 3, last: 'dog', duet: false });
  expect(onStar(s, 0, -5.7)).toBe(false);
  expect(chime(s, 3, 'pig')).toBe(false);
});
test('Different animals can share the song', () => {
  const s = newSong();
  chime(s, 0, 'dog');
  chime(s, 1, 'pig');
  chime(s, 2, 'pig');
  expect(s).toEqual({ note: 3, last: 'pig', duet: true });
});

test('The challenge props produce valid geometry', () => {
  for (const g of [rocket(), starPad(), shootingStar(), duckRainbow()]) {
    const count = g.getAttribute('position').count;
    expect(count).toBeGreaterThan(0);
    for (const name of ['position', 'normal', 'color']) {
      const attr = g.getAttribute(name);
      expect(attr.count).toBe(count);
      expect(attr.array.every(Number.isFinite)).toBe(true);
    }
    g.dispose();
  }
});
