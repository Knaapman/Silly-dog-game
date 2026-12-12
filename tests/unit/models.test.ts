import { expect, test } from 'vitest';
import { COATS } from '../../src/game/coats';
import { SPECIES, PLAYER_COLORS } from '../../src/game/config';
import { body, paw, tail } from '../../src/game/player/bodies';
import { ear, face, pupil } from '../../src/game/player/portraits';

test('each playable coat produces finite shapes and surface colours', () => {
  for (const animal of SPECIES) {
    for (const coat of COATS[animal]) {
      const meshes = [body(animal, coat, PLAYER_COLORS[0]), face(animal, coat), pupil(animal),
        ear(animal, coat, -1), ear(animal, coat, 1), paw(animal, coat), tail(animal, coat)];
      for (const mesh of meshes) {
        expect(mesh.index!.count).toBeGreaterThan(0);
        const vertices = mesh.getAttribute('position').count;
        for (const name of ['position', 'normal', 'color']) {
          const attr = mesh.getAttribute(name);
          expect(attr.count).toBe(vertices);
          expect(attr.array.every(Number.isFinite)).toBe(true);
        }
        mesh.dispose();
      }
    }
  }
});
