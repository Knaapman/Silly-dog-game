import { beforeEach, describe, expect, it } from 'vitest';
import { clearCueRects, cueRects, placeCues, type CueTarget } from '../../src/ui/cue-placement';

function cue(slot:number,kind:CueTarget['kind']):CueTarget {
  return {slot,kind,x:160,y:115,w:170,h:60};
}

describe('shared mission and personal controls',()=>{
  beforeEach(clearCueRects);

  it('keeps four overlapping controls in view between portraits and progress',()=>{
    const buttons=placeCues([0,1,2,3],320,240,34,[
      cue(0,'local'),cue(1,'ticket'),cue(2,'now'),cue(3,'mission')
    ]);
    expect(buttons.map(b=>b.slot)).toEqual([2,3,1,0]);
    for (const [i,b] of buttons.entries()) {
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(48);
      expect(b.x+b.w).toBeLessThanOrEqual(320);
      expect(b.y+b.h).toBeLessThanOrEqual(240-42-34);
      expect(buttons.slice(i+1).every(p=>b.x+b.w<=p.x || p.x+p.w<=b.x || b.y+b.h<=p.y || p.y+p.h<=b.y)).toBe(true);
    }
  });

  it('prefers a mission over another action for the same child and drops colliding hold tips',()=>{
    const buttons=placeCues([0,1],640,360,0,[
      cue(0,'local'),cue(1,'extra'),{...cue(0,'mission'),w:115}
    ]);
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toMatchObject({slot:0,w:115,scale:1});
  });

  it('reports the exact occupied camera fractions only to children sharing the view',()=>{
    const [button]=placeCues([3,1],640,360,27,[cue(3,'now')]);
    placeCues([2],480,270,0,[]);
    expect(cueRects(3)).toBe(cueRects(1));
    expect(cueRects(1)[2]).toEqual({x:button.x/640,y:button.y/360,w:button.w/640,h:button.h/360});
    expect(cueRects(2)).toHaveLength(2);
    expect(cueRects(0)).toEqual([]);
    clearCueRects();
    expect(cueRects(1)).toEqual([]);
  });

  it('does not cross the divider or occupy invisible space',()=>{
    expect(placeCues([0],200,128,42,[cue(0,'now')])).toEqual([]);
    expect(placeCues([0],640,360,0,[{...cue(0,'local'),y:NaN}])).toEqual([]);
  });
});
