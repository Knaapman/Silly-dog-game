import { useLayoutEffect, useRef } from 'react';
import { MathUtils, Vector3, type Camera, type Scene, type Sprite, type WebGLRenderer } from 'three';
import { gameClock } from './clock';
import { players } from './runtime';
import { hintLayer } from './views';

const signs = new Map<Sprite, ((slot: number) => boolean) | undefined>();
const choices = new WeakMap<Camera, {frame: number; sign?: Sprite; opacity: number}>();
const pos = new Vector3();

// The sprite is camera-facing. Fade the entire word before either end can be
// cut off by a divider. Evaluate independently for every camera using it.
function legible(sprite: Sprite, camera: Camera) {
  pos.setFromMatrixPosition(sprite.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const depth = -pos.z;
  if (depth <= 0) return 0;
  const projection = camera.projectionMatrix;
  const halfWidth = sprite.matrixWorld.getMaxScaleOnAxis() * projection.elements[0] / (2 * depth);
  const halfHeight = sprite.scale.y * projection.elements[5] / (2 * depth);
  pos.applyMatrix4(projection);
  const margin = Math.min(1 - Math.abs(pos.x) - halfWidth, 1 - Math.abs(pos.y) - halfHeight);
  return MathUtils.smoothstep(margin, .015, .13);
}

export function fadeDirection(this: Sprite, _gl: WebGLRenderer, _scene: Scene, camera: Camera) {
  pos.setFromMatrixPosition(this.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const depth = -pos.z;
  this.material.opacity = MathUtils.smoothstep(depth, 5.8, 9) *
    (1 - MathUtils.smoothstep(depth, 17, 24)) * legible(this, camera);
}

export function useNameplate(hasButton?: (slot: number) => boolean) {
  const ref = useRef<Sprite>(null!);
  useLayoutEffect(() => {
    const sign = ref.current;
    signs.set(sign, hasButton);
    return () => { signs.delete(sign); };
  }, [hasButton]);
  return ref;
}

// Names are for finding a nearby attraction. At arm's length its button
// takes over. A separate selection per view also works for shared vehicles.
export function fadeName(this: Sprite, _gl: WebGLRenderer, _scene: Scene, camera: Camera) {
  let choice = choices.get(camera);
  if (!choice || choice.frame !== gameClock.frame) {
    const previous = choice?.sign;
    choice ??= { frame: -1, opacity: 0 };
    choice.frame = gameClock.frame;
    choice.sign = undefined;
    choice.opacity = 0;
    let best = Infinity;
    for (const [sign, hasButton] of signs) {
      if (!sign.visible || !camera.layers.test(sign.layers)) continue;
      const m = sign.matrixWorld.elements;
      const alpha = legible(sign, camera);
      if (!alpha) continue;
      let distance = Infinity;
      for (const p of players.values()) {
        if (p.bot || p.asleep || !camera.layers.isEnabled(hintLayer(p.slot))) continue;
        const d = Math.hypot(p.position.x - m[12], p.position.z - m[14]);
        if (hasButton?.(p.slot) && d < 6) { distance = 0; break; }
        distance = Math.min(distance, d);
      }
      const score = distance - (sign === previous ? .7 : 0);
      if (score >= best || distance >= 14) continue;
      best = score;
      choice.sign = sign;
      choice.opacity = alpha * MathUtils.smoothstep(distance, 1.8, 3.4) *
        (1 - MathUtils.smoothstep(distance, 10, 14));
    }
    choices.set(camera, choice);
  }
  this.material.opacity = this === choice.sign ? choice.opacity : 0;
}
