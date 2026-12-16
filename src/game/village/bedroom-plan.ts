// The two closest doorsteps belong to the first two players. The path between
// them is the mountain road. All four rooms remain open to visitors.
export const roomX = [-10, 10, -23, 23] as const;
export const roomZ = -31.1;
export const stations = [
  { item: 'paint', x: -3.76, z: 2.45 },
  { item: 'plush', x: -3.76, z: -1.42 },
  { item: 'photo', x: 0, z: -2.63 },
  { item: 'furniture', x: 3.76, z: -1.42 },
  { item: 'pet', x: 3.76, z: 2.45 }
] as const;
export type Station = (typeof stations)[number];
export type Bedroom = { paint: number; plush: number; furniture: number; photo: number | string | null };

// Unlocks cost nothing and cannot be spent. Different pacing gives the child
// something to try on a return visit, even after just one or two new finds.
export const unlocks = {
  paint: [0, 0, 2, 6],
  furniture: [0, 0, 3, 8],
  plush: [0, 0, 4, 7, 12]
};
export function nextItem(item: keyof typeof unlocks, current: number, discoveries: number) {
  return (current + 1) % unlocks[item].filter((n) => n <= discoveries).length;
}
export function readRoom(raw?: Partial<Bedroom> | null): Bedroom {
  const valid = (field: keyof typeof unlocks) => {
    const n = raw?.[field];
    return Number.isInteger(n) && n >= 0 && n < unlocks[field].length ? n : 0;
  };
  return {
    paint: valid('paint'),
    plush: valid('plush'),
    furniture: valid('furniture'),
    photo:
      typeof raw?.photo === 'string'
        ? /^[a-z]{2,20}$/.test(raw.photo)
          ? raw.photo
          : null
        : Number.isSafeInteger(raw?.photo) && raw.photo >= 0
          ? raw.photo
          : null
  };
}
export function roomStation(slot: number, position: { x: number; y: number; z: number }): Station | undefined {
  const x = position.x - roomX[slot],
    z = position.z - roomZ;
  if (position.y > 2.6 || Math.abs(z) > 4.44 || Math.abs(x) > 5.83) return;
  return stations.find((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < 1.8 ** 2);
}

// Alternate recent family shots and personal discoveries. Missing postcards
// (e.g. full storage) are skipped without decoding the entire album.
export function nextPicture(
  current: Bedroom['photo'],
  roll: readonly { id: number }[],
  album: readonly string[],
  available: (id: string) => boolean
) {
  const ids: (number | string)[] = [];
  for (let i = 1; i <= Math.max(roll.length, album.length); i++) {
    if (i <= roll.length) ids.push(roll[roll.length - i].id);
    if (i <= album.length) ids.push(album[album.length - i]);
  }
  for (const id of ids.slice(ids.indexOf(current) + 1)) {
    if (typeof id === 'number' || available(id)) return id;
  }
  return null;
}
