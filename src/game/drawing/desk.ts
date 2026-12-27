import { cloneSketch, draw, magic, paper, size, type Brush, type Point, type Sketch, type Tool } from './sketch';

const limit = (x: number) => Math.min(size - 1, Math.max(0, x));
const historySize = 16;

// Each mounted seat owns its cursor and its undo history. Painting mutates
// only this private paper, never an old picture in the book or a movie.
export class Desk {
  sheet: Sketch;
  brush: Brush = { color: 4, width: 1, tool: 'brush', mirror: false };
  cursor: Point = { x: 23, y: 23 };
  down = false;
  private undoStack: Sketch[] = [];
  private redoStack: Sketch[] = [];
  private seed: number;
  constructor(draft: Sketch | null, slot: number) {
    this.sheet = draft ? cloneSketch(draft) : paper();
    this.seed = slot + 1;
  }
  private remember() {
    this.undoStack.push(cloneSketch(this.sheet));
    if (this.undoStack.length > historySize) this.undoStack.shift();
    this.redoStack.length = 0;
  }
  undo(redo = false) {
    this.down = false;
    const stack = redo ? this.redoStack : this.undoStack;
    const to = redo ? this.undoStack : this.redoStack;
    const old = stack.pop();
    if (old) {
      to.push(this.sheet);
      this.sheet = old;
    }
  }
  replace(next: Sketch) {
    this.down = false;
    this.remember();
    this.sheet = cloneSketch(next);
  }
  surprise(kept: readonly Sketch[] = []) {
    // Each child gets a fresh starting point. Skip any starter already in
    // this book, including a draft reopened at the easel.
    const avoid = [this.sheet, ...kept];
    const start = this.seed + Math.floor(Math.random() * 12);
    for (let i = 0; i < 12; i++) {
      const next = magic(start + i);
      if (avoid.some(s => s.pixels.every((p, n) => p === next.pixels[n]))) continue;
      this.seed = start + i + 1;
      this.replace(next);
      return;
    }
  }
  setTool(tool: Tool) {
    this.brush.tool = tool;
    this.down = false;
  }
  tap() {
    if (this.down) {
      this.down = false;
      return;
    }
    this.remember();
    draw(this.sheet, this.brush, this.cursor);
    this.down = this.brush.tool === 'brush' || this.brush.tool === 'eraser';
  }
  move(x: number, y: number) {
    const old = this.cursor;
    this.cursor = { x: limit(x), y: limit(y) };
    if (this.down) draw(this.sheet, this.brush, this.cursor, old);
  }
}
