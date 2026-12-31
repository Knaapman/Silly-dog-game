import { fadeName, useNameplate } from '../nameplates';
import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, Group, SRGBColorSpace } from 'three';
import { gameClock, useGameFrame } from '../clock';
import type { SourceId } from '../input';
import { makeCue, makeJumpCue } from '../noiseCue';
import type { PlayerRuntime } from '../runtime';
import { hintLayer } from '../views';

type Hint = { frame: number; source: SourceId; jump: boolean; x: number; y: number; z: number };
const requests: Hint[] = [];
export function showButton(p: PlayerRuntime, x: number, y: number, z: number, jump = false) {
  const source = p.source as SourceId;
  const hint = requests[p.slot] ??= { frame: -1, source, jump, x, y, z };
  hint.source = source;
  hint.frame = gameClock.frame;
  hint.jump = jump;
  hint.x = x;
  hint.y = y;
  hint.z = z;
}

// One cue per child shared by the rides, kiosks and stage, regardless of
// the number of opened destinations. Mount after their frame callbacks.
export function Prompts() {
  const objects = useRef<Group>(null);
  const icons = useMemo(() => Array.from({length: 4}, () => [makeCue(), makeJumpCue()]), []);
  useEffect(() => () => {
    requests.length = 0;
    for (const pair of icons) for (const icon of pair) icon.map.dispose();
  }, [icons]);
  useGameFrame(() => {
    objects.current?.children.forEach((sprite, index) => {
      const slot = index >> 1;
      const hint = requests[slot];
      // Nearby scenery can mount after this overlay. Keep its request
      // for one frame so the order of frame subscribers doesn't matter.
      sprite.visible = hint?.frame >= gameClock.frame-1 && hint.jump === !!(index % 2);
      if (!sprite.visible) return;
      sprite.layers.set(hintLayer(slot));
      sprite.position.set(hint.x, hint.y + .09 * Math.sin(gameClock.time * 4), hint.z);
      icons[slot][index % 2].paint(hint.source, slot);
    });
  });
  return <group ref={objects}>
    {icons.flat().map((icon,i) => <sprite key={i} visible={false} renderOrder={90} scale={[i % 2 ? 2 : 1, 1, 1]}>
      <spriteMaterial map={icon.map} transparent depthWrite={false} depthTest={false} />
    </sprite>)}
  </group>;
}

const atRide = (slot: number) => requests[slot]?.frame >= gameClock.frame - 1;

export function Banner({title, color, y, width = 4}: {title: string; color: string; y: number; width?: number}) {
  const ref = useNameplate(atRide);
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 112, 52);
    ctx.fillStyle = '#fff6dc';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.fillStyle = '#312953';
    ctx.font = '900 62px "Lilita One", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 67, 440);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  }, [title, color]);
  useEffect(() => () => map.dispose(), [map]);
  return <sprite ref={ref} name={title} onBeforeRender={fadeName} scale={[width, width / 4, 1]} position={[0,y,0]}>
    <spriteMaterial map={map} transparent depthWrite={false} />
  </sprite>;
}
