import { describe, expect, it } from 'vitest';
import * as art from '../../src/game/lands/dino-trails';

describe('Dinovallei walkways', () => {
  it('builds finite trail meshes inside the park and leaves room around the gates', () => {
    const fixed = [art.trails(), art.stage(), art.canopy(), art.longneck()];
    const palms = art.thickets.map(([x, z], i) => art.trees(i).translate(x, 0, z));
    let triangles = 0;
    for (const mesh of fixed.concat(palms)) {
      mesh.computeBoundingBox();
      const bounds = mesh.boundingBox!;
      expect(bounds.min.x).toBeGreaterThan(-55);
      expect(bounds.max.x).toBeLessThan(55);
      expect(bounds.min.z).toBeGreaterThan(-50);
      expect(bounds.max.z).toBeLessThan(50);
      expect(mesh.getAttribute('position').count).toBe(mesh.getAttribute('color').count);
      triangles += mesh.index!.count / 3;
      mesh.dispose();
    }
    expect(triangles).toBeLessThan(125000);
    for (const [x, z] of art.thickets) {
      expect(Math.abs(x)).toBeGreaterThan(7);
      expect(Math.abs(z)).toBeGreaterThan(7);
    }
  });
  it('avoids large gaps and steep steps on the short way up to the summit', () => {
    const steps = [...art.hops, art.summit];
    for (let i = 1; i < steps.length; i++) {
      const [x, y, z] = steps[i - 1];
      const [tx, ty, tz] = steps[i];
      expect(Math.hypot(tx - x, tz - z)).toBeLessThan(4.5);
      expect(ty - y).toBeLessThan(1.5);
    }
  });
});
