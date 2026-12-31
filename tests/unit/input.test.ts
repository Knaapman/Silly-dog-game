import { afterEach, describe, expect, it, vi } from 'vitest';
import { horiPad, loadInput, press, standardPad } from './fakePads';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('standard gamepad', () => {
  it('registers a tap that happens entirely between two frames', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 0, true);
    t.tick(80);
    press(pad, 0, false);
    t.tick(80);
    expect(t.frame().pressed.jump).toBe(true);
  });

  it('reports a held button as pressed once, then held', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 0, true);
    t.tick(20);
    const first = t.frame();
    t.tick(20);
    const second = t.frame();
    expect(first.pressed.jump).toBe(true);
    expect(second.pressed.jump).toBe(false);
    expect(second.held.jump).toBe(true);
  });

  it('maps face buttons, bumpers and triggers', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    const expectations: [number, keyof ReturnType<typeof t.frame>['pressed']][] = [
      [0, 'jump'],
      [1, 'bonk'],
      [2, 'lick'],
      [3, 'noise'],
      [5, 'flop'],
      [7, 'poop']
    ];
    t.frame();
    for (const [button, action] of expectations) {
      press(pad, button, true);
      t.tick(40);
      expect(t.frame().pressed[action], `button ${button}`).toBe(true);
      press(pad, button, false);
      t.tick(40);
      t.frame();
    }
  });

  it('only counts a trigger past halfway', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 7, true, 0.3);
    t.tick(40);
    expect(t.frame().pressed.poop).toBe(false);
    press(pad, 7, true, 0.8);
    t.tick(40);
    expect(t.frame().pressed.poop).toBe(true);
  });

  it('Start: tap changes hat, hold opens the menu once and does not change hat', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 9, true);
    t.tick(100);
    expect(t.frame().pressed.hat).toBe(false); // not yet: taps fire on release
    press(pad, 9, false);
    t.tick(40);
    expect(t.frame().pressed.hat).toBe(true);

    press(pad, 9, true);
    t.tick(500);
    expect(t.frame().menu).toBeFalsy();
    t.tick(500);
    expect(t.frame().menu).toBe(true);
    t.tick(200);
    expect(t.frame().menu).toBeFalsy();
    press(pad, 9, false);
    t.tick(40);
    expect(t.frame().pressed.hat).toBe(false);
  });

  it('Select: tap changes animal, hold leaves', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 8, true);
    t.tick(100);
    t.frame();
    press(pad, 8, false);
    t.tick(20);
    expect(t.frame().pressed.species).toBe(true);
    press(pad, 8, true);
    t.tick(1600);
    expect(t.frame().leave).toBe(true);
    press(pad, 8, false);
    t.tick(20);
    expect(t.frame().pressed.species).toBe(false);
  });

  it('menu navigation counts every D-pad press between frames', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    const navs: string[] = [];
    const off = t.input.onUiNav((n) => navs.push(n));
    t.frame();
    for (let k = 0; k < 3; k += 1) {
      press(pad, 14, true);
      t.tick(60);
      press(pad, 14, false);
      t.tick(60);
    }
    t.frame();
    off();
    expect(navs.filter((n) => n === 'left')).toHaveLength(3);
  });
});

describe('Switch-style pad in DirectInput order (HORIPAD)', () => {
  const cases: [number, string][] = [
    [2, 'jump'], // A, right
    [1, 'bonk'], // B, bottom
    [0, 'lick'], // Y, left
    [3, 'noise'], // X, top
    [5, 'flop'], // R
    [7, 'poop'] // ZR
  ];
  it.each(cases)('raw button %i -> %s', async (raw, action) => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, raw, true);
    t.tick(40);
    expect(t.frame().pressed[action as 'jump']).toBe(true);
  });

  it('Home and Capture do nothing (they used to read as D-pad up/down)', async () => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    t.frame();
    for (const raw of [12, 13]) {
      press(pad, raw, true);
      t.tick(40);
      const f = t.frame();
      expect(f.x).toBe(0);
      expect(f.z).toBe(0);
      expect(Object.values(f.pressed).some(Boolean)).toBe(false);
      press(pad, raw, false);
      t.tick(40);
      t.frame();
    }
  });

  it('reads the D-pad from the hat axis', async () => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    pad.axes[9] = -1; // up
    t.tick(20);
    expect(t.frame()).toMatchObject({ x: 0, z: -1 });
    pad.axes[9] = -0.428; // right
    t.tick(20);
    expect(t.frame().x).toBeCloseTo(1);
    pad.axes[9] = 1.2857; // released
    t.tick(20);
    expect(t.frame()).toMatchObject({ x: 0, z: 0 });
  });

  it('menu: right confirms, bottom goes back', async () => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    const navs: string[] = [];
    const off = t.input.onUiNav((n) => navs.push(n));
    t.frame();
    for (const raw of [2, 1]) {
      press(pad, raw, true);
      t.tick(40);
      t.frame();
      press(pad, raw, false);
      t.tick(40);
      t.frame();
    }
    off();
    expect(navs).toEqual(['confirm', 'back']);
  });
});

describe('companion, map and regroup', () => {
  it.each(['Xbox', 'HORIPAD S', 'Stadia USB'])('uses only the left shoulders on %s and ignores stick clicks', async model => {
    const raw = model === 'Stadia USB';
    const pad = model === 'Xbox' ? standardPad() : horiPad();
    pad.id = model;
    const trigger = (down: boolean) => {
      if (raw) pad.axes[4] = down ? 1 : -1;
      else press(pad, 6, down);
    };
    const t = await loadInput([pad]);
    t.frame();
    for (const i of raw ? [13, 14] : [10, 11]) {
      press(pad, i, true);
      expect(t.frame()).toMatchObject({ anyPressed: false, travel: false, companion: false, regroup: false });
      press(pad, i, false);
      t.frame();
    }

    press(pad, raw ? 6 : 4, true);
    expect(t.frame()).toMatchObject({ companion: false, pressed: { flop: false } });
    press(pad, raw ? 6 : 4, false);
    expect(t.frame()).toMatchObject({ companion: true, travel: false, regroup: false });
    expect(t.frame().companion).toBe(false);

    // Both edges are sampled before the next rendered frame.
    trigger(true);
    t.tick(80);
    trigger(false);
    t.tick(800);
    expect(t.frame()).toMatchObject({ travel: true, regroup: false, pressed: { poop: false } });
    expect(t.frame().travel).toBe(false);
    trigger(true);
    t.tick(640);
    expect(t.frame()).toMatchObject({ travel: false, regroup: false, pressed: { poop: false } });
    t.tick(32);
    expect(t.frame()).toMatchObject({ travel: false, regroup: true });
    t.tick(1000);
    expect(t.frame().regroup).toBe(false);
    trigger(false);
    expect(t.frame()).toMatchObject({ travel: false, regroup: false });
  });

  it('cancels a shortcut when gathering or releasing the rescue chord in stages', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    const idle = { travel: false, regroup: false, companion: false };
    // A very slow rendered frame can straddle the tap and the whole chord.
    press(pad, 4, true);
    t.tick(32);
    press(pad, 4, false);
    t.tick(32);
    for (const i of [4, 5, 6, 7]) press(pad, i, true);
    expect(t.frame()).toMatchObject({ ...idle, rescue: true });
    for (const i of [4, 5, 6, 7]) press(pad, i, false);
    t.frame();
    for (const down of [true, false]) {
      for (const i of [6, 4, 5, 7]) {
        press(pad, i, down);
        t.tick(i === 4 ? 800 : 80);
        expect(t.frame()).toMatchObject({ ...idle, rescue: down && i === 7 });
      }
    }
  });

  it('does not carry a press from menus, the picker or an unplugged pad into play', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    const player = { source: 'pad0' as const, picking: true };
    const game = { menuOpen: false, albumOpen: false, mapOpen: false, mapSource: null, players: [player], claimMap: vi.fn() };
    t.input.bindNavigation(() => game);
    t.frame();
    press(pad, 4, true);
    expect(t.frame().pressed.flop).toBe(true);
    player.picking = false;
    press(pad, 4, false);
    expect(t.frame().companion).toBe(false);
    for (const menu of ['menuOpen', 'albumOpen', 'mapOpen'] as const) {
      game[menu] = true;
      press(pad, 6, true);
      t.frame();
      game[menu] = false;
      press(pad, 6, false);
      expect(t.frame().travel).toBe(false);
    }
    press(pad, 6, true);
    t.frame();
    pad.connected = false;
    t.tick(1000);
    pad.connected = true;
    press(pad, 6, false);
    expect(t.frame()).toMatchObject({ travel: false, regroup: false });
  });

  it('uses separate companion keys for the two keyboard players', async () => {
    const t = await loadInput([]);
    for (const [key, owner] of [['KeyZ', 'kb1'], ['Semicolon', 'kb2'], ['Numpad6', 'kb2']]) {
      t.key(key, true);
      t.key(key, false);
      expect(t.frame(owner).companion).toBe(true);
      expect(t.input.getInput(owner === 'kb1' ? 'kb2' : 'kb1').companion).toBe(false);
      expect(t.frame(owner).companion).toBe(false);
    }
  });
});

describe('keyboard maps', () => {
  it('never binds the same key twice', async () => {
    const t = await loadInput([]);
    const all: string[] = [];
    for (const map of Object.values(t.input.KEYMAPS)) all.push(...map.up, ...map.down, ...map.left, ...map.right, ...map.photo, ...map.album, ...map.companion, ...Object.values(map.actions).flat());
    expect(new Set(all).size).toBe(all.length);
  });
});

describe('press counting', () => {
  it('counts every trigger press between two slow frames (mashing poop)', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    for (let i = 0; i < 3; i += 1) {
      press(pad, 7, true);
      t.tick(24);
      press(pad, 7, false);
      t.tick(24);
    }
    const f = t.frame();
    expect(f.pressed.poop).toBe(true);
    expect(f.presses.poop).toBe(3);
    expect(t.frame().presses.poop).toBe(0);
  });

  it('counts keyboard presses too', async () => {
    const t = await loadInput([]);
    t.frame('kb1');
    t.key('KeyG', true);
    t.key('KeyG', false);
    t.key('KeyP', true);
    t.key('KeyP', false);
    expect(t.frame('kb1').presses.poop).toBe(2);
  });

  it('a Start tap counts as one hat press', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 9, true);
    t.tick(100);
    t.frame();
    press(pad, 9, false);
    t.tick(16);
    expect(t.frame().presses.hat).toBe(1);
  });
});

describe('camera button', () => {
  it('Capture takes a photo on a Switch pad the browser recognises', async () => {
    const pad = standardPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 17, true);
    t.tick(40);
    t.frame();
    expect(t.input.photoPressed()).toBe(true);
    t.tick(40);
    t.frame();
    expect(t.input.photoPressed()).toBe(false);
  });

  it('Capture takes a photo on a HORIPAD (DirectInput button 13), and does not join', async () => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    t.frame();
    press(pad, 13, true);
    t.tick(40);
    const pressedSources = t.input.pollInputs();
    expect(t.input.photoPressed()).toBe(true);
    expect(pressedSources).toEqual([]);
  });

  it('T takes a photo from the keyboard', async () => {
    const t = await loadInput([]);
    t.frame('kb1');
    t.key('KeyT', true);
    t.frame('kb1');
    expect(t.input.photoPressed()).toBe(true);
  });
});

describe('rumble', () => {
  it('can be switched off', async () => {
    const pad = standardPad();
    const playEffect = vi.fn(() => Promise.resolve());
    (pad as unknown as { vibrationActuator: unknown }).vibrationActuator = { playEffect };
    const t = await loadInput([pad]);
    t.input.rumble('pad0', 1, 1, 100);
    expect(playEffect).toHaveBeenCalledTimes(1);
    t.input.setRumbleEnabled(false);
    t.input.rumble('pad0', 1, 1, 100);
    expect(playEffect).toHaveBeenCalledTimes(1);
  });
});

describe('"I\'m stuck" chord', () => {
  it('needs all four shoulder buttons together (L, R, ZL, ZR), on a standard pad and a HORIPAD', async () => {
    for (const pad of [standardPad(), horiPad()]) {
      const t = await loadInput([pad]);
      t.frame();
      for (const b of [4, 5, 6]) press(pad, b, true);
      t.tick(40);
      expect(t.frame().rescue, pad.id).toBe(false);
      press(pad, 7, true);
      t.tick(40);
      expect(t.frame().rescue, pad.id).toBe(true);
      press(pad, 5, false);
      t.tick(40);
      expect(t.frame().rescue, pad.id).toBe(false);
    }
  });

  it('flop and poop together on a keyboard', async () => {
    const t = await loadInput([]);
    t.key('KeyF', true);
    expect(t.frame('kb1').rescue).toBe(false);
    t.key('KeyG', true);
    expect(t.frame('kb1').rescue).toBe(true);
    expect(t.frame('kb2').rescue).toBe(false);
  });
});

describe('Joining and sharing an atlas', () => {
  it('accepts a DirectInput hat for joining and navigation even between frames', async () => {
    const pad = horiPad();
    const t = await loadInput([pad]);
    const nav: string[] = [];
    const off = t.input.onUiNav(e => nav.push(e));
    t.frame();
    pad.axes[9] = -0.428;
    t.tick(16);
    expect(t.input.pollInputs()).toEqual(['pad0']);
    expect(t.input.getInput('pad0').x).toBe(1);
    t.tick(16);
    expect(t.input.pollInputs()).toEqual([]);
    pad.axes[9] = 1.2857;
    t.tick(16);
    pad.axes[9] = -1;
    t.tick(16);
    pad.axes[9] = 1.2857;
    t.tick(16);
    expect(t.input.pollInputs()).toEqual(['pad0']);
    off();
    expect(nav).toEqual(['right','up']);
  });

  it('ignores a second player jumping, changing tabs or moving while a controller owns the map', async () => {
    const pads = [standardPad(), standardPad(1)];
    const t = await loadInput(pads);
    t.input.bindNavigation(() => ({ mapOpen: true, albumOpen: false, mapSource: 'pad1', players: [], claimMap: vi.fn() }));
    const nav: string[] = [];
    const album = vi.fn();
    t.input.onUiNav(e => nav.push(e));
    t.input.onAlbumSwitch(album);
    t.frame();
    for (const index of [0, 3, 12]) press(pads[0], index, true);
    press(pads[1], 14, true);
    t.frame();
    expect(nav).toEqual(['left']);
    expect(album).not.toHaveBeenCalled();
    expect(t.input.canNavigateMap({ code: 'Enter' } as KeyboardEvent)).toBe(false);
    press(pads[1], 0, true);
    t.frame();
    expect(nav).toEqual(['left', 'confirm']);
  });

  it('keeps the two keyboard players separate', async () => {
    const t = await loadInput([]);
    t.input.bindNavigation(() => ({
      mapOpen: true, albumOpen: false, mapSource: 'kb1',
      players: [{source: 'kb1'}, {source:'kb2'}], claimMap: vi.fn()
    }));
    const allowed = (code:string) => t.input.canNavigateMap({code} as KeyboardEvent);
    expect(allowed('Space')).toBe(true);
    expect(allowed('ArrowRight')).toBe(false);
    expect(allowed('Enter')).toBe(false);
  });

  it('lets the other pad move and use a bumper even on the frame a private atlas closes', async () => {
    const pads = [standardPad(), standardPad(1)];
    const t = await loadInput(pads);
    let open = true;
    t.input.bindNavigation(() => ({
      mapOpen: open, albumOpen: false, mapSource: 'pad0', mapSlot: open ? 0 : null,
      players: [{source: 'pad0'}, {source:'pad1'}], claimMap: vi.fn()
    }));
    const nav: string[] = [];
    t.input.onUiNav(action => {
      nav.push(action);
      if (action === 'back') {
        open = false;
        t.input.discardPendingPresses('pad0');
      }
    });
    t.frame();
    pads[0].axes[0] = 1;
    pads[1].axes[0] = -1;
    press(pads[1], 4, true);
    t.tick(48);
    expect(t.frame().x).toBe(0);
    expect(t.input.getInput('pad1').x).toBe(-1);
    press(pads[0], 1, true);
    press(pads[1], 0, true);
    press(pads[1], 4, false);
    t.tick(48);
    expect(t.input.pollInputs()).toEqual(['pad1']);
    expect(nav).toEqual(['right', 'back']);
    expect(t.input.getInput('pad0').pressed.bonk).toBe(false);
    expect(t.input.getInput('pad1').pressed.jump).toBe(true);
    expect(t.input.getInput('pad1').companion).toBe(true);
  });

  it('routes the other keyboard to gameplay during private sticker browsing', async () => {
    const t = await loadInput([]);
    t.input.bindNavigation(() => ({
      mapOpen: false, albumOpen: true, mapSource: 'kb1', mapSlot: 0,
      players: [{source:'kb1'}, {source:'kb2'}], claimMap: vi.fn()
    }));
    t.key('Space', true);
    t.key('ArrowRight', true);
    t.key('Enter', true);
    expect(t.input.pollInputs()).toEqual(['kb2']);
    expect(t.input.getInput('kb1').pressed.jump).toBe(false);
    expect(t.input.getInput('kb2').x).toBe(1);
    expect(t.input.getInput('kb2').pressed.jump).toBe(true);
  });
});

it('does not feed atlas confirmation back into gameplay or let a simultaneous second input reopen the menu', async () => {
  const pads = [standardPad(), standardPad(1)];
  const t = await loadInput(pads);
  let mapOpen = true;
  t.input.bindNavigation(() => ({ mapOpen, albumOpen: false, mapSource: 'pad0', players: [], claimMap: vi.fn() }));
  const nav: string[] = [];
  t.input.onUiNav(action => {
    nav.push(action);
    mapOpen = false;
    t.input.discardPendingPresses();
  });
  t.frame();
  t.key('Enter', true);
  t.key('Enter', false);
  press(pads[0], 0, true);
  press(pads[1], 0, true);
  t.frame();
  expect(nav).toEqual(['confirm']);
  expect(t.input.getInput('kb2').anyPressed).toBe(false);
  expect(t.input.pollInputs()).toEqual([]);
});

it('switching a standard XInput device to HORI swaps gameplay and menu controls together',async()=>{
 const pad={...standardPad(),id:'Xbox Wireless Controller'};
 const t=await loadInput([pad]);
 const profile=await import('../../src/game/padProfile');
 const nav:string[]=[];
 t.input.onUiNav(n=>nav.push(n));
 t.frame();
 for (const [mode,button] of [['xbox',0],['switch',1],['xbox',0]] as const){
   profile.changeLabels(pad.id,mode);
   press(pad,button,true);
   t.tick(32);
   expect(t.frame().pressed).toMatchObject({jump:true,bonk:false});
   press(pad,button,false);
   t.tick(32);
   t.frame();
 }
 expect(nav).toEqual(['confirm','confirm','confirm']);
});

it('recognises Stadia over standard and raw USB without firing another action on Y', async () => {
  for (const raw of [false, true]) {
    const pad = raw ? horiPad() : standardPad();
    pad.id = raw ? 'USB (Vendor: 18d1 Product: 9400)' : 'Google Stadia Controller';
    const t = await loadInput([pad]);
    const profile = await import('../../src/game/padProfile');
    expect(profile.layout(pad.id)).toBe('stadia');
    expect(profile.actionLabels(pad.id)).toEqual(['A', 'B', 'X', 'Y']);
    t.frame();
    for (const [pos, key] of ['jump', 'bonk', 'lick', 'noise'].entries()) {
      const i = raw ? [0, 1, 3, 4][pos] : pos;
      press(pad, i, true);
      t.tick(32);
      const frame = t.frame();
      expect(Object.keys(frame.pressed).filter(k => frame.pressed[k as keyof typeof frame.pressed])).toEqual([key]);
      press(pad, i, false);
      t.tick(32);
      t.frame();
    }
  }
});
