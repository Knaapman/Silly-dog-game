// All measurements are CSS pixels inside a single camera until publication.
type Box = { x:number; y:number; w:number; h:number };
const priority = { now:0, mission:1, ticket:2, local:3, extra:4 };
export type CueTarget = Box & { slot:number; kind:keyof typeof priority };
type Placement = Box & { slot:number; scale:number };

// Renderer reads the last completed layout without querying the DOM. All
// children sharing a camera see the same exclusions in camera fractions.
const visible: Box[][] = [];
const empty: readonly Box[] = [];
export function cueRects(slot:number): readonly Box[] {
  return visible[slot] ?? empty;
}
export function clearCueRects() {
  visible.length = 0;
}

function arrange(targets:CueTarget[], space:Box, scale:number) {
  const placed:Placement[]=[];
  // On the compact retry, leave room for a neighbour on either axis. One
  // large bubble right in the middle can otherwise consume all four spaces.
  const align=(value:number,min:number,span:number,size:number)=>{
    const count=Math.floor(span/size);
    if (count<2) return value;
    const start=min+Math.floor((span-count*size)/2);
    return start+size*Math.min(count-1,Math.max(0,Math.round((value-start)/size)));
  };
  for (const t of targets) {
    const w=Math.ceil(t.w*scale), h=Math.ceil(t.h*scale);
    if (w>space.w || h>space.h) continue;
    let x=Math.round(Math.max(space.x,Math.min(space.x+space.w-w,t.x-w/2)));
    let y=Math.round(Math.max(space.y,Math.min(space.y+space.h-h,t.y-h)));
    if (scale<1 && t.kind!=='extra') {
      x=align(x,space.x,space.w,w);
      y=align(y,space.y,space.h,h);
    }
    // Try the closest free edges of already placed bubbles. Keep the pointer
    // above its target when possible. A secondary tip never displaces a key.
    const xs=[x], ys=[y];
    if (t.kind!=='extra') {
      for (const p of placed) {
        xs.push(p.x-w,p.x+p.w);
        ys.push(p.y-h,p.y+p.h);
      }
    }
    let best:Placement|undefined, distance=Infinity;
    for (const left of xs) for (const top of ys) {
      if (left<space.x || top<space.y || left+w>space.x+space.w || top+h>space.y+space.h) continue;
      const d=(left-x)**2+(top-y)**2;
      if (d>=distance || placed.some(p=>left<p.x+p.w && left+w>p.x && top<p.y+p.h && top+h>p.y)) continue;
      best={x:left,y:top,w,h,slot:t.slot,scale};
      distance=d;
    }
    if (best) placed.push(best);
  }
  return placed;
}

/** Targets use the bottom centre of the bubble. Width and height include
 * the player's shape, outline and tail. Return the top-left in camera pixels. */
export function placeCues(slots:number[], width:number, height:number, progress:number, cues:CueTarget[]) {
  if (width<1 || height<1) return [];
  const top=Math.min(height,height<320?48:height<500?68:82);
  const bottom=Math.min(height-top,(height<320?42:58)+progress+4);
  const space={x:3,y:top,w:width-6,h:height-top-bottom};
  const sorted=cues.filter(t=>Number.isFinite(t.x+t.y+t.w+t.h)&&t.w>0&&t.h>0)
    .sort((a,b)=>priority[a.kind]-priority[b.kind] || a.slot-b.slot);
  const targets=sorted.filter((t,i)=>sorted.findIndex(other=>other.slot===t.slot)===i);
  const keys=targets.filter(t=>t.kind!=='extra');
  let placed=arrange(targets,space,1);
  // Only compact the bubbles when a real action would otherwise get lost.
  for (const scale of [.86,.72]) {
    if (keys.every(k=>placed.some(p=>p.slot===k.slot))) break;
    const next=arrange(targets,space,scale);
    const firstDiff=keys.find(k=>next.some(p=>p.slot===k.slot)!==placed.some(p=>p.slot===k.slot));
    if (firstDiff&&next.some(p=>p.slot===firstDiff.slot)) placed=next;
  }
  const blocked=[
    {x:0,y:0,w:1,h:top/height},
    {x:0,y:1-bottom/height,w:1,h:bottom/height},
    ...placed.map(p=>({x:p.x/width,y:p.y/height,w:p.w/width,h:p.h/height}))
  ];
  for (const slot of slots) visible[slot]=blocked;
  return placed;
}
