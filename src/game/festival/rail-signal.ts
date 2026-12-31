import { CanvasTexture, SRGBColorSpace } from 'three';
import { PLAYER_COLORS } from '../config';
import type { Direction, Exit } from './rail-controls';
import { stations } from './rail';

const angles: Record<Direction,number> = {left:Math.PI,right:0,up:-Math.PI/2,down:Math.PI/2};
const symbols = ['🏡','🐮','🚜','🦕','🌙','⛄','🎡','🏝️','🌲'];
const navy = '#193653';

// A single destination board travels with the driver. Children can follow
// the picture and big arrow. The selected name and time bar sit underneath.
export function makeSignal() {
  const tile = document.createElement('canvas');
  tile.width=640; tile.height=240;
  const c=tile.getContext('2d')!;
  const map=new CanvasTexture(tile);
  map.colorSpace=SRGBColorSpace;
  const box=(x:number,y:number,w:number,h:number,r:number,color:string) => {
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fillStyle=color; c.fill();
  };
  let previous='';
  return {map, paint(slot:number,choices:Exit[],selected:number,remaining:number) {
    const stage=Math.ceil(remaining*24);
    const stamp=[slot,choices[0].to,choices.at(-1)!.to,selected,stage].join('/');
    if (previous===stamp) return;
    previous=stamp;
    c.clearRect(0,0,tile.width,tile.height);
    const left=choices.length===3 ? 8 : 108;
    box(left,4,640-left*2,226,40,'#fffdf2');
    box(left+7,11,626-left*2,212,34,navy);
    const start=320-100*(choices.length-1);
    choices.forEach(({direction,to},i)=>{
      const x=start+200*i, on=to===selected;
      box(x-94,23,188,104,24,on?'#ffdc59':'#486684');
      c.save();
      c.translate(x-44,75); c.rotate(angles[direction]);
      c.strokeStyle=on?navy:'white';
      c.lineCap=c.lineJoin='round'; c.lineWidth=15;
      c.beginPath(); c.moveTo(-26,0); c.lineTo(26,0);
      c.moveTo(2,-24); c.lineTo(26,0); c.lineTo(2,24); c.stroke();
      c.restore();
      c.fillStyle='white'; c.textAlign='center'; c.textBaseline='middle';
      c.font='70px "Segoe UI Emoji", sans-serif';
      c.fillText(symbols[to],x+40,79,85);
    });
    c.font='900 48px "Lilita One", system-ui, sans-serif';
    c.fillStyle='#fffef5';
    c.fillText(stations[selected].name,320,165,560-2*left);
    const span=560-left*2;
    box(left+40,199,span,13,6,'#557290');
    box(left+40,199,Math.max(1,span*stage/24),13,6,PLAYER_COLORS[slot]);
    map.needsUpdate=true;
  }};
}
