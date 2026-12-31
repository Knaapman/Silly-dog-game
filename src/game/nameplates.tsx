import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import { MathUtils, Vector3, type Camera, type Scene, type Sprite, type WebGLRenderer } from 'three';
import { cueRects } from '../ui/cue-placement';
import { animalFrame, overlaps, placeLabel } from './label-layout';
import { players } from './runtime';
import { hintLayer } from './views';
import type { Rect } from './view-layout';

type Kind = 'action' | 'ticket' | 'name' | 'direction';
type Spec = { kind?: Kind; hasButton?: (slot: number) => boolean };
const rank: Record<Kind, number> = {action:0, ticket:1, name:2, direction:3};
const signs = new Map<Sprite, Spec>();

// Every sign owns its texture and material. A render pass can therefore
// change the displayed opacity and pivot without affecting a sibling.
export const LabelSprite = forwardRef<Sprite, ThreeElements['sprite'] & Spec>(
  function LabelSprite({kind='action', hasButton, ...props}, ref) {
    const node = useRef<Sprite>(null!);
    useImperativeHandle(ref, () => node.current, []);
    useLayoutEffect(() => {
      const sprite = node.current;
      signs.set(sprite, {kind, hasButton});
      return () => { signs.delete(sprite); };
    }, [kind,hasButton]);
    return <sprite {...props} ref={node} onBeforeRender={drawLabel}/>;
  }
);

type Candidate = {
  sprite: Sprite; kind: Kind; score: number; alpha: number; rect: Rect;
};
type Draw = { opacity: number; cx: number; cy: number };
type Plan = { frame: number; last?: Sprite; draws: Map<Sprite,Draw> };
const plans = new WeakMap<Camera,Plan>();
const pos = new Vector3();
const scale = new Vector3();

function inScene(sprite: Sprite, camera: Camera, scene: Scene) {
  if (!sprite.visible || !camera.layers.test(sprite.layers)) return false;
  for (let parent = sprite.parent; parent; parent = parent.parent) {
    if (!parent.visible) return false;
    if (parent === scene) return true;
  }
  return false;
}

// matrixWorld already includes district offsets and inherited scale. Use
// the current lens too, including the off-centre crop during a split.
function project(sprite: Sprite, {kind,hasButton}: Spec, camera: Camera, last?: Sprite): Candidate | undefined {
  const projection = camera.projectionMatrix;
  pos.setFromMatrixPosition(sprite.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
  const depth = -pos.z;
  if (depth <= 0) return;
  pos.applyMatrix4(projection);
  if (Math.abs(pos.z)>1 || Math.abs(pos.x)>1 || Math.abs(pos.y)>1) return;
  scale.setFromMatrixScale(sprite.matrixWorld);
  const w = scale.x * projection.elements[0] / (2 * depth);
  const h = scale.y * projection.elements[5] / (2 * depth);
  if (!(w>0 && h>0)) return;
  const x = (1 + pos.x - w)/2, y = (1 - pos.y - h)/2;
  let alpha = 1, score = 0;
  if (kind === 'direction') {
    alpha = MathUtils.smoothstep(depth,5.8,9)*(1-MathUtils.smoothstep(depth,17,24));
    score = depth;
  }
  if (kind === 'name') {
    const m = sprite.matrixWorld.elements;
    let distance = Infinity;
    for (const p of players.values()) {
      if (p.bot || p.asleep || !camera.layers.isEnabled(hintLayer(p.slot))) continue;
      const d = Math.hypot(p.position.x - m[12], p.position.z - m[14]);
      if (d < 6 && hasButton?.(p.slot)) return;
      distance = Math.min(d,distance);
    }
    alpha = MathUtils.smoothstep(distance,1.8,3.4)*(1-MathUtils.smoothstep(distance,10,14));
    score = distance - (last === sprite ? .7 : 0);
  }
  if (kind !== 'action') {
    const edge = Math.min(x,y,1-x-w,1-y-h);
    alpha *= MathUtils.smoothstep(edge,.009,.06);
  }
  if (alpha > .01) return {sprite,kind,score,alpha,rect:{x,y,w,h}};
}

function arrange(camera: Camera, scene: Scene, plan: Plan) {
  const occupied: Rect[] = [];
  const animals: Rect[] = [];
  for (const p of players.values()) {
    if (p.asleep) continue;
    const body = animalFrame(camera,p.position,p.size);
    if (body) animals.push(body);
    // cueRects covers the entire group, including shared vehicles.
    if (!occupied.length && !p.bot && camera.layers.isEnabled(hintLayer(p.slot))) occupied.push(...cueRects(p.slot));
  }
  const visible: Candidate[] = [];
  for (const [sprite, spec] of signs) {
    if (!inScene(sprite,camera,scene)) continue;
    const candidate = project(sprite,spec,camera,plan.last);
    if (candidate) visible.push(candidate);
  }
  // Draw order is depth-dependent. Choose the winners before the first
  // sprite draws so walking past each other cannot swap two badges.
  visible.sort((a,b) => rank[a.kind]-rank[b.kind] || a.score-b.score || a.sprite.id-b.sprite.id);
  plan.draws.clear();
  plan.last = undefined;
  for (const {sprite,kind,alpha,rect} of visible) {
    if (kind==='name' && plan.last) continue;
    if ((kind==='name' || kind==='direction') && animals.some(body => overlaps(body,rect))) continue;
    const fit = placeLabel(rect,occupied,kind==='action');
    if (!fit) continue;
    if (kind==='name') plan.last = sprite;
    occupied.push(fit);
    plan.draws.set(sprite,{
      opacity:alpha, cx:.5-(fit.x-rect.x)/rect.w, cy:.5+(fit.y-rect.y)/rect.h
    });
  }
}

export function labelDraw(sprite: Sprite, gl: WebGLRenderer, scene: Scene, camera: Camera) {
  let plan = plans.get(camera);
  if (!plan) {
    plan = {frame:-1, draws:new Map()};
    plans.set(camera,plan);
  }
  if (gl.info.render.frame !== plan.frame) {
    plan.frame = gl.info.render.frame;
    arrange(camera,scene,plan);
  }
  return plan.draws.get(sprite);
}

function drawLabel(this: Sprite, gl: WebGLRenderer, scene: Scene, camera: Camera) {
  const draw = labelDraw(this,gl,scene,camera);
  this.material.opacity = draw?.opacity ?? 0;
  this.center.set(draw?.cx ?? .5, draw?.cy ?? .5);
}
