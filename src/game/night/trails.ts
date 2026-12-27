import type { Vec2 } from '../layout';

// Local, walkable routes. The village trail slips behind the hedge to
// the clubhouse garden. The forest trail cuts across to the fox camp.
export const shortcuts = [
  {
    id: -1,
    bugs: [[-2.94, 1.7], [-5.62, 4.12], [-9.32, 4.98]],
    path: [[-10.27, 2.18], [-14.78, 2.21], [-19.62, 1.4], [-23.26, .12], [-27, .42], [-30.3, 2.45]]
  },
  {
    id: -9,
    bugs: [[1.87, .31], [.33, -3.64], [3.84, -6.21]],
    path: [[6.78, -8.7], [10.9, -7.1], [14.2, -4.2], [15.2, .6], [16.77, 4.8], [17.71, 8.5], [19.9, 12.42], [22.7, 15.2]]
  }
] satisfies { id: number; bugs: Vec2[]; path: Vec2[] }[];

export class OwlTrail {
  mask = 0;
  step = 0;
  finished = 0;
  constructor(readonly route: typeof shortcuts[number]) {}
  get awake() { return this.mask === 7; }
  get done() { return this.finished > 0; }

  // Dawn never removes a toy halfway through a game. Clear completed
  // shortcuts once it is light again, after the last dance has finished.
  available(night: boolean, t: number) {
    if (!night && this.done && t - this.finished > 6) {
      this.mask = this.step = this.finished = 0;
    }
    return night || this.mask !== 0;
  }

  visit(x: number, z: number, help: number, t: number) {
    if (this.done) return;
    if (!this.awake) {
      for (const [i, [bx, bz]] of this.route.bugs.entries()) {
        const bit = 1 << i;
        if (this.mask & bit || Math.hypot(x - bx, z - bz) > 1.38 + help) continue;
        this.mask |= bit;
        return this.awake ? 'wake' : 'firefly';
      }
    } else {
      const [px, pz] = this.route.path[this.step];
      if (Math.hypot(x - px, z - pz) > 2.13 + help) return;
      if (this.step === this.route.path.length - 1) this.finished = t;
      else this.step++;
      return this.done ? 'found' : 'follow';
    }
  }
}
