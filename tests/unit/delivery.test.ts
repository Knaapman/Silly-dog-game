import { it, expect, afterEach } from 'vitest';
import { Vector3 } from 'three';
import { toy, load, toys, recycle, bay } from '../../src/game/play/items';
afterEach(() => toys.clear());
for (const capacity of [3, 4, 6])
  it('reserves and frees each of ' + capacity + ' visible cargo slots', () => {
    const w = { id: 'test', unit: { x: 1, z: 2, yaw: 1.2 }, offset: { x: 128, z: 0 }, rear: 1, capacity };
    const items = Array.from({ length: capacity + 1 }, () => toy('apple', new Vector3()));
    items.forEach((i, j) => {
      toys.add(i);
      expect(load(i, w)).toBe(j < capacity);
    });
    expect(new Set(items.filter((i) => i.car).map((i) => i.index)).size).toBe(capacity);
    const last = items[capacity];
    expect(last.car).toBeNull();
    recycle(items[1], 5);
    expect(load(last, w)).toBe(true);
    expect(last.pos).toEqual(bay(w, 1));
    expect(last.pos.x).toBeGreaterThan(125);
  });
