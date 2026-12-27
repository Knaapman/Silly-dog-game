import { HATS, SPECIES, type Species, type HatId } from '../config';
import { COAT_COUNT } from '../coats';

// The tape keeps poses, never a camera image, a controller ID or an input log.
export const hz = 20;
export const half = 2 * hz;
export const stride = 34;
const capacity = 2 * half + 4;
export type Look = { slot: number; species: Species; hat: HatId; coat: number };
export type Actor = Look & { start: number; poses: Float32Array };
export const sampleAt = (seconds: number) => Math.floor(seconds * hz + 1e-6);

export function validActor(a: Actor) {
  if (!a || !Number.isInteger(a.slot) || a.slot < 0 || a.slot > 3 ||
    !SPECIES.includes(a.species) || !HATS.includes(a.hat) ||
    !Number.isInteger(a.coat) || a.coat < 0 || a.coat >= COAT_COUNT ||
    !Number.isInteger(a.start) || a.start < 0 || a.start > half ||
    !(a.poses instanceof Float32Array) || a.poses.length % stride) return false;
  const end = a.start + a.poses.length / stride;
  return end > half && end <= 2 * half + 1 && a.poses.every(v => Number.isFinite(v) && Math.abs(v) < 1000);
}

export class History {
  private ticks = new Int32Array(capacity).fill(-1);
  private looks: Look[] = [];
  private visits = new Int32Array(capacity);
  private generation = 0;
  private identity = -1;
  private look?: Look;
  readonly frames = Array.from({ length: capacity }, () => new Float32Array(stride));

  clear() {
    this.ticks.fill(-1);
  }

  write(tick: number, actor: Look, identity: number) {
    const i = tick % capacity;
    if (this.ticks[i] === tick) return;
    const { slot, species, hat, coat } = actor;
    if (identity !== this.identity || this.look?.species !== species || this.look.hat !== hat || this.look.coat !== coat) {
      this.generation++;
      this.identity = identity;
      this.look = { slot, species, hat, coat };
    }
    this.looks[i] = this.look;
    this.visits[i] = this.generation;
    this.ticks[i] = tick;
    return this.frames[i];
  }

  at(tick: number) {
    const i = tick % capacity;
    if (tick >= 0 && this.ticks[i] === tick) return this.frames[i];
  }

  // Follow just the continuous take around the gag. A portal or an animal
  // change is a cut, never a cross-park flight or a switch to another child.
  cut(tick: number, origin: Float32Array): Actor | undefined {
    const center = this.at(tick);
    if (!center || distance(center, origin) > 6.5) return;
    const generation = this.visits[tick % capacity];
    const limit = (step: number) => {
      let n = 0, prev = center;
      for (; n < half; n++) {
        const k = tick + step * (n + 1), frame = this.at(k);
        if (!frame || this.visits[k % capacity] !== generation || distance(prev, frame) > 5) break;
        prev = frame;
      }
      return n;
    };
    const before = limit(-1), after = limit(1);
    const poses = new Float32Array((before + after + 1) * stride);
    for (let n = -before; n <= after; n++) {
      const offset = (n + before) * stride;
      poses.set(this.at(tick + n)!, offset);
      poses[offset] -= origin[0];
      poses[offset + 2] -= origin[2];
    }
    return { ...this.looks[tick % capacity], start: half - before, poses };
  }
}

function distance(a: Float32Array, b: Float32Array) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
