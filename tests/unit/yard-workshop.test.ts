import { afterEach, expect, it } from 'vitest';
import { blocked, resetBuildings } from '../../src/game/yard/buildings';
import {
  aimed,
  bench,
  columns,
  columnX,
  crystalAngle,
  editTown,
  goals,
  hammer,
  height,
  machineX,
  occupies,
  onRoof,
  readTown,
  sampleX,
  station,
  tip,
  useTown
} from '../../src/game/yard/workshop';
import { colors, crystal, finder, piece, star, plan, rainbow } from '../../src/game/yard/workshop-art';

afterEach(resetBuildings);

it('restores valid toy blocks, never the hammer or a hidden sixth floor', () => {
  expect(readTown([[0, 1, '', hammer, -1, 3], {}, [3, 2, 1, 1, 2, 2], null, [4, 3.8, NaN]])).toEqual([
    [0, 1],
    [],
    [3, 2, 1, 1, 2],
    [],
    [4],
    [],
    []
  ]);
  expect(readTown(false)).toEqual(Array(columns).fill([]));
});

it('lets two players place and undo just one block at a time, keeping streets and the portal clear', () => {
  expect(editTown(2, hammer)).toBe(false);
  expect(editTown(-1, 0)).toBe(false);
  expect(editTown(0, hammer + 1)).toBe(false);
  for (let i = 0; i < columns; i++) {
    expect(station(columnX(i), bench.pads)).toEqual({ column: i, brush: -1 });
    for (let n = 0; n < height; n++) expect(editTown(i, n)).toBe(true);
    expect(editTown(i, 0)).toBe(false);
    expect(blocked(columnX(i), bench.z)).toBe(true);
  }
  expect(editTown(2, hammer)).toBe(true);
  expect(useTown.getState().town[2]).toEqual([0, 1, 2, 3]);
  expect(useTown.getState().town[3]).toEqual([0, 1, 2, 3, 4]);
  for (let k = 0; k <= hammer; k++) expect(station(sampleX(k), bench.paints)).toEqual({ column: -1, brush: k });
  expect(station(-14, 37)).toEqual({ column: -1, brush: -1 });
  for (let z = -40; z <= 40; z += 0.25) expect(blocked(0, z) || blocked(z, 0)).toBe(false);
  for (let z = 29; z <= 38; z++) expect(blocked(-14, z)).toBe(false);
  resetBuildings();
  expect(blocked(columnX(2), bench.z)).toBe(false);
});

it('keeps friends out of a growing stack and requires climbing the actual skyline', () => {
  for (const [i, { column, levels }] of goals.entries()) {
    const feet = { x: columnX(column), y: levels * bench.rise + 0.5, z: bench.z };
    for (let n = 0; n < levels; n++) {
      expect(onRoof(i, feet)).toBe(false);
      expect(occupies(column, { ...feet, y: n * bench.rise + 0.5 }, 1)).toBe(true);
      expect(editTown(column, 1)).toBe(true);
    }
    expect(onRoof(i, feet)).toBe(true);
    expect(occupies(column, feet, 1)).toBe(true);
    expect(occupies(column, { ...feet, z: bench.pads }, 1)).toBe(false);
    expect(onRoof(i, { ...feet, y: 0.5 })).toBe(false);
    expect(onRoof(i, { ...feet, x: feet.x + bench.pitch })).toBe(false);
  }
});

it('steps from a stationary gem to two moving targets that can be dug with keyboard diagonals', () => {
  for (const pit of [0, 1]) {
    for (let n = 0; n < 3; n++) {
      const chances = [false, false, false];
      for (let j = 0; j < 180; j++) {
        const a = crystalAngle(pit, n, j / 20),
          [x, z] = tip(a);
        expect(Math.hypot(x - machineX, z)).toBeCloseTo(Math.hypot(0.64, 4.22));
        const keyDirection = [Math.PI / 4, -Math.PI / 2, Math.PI * 0.75][n] * (pit ? 1 : -1);
        if (aimed(keyDirection, a, 0)) chances[n] = true;
      }
      expect(chances[n]).toBe(true);
    }
    expect(crystalAngle(pit, 0, 20)).toBe(crystalAngle(pit, 0, 1));
    expect(crystalAngle(pit, 1, 20)).not.toBe(crystalAngle(pit, 1, 1));
  }
  expect(aimed(0.45, 0, 0)).toBe(false);
  expect(aimed(0.45, 0, 1)).toBe(true);
  expect(aimed(-Math.PI, Math.PI - 0.05, 0)).toBe(true);
});

it('constructs complete meshes for all five buildable shapes, the eraser, the gems and the stars', () => {
  for (const model of [...colors.map((_, i) => piece(i)), crystal(), finder(), star(), plan(5), rainbow()]) {
    model.computeBoundingSphere();
    expect(model.boundingSphere?.radius).toBeGreaterThan(0.1);
    expect(model.attributes.position.count).toBe(model.attributes.color.count);
    model.dispose();
  }
});
