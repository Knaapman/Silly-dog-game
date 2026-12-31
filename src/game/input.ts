// Unified input: keyboard (two players), up to 4 gamepads and on-screen touch controls.
// pollInputs() runs once per frame; players read their frame with getInput(source).

import { actionSlots, calibrated, layout } from './padProfile';
import { TEST_MODE } from './testMode';

/** 'bot' is the computer buddy (its input is made by buddy.ts, not read from a device). */
export type SourceId = 'kb1' | 'kb2' | 'touch' | 'bot' | `pad${number}`;
export type ActionName = 'jump' | 'bonk' | 'lick' | 'noise' | 'flop' | 'poop' | 'species' | 'hat';
export const ACTIONS: ActionName[] = ['jump', 'bonk', 'lick', 'noise', 'flop', 'poop', 'species', 'hat'];

export type InputFrame = {
  x: number;
  z: number;
  held: Record<ActionName, boolean>;
  pressed: Record<ActionName, boolean>;
  /** How many times each button went down since the last frame (mashing counts every press). */
  presses: Record<ActionName, number>;
  anyPressed: boolean;
  /** The camera button (Capture on Switch-style pads): take a photo. */
  photo?: boolean;
  /** Tap the left trigger for the travel map, hold it to rejoin a friend. */
  travel?: boolean;
  regroup?: boolean;
  /** Tap the left bumper to ask your companion to wait or follow. */
  companion?: boolean;
  /** Open the sticker album (the Home button on a controller). */
  album?: boolean;
  /** Controller only: Start held long enough to open the grown-ups menu. */
  menu?: boolean;
  /** Controller only: Select held long enough to leave the game. */
  leave?: boolean;
  /**
   * The "I'm stuck" chord is down: all four shoulder buttons on a controller, or the flop and poop
   * keys together on a keyboard. Held for a while, it pops the animal back out somewhere safe.
   */
  rescue?: boolean;
};

/** Directional / confirm / back events for navigating menus with a controller. */
export type UiNav = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'map';

type KeyMap = { up: string[]; down: string[]; left: string[]; right: string[]; actions: Record<ActionName, string[]>; photo: string[]; album: string[]; companion: string[] };

export const KEYMAPS: Record<'kb1' | 'kb2', KeyMap> = {
  kb1: {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    actions: {
      // WASD + Q/E/R/F, or the J/K/L/I "diamond" that mirrors a controller.
      jump: ['Space', 'KeyK'],
      bonk: ['KeyE', 'KeyL'],
      lick: ['KeyQ', 'KeyJ'],
      noise: ['KeyR', 'KeyI'],
      flop: ['KeyF', 'KeyU', 'KeyO'],
      poop: ['KeyG', 'KeyP'],
      species: ['Digit1', 'KeyC'],
      hat: ['Digit2', 'KeyX']
    },
    photo: ['KeyT'],
    album: ['KeyB'],
    companion: ['KeyZ']
  },
  kb2: {
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    actions: {
      jump: ['Enter', 'Numpad0'],
      bonk: ['ShiftRight', 'Numpad2'],
      lick: ['ControlRight', 'Numpad1'],
      noise: ['Slash', 'Numpad3'],
      flop: ['Period', 'NumpadDecimal'],
      poop: ['Quote', 'Numpad5'],
      species: ['Comma', 'Numpad7'],
      hat: ['KeyM', 'Numpad9']
    },
    photo: ['Numpad8', 'Backslash'],
    album: ['Numpad4'],
    companion: ['Semicolon', 'Numpad6']
  }
};

// Game slots after applying the controller profile. Both gameplay and menus use them.
const PAD_BUTTONS: Record<ActionName, number[]> = {
  jump: [0],
  bonk: [1],
  lick: [2],
  noise: [3],
  flop: [5],
  poop: [7],
  species: [8],
  hat: [9]
};
const PICKER_BUMPERS = [4, 5];
/** L, R, ZL and ZR: all four held together is the "I'm stuck" chord. */
const PAD_RESCUE = [4, 5, 6, 7];
/** Capture (the camera button on Switch-style pads; Chrome puts it after Home). */
const PAD_CAPTURE = 17;
/** Home opens the current album. */
const PAD_ALBUM = [16];

const STICK_DEADZONE = 0.22;

const keysHeld = new Set<string>();
/** Key presses since the last frame, counted. */
const keysPressed = new Map<string, number>();

const touch = {
  x: 0,
  z: 0,
  held: emptyActions(),
  presses: new Map<ActionName, number>()
};

// Buttons seen down since the last frame. Sampled faster than the frame rate so a quick
// tap from a small hand is never lost, even when the game runs at a low frame rate.
// Sampled faster than the frame rate: counts every press so quick taps (or several taps
// between two slow frames on an old tablet) are never lost.
const sampledPad = new Map<number, boolean[]>();
const pressEdges = new Map<number, number[]>();
const frames = new Map<SourceId, InputFrame>();
export const NO_INPUT: InputFrame = { x: 0, z: 0, held: emptyActions(), pressed: emptyActions(), presses: noPresses(), anyPressed: false };

// Start / Select do two things: a tap changes hat / animal, a long hold opens the menu / leaves.
const TAP_MS = 550;
const MENU_HOLD_MS = 900;
const LEAVE_HOLD_MS = 1500;
const REGROUP_HOLD_MS = 650;
const holdStart = new Map<string, number>();
/** When the sampler first saw each button go down (per pad), so holds are timed from the real press. */
const pressedAt = new Map<number, number[]>();
const holdFired = new Set<string>();
const prevNav = new Map<number, { dir: string }>();
const albumListeners=new Set<()=>void>();
export function onAlbumSwitch(fn:()=>void){albumListeners.add(fn);return ()=>{albumListeners.delete(fn);};}
const navListeners = new Set<(nav: UiNav) => void>();

export function onUiNav(listener: (nav: UiNav) => void) {
  navListeners.add(listener);
  return () => {
    navListeners.delete(listener);
  };
}

function emptyActions(): Record<ActionName, boolean> {
  return { jump: false, bonk: false, lick: false, noise: false, flop: false, poop: false, species: false, hat: false };
}

function noPresses(): Record<ActionName, number> {
  return { jump: 0, bonk: 0, lick: 0, noise: 0, flop: 0, poop: 0, species: 0, hat: 0 };
}

const PREVENT_DEFAULT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Slash', 'Enter', 'Quote']);

/** Clock for Start/Select hold timing: wall time normally, simulated time in test mode. */
let inputNow = () => performance.now();
export function setInputClock(now: () => number) {
  inputNow = now;
}
/** Current time on the input clock (ms). */
export function inputTime() {
  return inputNow();
}

let installed = false;
let anyKeyListener: ((code: string) => void) | null = null;

// DirectInput: left, bottom, right, top, L, R, ZL, ZR, -, +, LS, RS,
// Home, Capture. Expose physical positions to the tester before binding actions.
const DINPUT_TO_STANDARD = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9, 10, 11, -1, -1, -1, -1, 12, 13];
// Unmapped Stadia HID on Windows has a gap before X and Y. Standard
// Gamepad API devices already have the correct indices, even over Bluetooth.
const STADIA_HID = [0, 1, 3, 4, 6, 7, -1, -1, 10, 11, 13, 14, -1, -1, -1, -1, 12, 17];
function physicalButtons(gp:Gamepad) {
  const raw = gp.buttons.map((b) => b.pressed || b.value > 0.5);
  const standard=gp.mapping==='standard';
  const order = calibrated(gp.id, standard);
  const stadia = !standard && layout(gp.id) === 'stadia';
  const hid = stadia && gp.axes.length >= 10;
  const mapping = hid ? STADIA_HID : DINPUT_TO_STANDARD;
  const buttons = standard || (stadia && !hid) ? raw.slice() : mapping.map((i) => i >= 0 && !!raw[i]);
  if (hid) {
    buttons[6] = gp.axes[4] > 0;
    buttons[7] = gp.axes[3] > 0;
  }
  if (stadia && order?.includes(4)) buttons[4] = !!raw[6];
  if(order) for(let i=0;i<4;i++) buttons[i]=!!raw[order[i]];
  if (standard || (stadia && !hid && gp.axes.length < 8)) return buttons;
  // Promote the hat before sampling edges. Navigation, joining and walking then
  // receive the same directions, including short taps between rendered frames.
  const [x, z] = hatDirection(gp);
  buttons[12] = z < 0;
  buttons[13] = z > 0;
  buttons[14] = x < 0;
  buttons[15] = x > 0;
  return buttons;
}

function padButtons(gp:Gamepad){
  const buttons=physicalButtons(gp);
  if(actionSlots(gp.id)[0]===1) [buttons[0],buttons[1]]=[buttons[1],buttons[0]];
  return buttons;
}

// Measure at the sampler's cadence. A quick tap between two slow frames must
// still open the map, never teleport a child. A second shoulder cancels the
// gesture until a fresh press, even if the rescue chord is released in stages.
type Shortcut = 'travel' | 'regroup' | 'companion';
const shoulderDown = new Map<number, { button: 4 | 6; at: number }>();
const shortcuts = new Map<number, Shortcut>();

function canUseShortcut(source: SourceId) {
  const game = context?.();
  if (!game) return true;
  if (game.menuOpen || ((game.mapOpen || game.albumOpen) && (game.mapSlot == null || game.mapSource === source))) return false;
  return game.players.some(p => p.source === source && !p.picking && !p.asleep);
}

function sampleShoulders(index: number, cur: boolean[], last: boolean[]) {
  let down = shoulderDown.get(index);
  const fresh = cur[4] && !last[4] ? 4 : cur[6] && !last[6] ? 6 : null;
  if (!down && !fresh) return;
  if (cur[5] || cur[7] || (cur[4] && cur[6]) || !canUseShortcut(`pad${index}`)) {
    shoulderDown.delete(index);
    shortcuts.delete(index);
    return;
  }
  if (fresh) {
    down = { button: fresh, at: inputNow() };
    shoulderDown.set(index, down);
  }
  if (!down) return;
  if (down.button === 6 && inputNow() - down.at >= REGROUP_HOLD_MS) shortcuts.set(index, 'regroup');
  else if (!cur[down.button]) shortcuts.set(index, down.button === 4 ? 'companion' : 'travel');
  else return;
  shoulderDown.delete(index);
}

function samplePads() {
  const pads = getConnectedPads();
  for (const index of sampledPad.keys()) {
    if (pads.some(p => p.index === index)) continue;
    sampledPad.delete(index);
    pressEdges.delete(index);
    shoulderDown.delete(index);
    shortcuts.delete(index);
  }
  for (const gp of pads) {
    const last = sampledPad.get(gp.index) ?? [];
    const downs = pressEdges.get(gp.index) ?? [];
    const cur = padButtons(gp);
    sampleShoulders(gp.index, cur, last);
    const times = pressedAt.get(gp.index) ?? [];
    cur.forEach((d, i) => {
      if (d && !last[i]) {
        downs[i] = (downs[i] ?? 0) + 1;
        times[i] = inputNow();
      }
    });
    pressedAt.set(gp.index, times);
    sampledPad.set(gp.index, cur);
    pressEdges.set(gp.index, downs);
  }
}

export function installInput() {
  if (installed) return;
  installed = true;
  // Between frames, on real time. Test mode samples once per simulated frame instead (in
  // pollInputs), so a test's button presses land on the same frame every run.
  if (!TEST_MODE) window.setInterval(samplePads, 8);
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
    if (PREVENT_DEFAULT.has(e.code)) e.preventDefault();
    // A capture handler may have already closed the atlas. Do not feed that
    // same confirmation to gameplay as a jump or player joining.
    if (mapEvents.has(e) || (navigationOwner() !== undefined && !playingKey(e.code))) return;
    if (!e.repeat) {
      keysPressed.set(e.code, (keysPressed.get(e.code) ?? 0) + 1);
      anyKeyListener?.(e.code);
    }
    keysHeld.add(e.code);
  });
  window.addEventListener('keyup', (e) => keysHeld.delete(e.code));
  window.addEventListener('blur', () => {
    keysHeld.clear();
    shoulderDown.clear();
    shortcuts.clear();
  });
}

/** Forget key presses that were already handled outside the game loop (e.g. the title screen). */
export function consumeKeyPresses() {
  keysPressed.clear();
}

/** A private reader must never discard another player's pending input. */
export function discardPendingPresses(source?: SourceId | null) {
  navigationCancelled = true;
  if (source) {
    frames.delete(source);
    if (source.startsWith('pad')) {
      const index = Number(source.slice(3));
      pressEdges.delete(index);
      navEdges.delete(index);
      shoulderDown.delete(index);
      shortcuts.delete(index);
      for (const button of [8, 9]) holdStart.delete(`${index}:${button}`);
    } else if (source === 'touch') {
      touch.presses.clear();
    } else {
      for (const code of keysPressed.keys()) if (mapKeySource(code) === source) keysPressed.delete(code);
      for (const code of keysHeld) if (mapKeySource(code) === source) keysHeld.delete(code);
    }
    return;
  }
  keysPressed.clear();
  touch.presses.clear();
  pressEdges.clear();
  navEdges.clear();
  shoulderDown.clear();
  shortcuts.clear();
}

/** Called for every fresh key press (used by the title screen). */
export function onAnyKey(listener: ((code: string) => void) | null) {
  anyKeyListener = listener;
}

export function keyboardSourceForKey(code: string): 'kb1' | 'kb2' | null {
  for (const source of ['kb1', 'kb2'] as const) {
    const map = KEYMAPS[source];
    const all = [...map.up, ...map.down, ...map.left, ...map.right, ...map.album, ...map.photo, ...map.companion, ...Object.values(map.actions).flat()];
    if (all.includes(code)) return source;
  }
  return null;
}

export function setTouchStick(x: number, z: number) {
  touch.x = x;
  touch.z = z;
}

export function setTouchButton(action: ActionName, down: boolean) {
  if (down && !touch.held[action]) touch.presses.set(action, (touch.presses.get(action) ?? 0) + 1);
  touch.held[action] = down;
}

function readKeyboard(source: 'kb1' | 'kb2'): InputFrame {
  const map = KEYMAPS[source];
  const any = (codes: string[]) => codes.some((c) => keysHeld.has(c));
  const count = (codes: string[]) => codes.reduce((n, c) => n + (keysPressed.get(c) ?? 0), 0);
  const tapped = (codes: string[]) => count(codes) > 0;
  let x = (any(map.right) ? 1 : 0) - (any(map.left) ? 1 : 0);
  let z = (any(map.down) ? 1 : 0) - (any(map.up) ? 1 : 0);
  const len = Math.hypot(x, z);
  if (len > 1) {
    x /= len;
    z /= len;
  }
  const held = emptyActions();
  const pressed = emptyActions();
  const presses = noPresses();
  let anyPressed = tapped([...map.up, ...map.down, ...map.left, ...map.right]);
  for (const action of ACTIONS) {
    held[action] = any(map.actions[action]);
    presses[action] = count(map.actions[action]);
    pressed[action] = presses[action] > 0;
    anyPressed ||= pressed[action];
  }
  return {
    x, z, held, pressed, presses, anyPressed,
    regroup: tapped([source === 'kb1' ? 'KeyH' : 'KeyN']),
    companion: tapped(map.companion) && canUseShortcut(source),
    photo: tapped(map.photo), album: tapped(map.album), rescue: held.flop && held.poop
  };
}

function readTouch(): InputFrame {
  const pressed = emptyActions();
  const presses = noPresses();
  let anyPressed = false;
  touch.presses.forEach((n, a) => {
    presses[a] = n;
    pressed[a] = true;
    anyPressed = true;
  });
  touch.presses.clear();
  return { x: touch.x, z: touch.z, held: { ...touch.held }, pressed, presses, anyPressed, rescue: touch.held.flop && touch.held.poop };
}

/**
 * D-pad for controllers without the "standard" mapping: many report it on axes 6/7, and
 * DirectInput pads report a single hat axis (usually 9) that steps from -1 (up) clockwise.
 */
function hatDirection(gp: Gamepad): [number, number] {
  if (gp.mapping === 'standard') return [0, 0];
  const hat = gp.axes.length > 9 ? gp.axes[9] : undefined;
  if (hat != null && hat >= -1.05 && hat <= 1.05) {
    const step = Math.round(((hat + 1) / 2) * 7);
    const dirs: [number, number][] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
    return dirs[Math.max(0, Math.min(7, step))];
  }
  if (gp.axes.length >= 8) {
    const hx = gp.axes[6];
    const hz = gp.axes[7];
    return [Math.abs(hx) > 0.5 ? Math.sign(hx) : 0, Math.abs(hz) > 0.5 ? Math.sign(hz) : 0];
  }
  return [0, 0];
}

function readPad(gp: Gamepad): InputFrame {
  const now = padButtons(gp);
  const downs = pressEdges.get(gp.index) ?? [];
  pressEdges.set(gp.index, []);
  const tapped = (i: number) => (downs[i] ?? 0) > 0;
  // Held this frame, or pressed-and-released since the last one.
  const buttons = now.map((down, i) => down || tapped(i));
  const clock = inputNow();

  let x = gp.axes[0] ?? 0;
  let z = gp.axes[1] ?? 0;
  const mag = Math.hypot(x, z);
  if (mag < STICK_DEADZONE) {
    x = 0;
    z = 0;
  } else {
    const scaled = Math.min(1, (mag - STICK_DEADZONE) / (1 - STICK_DEADZONE));
    x = (x / mag) * scaled;
    z = (z / mag) * scaled;
  }
  // D-pad also moves: many small kids find it easier than the stick.
  const dx = (buttons[15] ? 1 : 0) - (buttons[14] ? 1 : 0);
  const dz = (buttons[13] ? 1 : 0) - (buttons[12] ? 1 : 0);
  if (dx !== 0 || dz !== 0) {
    const l = Math.hypot(dx, dz);
    x = dx / l;
    z = dz / l;
  }

  const held = emptyActions();
  const pressed = emptyActions();
  const presses = noPresses();
  const picking = context?.().players.some(p => p.source === `pad${gp.index}` && p.picking);
  let anyPressed = tapped(4) || tapped(6);
  for (const action of ACTIONS) {
    if (action === 'species' || action === 'hat') continue;
    // Both bumpers still cycle colour profiles while choosing an animal.
    const slots = action === 'flop' && picking ? PICKER_BUMPERS : PAD_BUTTONS[action];
    held[action] = slots.some((i) => now[i]);
    presses[action] = slots.reduce((n, i) => n + (downs[i] ?? 0), 0);
    pressed[action] = presses[action] > 0;
    anyPressed ||= pressed[action];
  }
  if ([12, 13, 14, 15].some(tapped)) anyPressed = true;

  // Select (8) / Start (9): tap on release, or a long hold.
  let menu = false;
  let leave = false;
  for (const [button, action, holdMs] of [
    [8, 'species', LEAVE_HOLD_MS],
    [9, 'hat', MENU_HOLD_MS]
  ] as const) {
    const key = `${gp.index}:${button}`;
    if (tapped(button)) {
      if (!holdStart.has(key)) holdFired.delete(key);
      holdStart.set(key, pressedAt.get(gp.index)?.[button] ?? clock);
      anyPressed = true;
    }
    const since = holdStart.has(key) ? clock - holdStart.get(key)! : 0;
    if (now[button] && since >= holdMs && !holdFired.has(key)) {
      holdFired.add(key);
      if (button === 9) menu = true;
      else leave = true;
    }
    if (!now[button] && holdStart.has(key)) {
      if (since < TAP_MS && !holdFired.has(key)) {
        pressed[action] = true;
        presses[action] = 1;
      }
      holdStart.delete(key);
      holdFired.delete(key);
    }
    held[action] = now[button];
  }
  navEdges.set(gp.index, downs);
  const shortcut = shortcuts.get(gp.index);
  shortcuts.delete(gp.index);
  return {
    x, z, held, pressed, presses, anyPressed, menu, leave,
    travel: shortcut === 'travel', regroup: shortcut === 'regroup', companion: shortcut === 'companion',
    photo: tapped(PAD_CAPTURE), album: PAD_ALBUM.some(tapped), rescue: PAD_RESCUE.every((i) => now[i])
  };
}

const navEdges = new Map<number, number[]>();
let navigationCancelled = false;

// The game store supplies a live snapshot. Reading it lazily avoids importing
// the game (and graphics) in input-only clients such as the controller tester.
type NavigationContext = {
  mapSource: SourceId | null;
  mapSlot?: number | null;
  mapOpen: boolean;
  albumOpen: boolean;
  menuOpen?: boolean;
  players: readonly { source: SourceId; picking?: boolean; asleep?: boolean }[];
  claimMap: (source: SourceId) => void;
};
let context: (() => NavigationContext) | undefined;
export function bindNavigation(read: () => NavigationContext) {
  context = read;
}

function navigationOwner() {
  const game = context?.();
  if (!game || !(game.mapOpen || game.albumOpen)) return undefined;
  const owner = game.mapSource;
  // A private map closes on disconnection. Never pass it to the other pad
  // while that disconnection is still being processed.
  return owner && (game.mapSlot != null || isSourceConnected(owner)) ? owner : null;
}

function mapKeySource(code: string) {
  return code === 'KeyH' ? 'kb1' : code === 'KeyN' ? 'kb2' : keyboardSourceForKey(code) ?? (code.startsWith('Numpad') ? 'kb2' : null);
}

function playingKey(code: string) {
  const game = context?.();
  if (game?.mapSlot == null) return false;
  const source = mapKeySource(code);
  return source !== game.mapSource && game.players.some(p => p.source === source && !p.asleep);
}

const mapEvents = new WeakSet<KeyboardEvent>();
export function canNavigateMap(e: KeyboardEvent): boolean {
  const owner = navigationOwner();
  // Escape remains an emergency exit on a computer.
  if (owner === undefined || e.code === 'Escape') return true;
  if (playingKey(e.code)) return false;
  mapEvents.add(e);
  const game = context?.();
  if (!game) return false;
  const source = mapKeySource(e.code);
  const twoKeyboards = game.players.filter((p) => p.source === 'kb1' || p.source === 'kb2').length > 1;
  if (owner === null) {
    // A pointer-opened map can be taken over by moving first. A stray jump
    // while walking must not send the whole group to the default destination.
    if (source && (e.code.startsWith('Arrow') || ['KeyA','KeyS','KeyW','KeyD'].includes(e.code))) {
      game.claimMap(source);
      return true;
    }
    return !['KeyH','KeyN','Enter','NumpadEnter','Numpad0','Space','KeyK'].includes(e.code);
  }
  if (owner !== 'kb1' && owner !== 'kb2') return false;
  return !twoKeyboards || !source || source === owner;
}


/** Menu navigation from every controller: edges on D-pad/stick, A = confirm, B/Start = back. */
function readPadNav(gp: Gamepad) {
  const edges = navEdges.get(gp.index) ?? [];
  const count = (i: number) => edges[i] ?? 0;
  const prev = prevNav.get(gp.index) ?? { dir: '' };
  // Analog stick: one step per push.
  const sx = gp.axes[0] ?? 0;
  const sz = gp.axes[1] ?? 0;
  let dir = '';
  if (Math.abs(sx) > 0.6 || Math.abs(sz) > 0.6) {
    dir = Math.abs(sx) > Math.abs(sz) ? (sx > 0 ? 'right' : 'left') : sz > 0 ? 'down' : 'up';
  }
  prevNav.set(gp.index, { dir });
  if (navigationCancelled || navListeners.size === 0) return;
  const owner = navigationOwner();
  const source: SourceId = `pad${gp.index}`;
  if (owner === null) {
    if ((!dir || dir === prev.dir) && ![1, 9, 12, 13, 14, 15].some(count)) return;
    context?.().claimMap(source);
  } else if (owner !== undefined && owner !== source) return;
  const emit = (nav: UiNav, times = 1) => {
    for (let k = 0; k < times && !navigationCancelled; k += 1) navListeners.forEach((l) => l(nav));
  };
  if (dir && dir !== prev.dir) emit(dir as UiNav);
  // D-pad: every press counts, even several between two slow frames.
  emit('up', count(12));
  emit('down', count(13));
  emit('left', count(14));
  emit('right', count(15));
  if (!navigationCancelled && count(3) > 0) albumListeners.forEach(fn => fn());
  if (count(2) > 0) emit('map');
  if (count(0) > 0) emit('confirm');
  if (count(1) > 0 || count(9) > 0) {
    // Closing the menu with Start must not also count as a "change hat" tap.
    if (count(9) > 0) holdFired.add(`${gp.index}:9`);
    emit('back');
  }
}

/** What the controller tester shows about one pad. */
export type PadSnapshot = {
  index: number;
  id: string;
  /** True when the browser knows the layout; false = read as DirectInput and translated. */
  standard: boolean;
  /** Buttons exactly as the pad reports them. */
  raw: boolean[];
  /** Calibrated physical positions for the drawing: 0 bottom, 1 right, ... 17 Capture. */
  buttons: boolean[];
  stick: [number, number];
  dpad: [number, number];
};

export function padSnapshots(): PadSnapshot[] {
  return getConnectedPads().map((gp) => {
    const buttons = physicalButtons(gp);
    return {
      index: gp.index,
      id: gp.id,
      standard: gp.mapping === 'standard',
      raw: gp.buttons.map((b) => b.pressed || b.value > 0.5),
      buttons,
      stick: [gp.axes[0] ?? 0, gp.axes[1] ?? 0],
      dpad: [(buttons[15] ? 1 : 0) - (buttons[14] ? 1 : 0), (buttons[13] ? 1 : 0) - (buttons[12] ? 1 : 0)]
    };
  });
}

export function getConnectedPads(): Gamepad[] {
  if (typeof navigator === 'undefined' || !navigator.getGamepads) return [];
  return Array.from(navigator.getGamepads()).filter((g): g is Gamepad => !!g && g.connected);
}

/** Samples every input source. Returns the sources that pressed something this frame. */
export function pollInputs(): SourceId[] {
  navigationCancelled = false;
  const pressedSources: SourceId[] = [];
  frames.clear();
  // Snapshot before navigation. A confirm/back can close the map mid-poll,
  // but that same button must not reach gameplay in this frame.
  const game = context?.();
  const reader = game?.mapSlot != null ? game.mapSource : null;
  const record = (source: SourceId, frame: InputFrame) => {
    if (source === reader) return;
    frames.set(source, frame);
    if (frame.anyPressed) pressedSources.push(source);
  };

  for (const source of ['kb1', 'kb2'] as const) {
    record(source, readKeyboard(source));
  }
  keysPressed.clear();

  record('touch', readTouch());

  samplePads();
  for (const gp of getConnectedPads()) {
    const source: SourceId = `pad${gp.index}`;
    record(source, readPad(gp));
    readPadNav(gp);
  }
  return pressedSources;
}

export function padIdOf(source: SourceId) {
  if (!source.startsWith('pad')) return undefined;
  const index = Number(source.slice(3));
  return getConnectedPads().find((g) => g.index === index)?.id;
}

export function rumbleAll(sources: SourceId[], strong: number, weak: number, durationMs: number) {
  sources.forEach((s) => rumble(s, strong, weak, durationMs));
}

export function getInput(source: SourceId): InputFrame {
  return frames.get(source) ?? NO_INPUT;
}

/** Did any keyboard or controller press the camera button this frame? */
export function photoPressed() {
  for (const frame of frames.values()) if (frame.photo) return true;
  return false;
}

/** An input frame put together by code (the buddy). */
export function makeInputFrame(x = 0, z = 0, pressed: Partial<Record<ActionName, boolean>> = {}): InputFrame {
  const p = { ...emptyActions(), ...pressed };
  const presses = noPresses();
  for (const a of ACTIONS) presses[a] = p[a] ? 1 : 0;
  return { x, z, held: p, pressed: p, presses, anyPressed: false };
}

/** Hand a code-made input frame to a source for this frame (after pollInputs). */
export function setInputFrame(source: SourceId, frame: InputFrame) {
  frames.set(source, frame);
}

/** Did anyone ask for the sticker album this frame? */
export function albumSource(): SourceId | undefined {
  for (const [source, frame] of frames) if (frame.album) return source;
}
export function albumPressed() {
  return albumSource() !== undefined;
}

/** Find a deliberate stick push, ignoring drift on controllers sitting idle. */
export function movedStick(): SourceId | undefined {
  for (const [source, frame] of frames) {
    if (source !== 'bot' && Math.hypot(frame.x,frame.z) > .6) return source;
  }
}

export function isSourceConnected(source: SourceId) {
  if (!source.startsWith('pad')) return true;
  const index = Number(source.slice(3));
  return getConnectedPads().some((g) => g.index === index);
}

let rumbleEnabled = true;
/** Grown-ups can switch controller rumble off. */
export function setRumbleEnabled(on: boolean) {
  rumbleEnabled = on;
}

export function rumble(source: SourceId, strong: number, weak: number, durationMs: number) {
  if (!rumbleEnabled || !source.startsWith('pad')) return;
  const index = Number(source.slice(3));
  const gp = getConnectedPads().find((g) => g.index === index);
  const actuator = gp?.vibrationActuator as
    | { playEffect?: (type: string, params: Record<string, number>) => Promise<unknown> }
    | null
    | undefined;
  actuator?.playEffect?.('dual-rumble', { duration: durationMs, strongMagnitude: strong, weakMagnitude: weak })?.catch(() => {});
}
