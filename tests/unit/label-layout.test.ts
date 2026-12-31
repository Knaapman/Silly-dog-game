import { describe, expect, it } from 'vitest';
import { overlaps, placeLabel } from '../../src/game/label-layout';

describe('world labels in one camera', () => {
  const button = {x:.44,y:.4,w:.12,h:.08};
  const header = {x:0, y:0, w:1, h:.15};
  const footer = {x:0, y:.8, w:1, h:.2};

  it('can show four controller buttons at a single stop without hiding names behind them', () => {
    const taken = [header,footer];
    for (let i=0; i<4; i++) {
      const r = placeLabel(button,taken,true)!;
      expect(r).toBeDefined();
      expect(taken.some(other=>overlaps(r,other))).toBe(false);
      taken.push(r);
    }
    expect(placeLabel(button,taken,false)).toBeUndefined();
    expect(placeLabel(button,[header,footer],false)).toEqual(button);
  });

  it('respects a nearby mission and never cuts words at a divider', () => {
    const mission = {x:.33,y:.38,w:.34,h:.11};
    const taken=[header,footer,mission];
    const shifted = placeLabel(button,taken,true)!;
    expect(shifted.y+shifted.h).toBeLessThan(mission.y);
    const edge = {...button,x:-.02};
    expect(placeLabel(edge,taken,false)).toBeUndefined();
    expect(placeLabel(edge,taken,true)!.x).toBeGreaterThan(0);
    expect(placeLabel({...edge,w:1.04},taken,true)).toBeUndefined();
  });

  it('drops a lower priority label instead of moving it to a different attraction', () => {
    expect(placeLabel(button,[{x:0,y:.05,w:1,h:.89}],true)).toBeUndefined();
  });
});
