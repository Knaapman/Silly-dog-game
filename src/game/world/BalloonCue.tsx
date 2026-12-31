import { useEffect, useMemo, useRef } from 'react';
import { CanvasTexture, MathUtils, SRGBColorSpace, Vector3, type Sprite } from 'three';
import { cueRects } from '../../ui/cue-placement';
import { useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { getInput, type SourceId } from '../input';
import { placeLabel } from '../label-layout';
import { LabelSprite } from '../nameplates';
import { callKey, jumpKey } from '../noiseCue';
import { rider } from '../runtime';
import { isPaused, useGame } from '../store';
import { hintLayer, viewFor } from '../views';

const width = 592, height = 144, ink = '#203554';

// Keep the stick and the two actions on one sign. Only a change of pilot,
// button layout or steering direction needs another texture upload.
function makePanel() {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d')!;
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  function box(x:number,y:number,w:number,h:number,r:number,color:string,line=0) {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fillStyle = color;
    ctx.fill();
    if (line) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  }
  function key(x:number,label:string) {
    const w = label.length > 2 ? 124 : 84;
    box(x-w/2,30,w,84,42,ink);
    ctx.fillStyle = '#fff';
    ctx.font = label.length > 2 ? '900 33px system-ui' : '900 59px system-ui';
    ctx.fillText(label,x,74,w-14);
  }
  let last = '';
  function paint(slot:number,source:SourceId,sprite:Sprite) {
    const {x,z} = getInput(source);
    const dx = Math.abs(x) > .25 ? Math.sign(x) : 0;
    const dz = Math.abs(z) > .25 ? Math.sign(z) : 0;
    const home = callKey(source), jump = jumpKey(source);
    const id = [slot,home,jump,dx,dz].join(':');
    if (last === id) return;
    last = id;
    Object.assign(sprite.userData,{slot,home,jump,dx,dz});
    const color = PLAYER_COLORS[slot];
    ctx.clearRect(0,0,width,height);
    box(5,5,width-10,height-10,67,color,8);
    box(15,15,width-30,height-30,57,'#fff9e6');
    for (const x of [147,342]) box(x,33,5,78,3,'#e3d6b3');

    // The thumb and arrows echo the direction of the actual stick.
    ctx.save();
    ctx.translate(81,72);
    box(-27,-27,54,54,27,ink);
    box(dx*9-17,dz*9-17,34,34,17,color);
    box(dx*9-9,dz*9-12,16,7,4,'#ffffffaa');
    for (const active of [dz<0,dx>0,dz>0,dx<0]) {
      ctx.beginPath();
      ctx.moveTo(-14,-36);
      ctx.lineTo(0,-49);
      ctx.lineTo(14,-36);
      ctx.strokeStyle = active ? '#05935b' : ink;
      ctx.lineWidth = active ? 12 : 8;
      ctx.stroke();
      ctx.rotate(Math.PI/2);
    }
    ctx.restore();

    // The house marks the return flight.
    box(174,58,60,49,6,'#ffda78',6);
    box(194,76,20,34,4,ink);
    ctx.beginPath();
    ctx.moveTo(163,64);
    ctx.lineTo(204,30);
    ctx.lineTo(245,64);
    ctx.closePath();
    ctx.fillStyle='#ff6964';
    ctx.fill();
    ctx.strokeStyle=ink;
    ctx.lineWidth=7;
    ctx.stroke();
    key(292,home);

    // A curved arrow jumps out of the wicker basket.
    box(363,75,60,35,7,'#e99d45',6);
    box(358,69,70,14,5,'#ffdc84',5);
    ctx.beginPath();
    ctx.moveTo(388,62);
    ctx.quadraticCurveTo(385,26,435,41);
    ctx.moveTo(421,26);
    ctx.lineTo(439,42);
    ctx.lineTo(418,55);
    ctx.strokeStyle='#097753';
    ctx.lineWidth=11;
    ctx.stroke();
    key(508,jump);
    map.needsUpdate = true;
  }
  return {map,paint};
}

/** Mount inside the basket. Supply the active pilot's slot only while they can steer. */
export function BalloonCue({pilot}:{pilot:()=>number|null|undefined}) {
  const ref = useRef<Sprite>(null!);
  const panel = useMemo(makePanel,[]);
  const pos = useMemo(()=>new Vector3(),[]);
  useEffect(()=>()=>panel.map.dispose(),[panel]);
  // After basket motion and camera follow, before the viewport render.
  useGameFrame(({camera,size})=>{
    const sprite=ref.current, p=rider(pilot());
    sprite.visible=false;
    if (!p || p.bot || p.asleep || !sprite.parent || isPaused() || useGame.getState().mapSlot===p.slot) return;
    const view=viewFor(p.slot), cam=view?.cam??camera;
    const W=size.width*(view?.rect.w??1), H=size.height*(view?.rect.h??1);
    if (W<1 || H<1) return;
    cam.updateMatrixWorld();
    sprite.parent.getWorldPosition(pos).applyMatrix4(cam.matrixWorldInverse);
    const depth=-pos.z;
    if (depth<=0) return;
    pos.applyMatrix4(cam.projectionMatrix);
    if (Math.max(Math.abs(pos.x),Math.abs(pos.y),Math.abs(pos.z))>1) return;
    const lens=cam.projectionMatrix.elements;
    const ux=lens[0]/(2*depth), uy=lens[5]/(2*depth);
    const cx=(1+pos.x)/2, cy=(1-pos.y)/2;
    const pixels=Math.min(MathUtils.clamp(H*.078,40,68),W*.15);
    // Reserve the basket and occupants. Prefer just below the floor, then
    // the side with more room if the bottom controls would cover the cue.
    const basket={x:cx-1.32*ux,y:cy-3*uy,w:2.64*ux,h:4*uy};
    const taken=[...cueRects(p.slot),basket];
    for (const factor of [1,.8,.63]) {
      const w=factor*pixels*width/height/W, h=factor*pixels/H;
      const fit=placeLabel({x:cx-w/2,y:cy+uy+.015,w,h},taken,true)
        ?? placeLabel({x:cx<.5?cx+1.32*ux+.015:cx-1.32*ux-w-.015,y:cy-h/2,w,h},taken,true);
      if (!fit) continue;
      pos.set(2*fit.x+w-1,1-2*fit.y-h,pos.z).unproject(cam);
      sprite.position.copy(sprite.parent.worldToLocal(pos));
      sprite.scale.set(w/ux,h/uy,1);
      sprite.layers.set(hintLayer(p.slot));
      panel.paint(p.slot,p.source as SourceId,sprite);
      sprite.visible=true;
      break;
    }
  },.5);
  return <LabelSprite name="Ballonbesturing" ref={ref} visible={false} renderOrder={29}>
    <spriteMaterial map={panel.map} depthTest={false} depthWrite={false} fog={false} transparent />
  </LabelSprite>;
}
