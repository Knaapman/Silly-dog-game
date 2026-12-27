import { afterEach, describe, expect, it } from 'vitest';
import { Mesh } from 'three';
import { Desk } from '../../src/game/drawing/desk';
import { activeDrawing, album, bringToLife, chooseDrawing, clearDrawings, readAlbum, saveDraft, takeBirth } from '../../src/game/drawing/gallery';
import { makeDrawing } from '../../src/game/drawing/model';
import { draw, hasPaint, isSketch, magic, paper, size, stamps } from '../../src/game/drawing/sketch';

afterEach(clearDrawings);

describe('drawing desk', () => {
  it('offers different animals on successive visits even with a full book and a draft', () => {
    const saved = [];
    for (let i = 0; i < 6; i++) {
      const desk = new Desk(null, 0);
      desk.surprise(saved);
      saved.push(desk.sheet);
    }
    const desk = new Desk(saved[0], 0);
    desk.surprise(saved);
    const draft = desk.sheet;
    const reopened = new Desk(draft, 0);
    reopened.surprise(saved);
    const unique = new Set([...saved, draft, reopened.sheet].map(s => s.pixels.join('')));
    expect(unique.size).toBe(8);
    reopened.undo();
    expect(reopened.sheet).toEqual(draft);
  });
  it('uses one undo step per stroke even for long, mirrored swipes', () => {
    const d = new Desk(null, 0);
    d.brush.mirror = true;
    d.move(1, 0);
    d.tap();
    d.move(1, 23);
    d.move(1, 49);
    d.tap();
    expect(d.down).toBe(false);
    for (let i = 0; i < size; i++) {
      expect(d.sheet.pixels[size * i + 1]).toBe(d.brush.color);
      expect(d.sheet.pixels[size * i + size - 2]).toBe(d.brush.color);
    }
    d.undo();
    expect(hasPaint(d.sheet)).toBe(false);
    d.undo(true);
    expect(hasPaint(d.sheet)).toBe(true);
    d.setTool('fill');
    d.move(24, 24);
    d.tap();
    expect(d.sheet.pixels.every(Boolean)).toBe(true);
    d.setTool('eraser');
    d.tap();
    expect(d.sheet.pixels[24 * size + 24]).toBe(0);
  });
  it('keeps partially off-page stamps inside the paper and preserves the original', () => {
    const original = magic(1);
    const d = new Desk(original, 1);
    for (const id of stamps) {
      d.setTool(id);
      d.move(48, 47);
      d.tap();
      expect(d.down).toBe(false);
      expect(isSketch(d.sheet)).toBe(true);
    }
    expect(original).toEqual(magic(1));
  });
});

it('keeps six friends, a draft and one seat-specific birth, including explicit replacement', () => {
  const d = magic(3);
  expect(bringToLife(0, paper())).toBe(false);
  for (let i = 0; i < 6; i++) expect(bringToLife(0, magic(i))).toBe(true);
  const first = album(0).drawings[0];
  saveDraft(0, d);
  expect(bringToLife(0, d)).toBe(false);
  expect(album(0).drawings[0]).toBe(first);
  expect(album(0).draft).toEqual(d);
  expect(bringToLife(0, d, 0)).toBe(true);
  const saved = activeDrawing(0);
  expect(takeBirth(1, saved)).toBe(false);
  expect(takeBirth(0, saved)).toBe(true);
  expect(takeBirth(0, saved)).toBe(false);
  d.pixels.fill(0);
  expect(saved).toEqual(magic(3));
  expect(album(0).draft).toBeNull();
  expect(album(1).drawings).toHaveLength(0);
  expect(readAlbum(JSON.parse(JSON.stringify(album(0))))).toEqual(album(0));
  chooseDrawing(0, -1);
  expect(activeDrawing(0)).toBeUndefined();
  expect(album(0).drawings).toHaveLength(6);
  clearDrawings();
  expect(album(0)).toEqual(readAlbum(null));
});

it('rejects invalid colours, indices and dimensions, preserving a valid neighbour', () => {
  const valid = magic(3);
  const bad = magic(4);
  bad.colors[2] = 'url(broken)';
  expect(isSketch(bad)).toBe(false);
  expect(isSketch({ ...valid, width: 999 })).toBe(false);
  expect(isSketch({ ...valid, pixels: new Array(size * size) })).toBe(false);
  expect(isSketch({ ...valid, pixels: [9, ...valid.pixels.slice(1)] })).toBe(false);
  expect(readAlbum({ drawings: [bad, valid], active: 1, draft: bad })).toEqual({ drawings: [valid], active: 0, draft: null });
});

it('inflates exactly the painted shapes and generates bounded 3D geometry with a moving rig', () => {
  const one = paper();
  draw(one, { tool: 'brush', color: 2, width: 0, mirror: false }, { x: 0, y: 0 });
  const full = paper();
  full.pixels.fill(3);
  const counts = [one, magic(5), full].map(sketch => {
    const model = makeDrawing(sketch);
    const body = model.group.children[0];
    const mesh = body.children[0] as Mesh;
    mesh.geometry.computeBoundingBox();
    const box = mesh.geometry.boundingBox!;
    expect(box.min.z).toBeLessThan(0);
    expect(box.max.z).toBeGreaterThan(0);
    expect(box.max.x - box.min.x).toBeLessThan(2);
    const before = body.rotation.z;
    model.animate(1.46, 1, 1, true);
    expect(body.rotation.z).not.toEqual(before);
    const triangles = mesh.geometry.index!.count / 3;
    expect(triangles).toBeLessThan(10000);
    model.dispose();
    return triangles;
  });
  expect(counts[1]).toBeGreaterThan(counts[0]);
  expect(counts[2]).toBeGreaterThan(counts[1]);
});
