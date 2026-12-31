import { LabelSprite } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, SRGBColorSpace, type BufferGeometry, type MeshLambertMaterial, type Sprite } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { players, canBoard, type PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';
import { playing, take } from '../play/Interactions';
import { callKey, jumpKey } from '../noiseCue';
import type { SourceId } from '../input';
import { useCampaign } from '../campaign/state';
import { useHints } from '../campaign/guide';
import { slots } from './keepsakes';
import type { Vec3 } from '../layout';

export type Sight = MeshLambertMaterial['onBeforeCompile'];
export function Piece({ geo, pos, size = 1, sight, name, yaw = 0 }: {
  geo: BufferGeometry; pos?: Vec3; size?: number; sight?: Sight; name?: string; yaw?: number;
}) {
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh name={name} geometry={geo} position={pos} rotation-y={yaw} scale={size} receiveShadow>
    <meshLambertMaterial vertexColors {...(sight ? { onBeforeCompile: sight } : {})} />
  </mesh>;
}

export type Action = {
  icon: string;
  hint: string;
  run?: () => void;
  // Jump/grab prompts describe existing game controls. They never claim input.
  key?: 'jump' | 'grab' | 'free';
};
export type Finder = (p: PlayerRuntime) => Action | undefined;
export const near = (p: PlayerRuntime, x: number, z: number, radius = 1.65) =>
  (p.position.x - x) ** 2 + (p.position.z - z) ** 2 < radius ** 2;

// Only the child close enough to act sees their own controller label.
function bubble() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 120;
  const ctx = c.getContext('2d')!;
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  let previous = '';
  return { map, paint(p: PlayerRuntime, a: Action) {
    const source = p.source as SourceId;
    const key = a.key === 'free' || a.key === 'grab' ? '' : a.key === 'jump' ? jumpKey(source) : callKey(source);
    const id = key + a.icon + a.hint;
    if (previous === id) return;
    previous = id;
    ctx.clearRect(0,0,512,120);
    ctx.beginPath();
    ctx.roundRect(11,11,490,98,48);
    ctx.fillStyle = '#fff6db';
    ctx.fill();
    ctx.lineWidth = 15;
    ctx.strokeStyle = '#33264b';
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.strokeStyle = PLAYER_COLORS[p.slot];
    ctx.stroke();
    ctx.fillStyle = '#322848';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '58px "Segoe UI Emoji", sans-serif';
    ctx.fillText(a.icon,69,61,83);
    ctx.font = '900 45px system-ui';
    ctx.fillText(a.hint, key ? 245 : 294,57,key ? 245 : 351);
    if (key) {
      ctx.beginPath();
      ctx.roundRect(377,24,106,72,35);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = '900 49px system-ui';
      ctx.fillText(key,430,57,84);
    }
    map.needsUpdate = true;
  }};
}

export function Actions({ find }: {find: Finder}) {
  const cues = useMemo(() => slots.map(bubble), []);
  const signs = useRef<Sprite[]>([]);
  useEffect(() => () => cues.forEach(c => c.map.dispose()), [cues]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    for (const slot of slots) {
      const sign = signs.current[slot];
      if (!sign) continue;
      sign.visible = false;
      const p = players.get(slot);
      if (!p || !playing(p) || !canBoard(p) || useCampaign.getState().players[slot].active || useHints.getState()[slot]?.button) continue;
      const a = find(p);
      if (!a) continue;
      sign.visible = true;
      sign.layers.set(hintLayer(slot));
      sign.position.copy(p.position);
      sign.position.y += 1.57 * p.size + .42 + Math.sin(gameClock.time * 2.8) * .05;
      cues[slot].paint(p,a);
      if (a.run && !a.key && take(p,'noise')) a.run();
    }
  });
  return <>{cues.map(({ map },i) => <LabelSprite key={i} ref={s => { signs.current[i] = s; }}
    visible={false} renderOrder={850} scale={[3.64,.85,1]}>
    <spriteMaterial map={map} transparent depthWrite={false} depthTest={false}/>
  </LabelSprite>)}</>;
}
