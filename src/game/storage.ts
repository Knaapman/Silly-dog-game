import { create } from 'zustand';
import { TEST_MODE } from './testMode';

// Small, forgiving wrapper around localStorage. Storage can be missing, full, or throw
// (private windows, blocked site data): then things simply aren't remembered. Test mode never
// reads or writes it, so every test starts from the same clean park.

export const useSaveWarning = create<boolean>(() => false);

const PREFIX = 'silly-park:';

// Both the parent menu and a one-time local installation request start here,
// before any game store hydrates. An ordinary update or link cannot reset play.
const pending = 'restart-pending';
const marker = PREFIX + 'last-restart';
const keep = /^(settings:|simple-controls:|pad-labels:|switch-buttons:|stadia-buttons:|activity-counts:|playlog:|photos:|drawing:)/;

export function restartOnce(store: Storage, request: string) {
  const manual = store.getItem(PREFIX + pending) === 'true';
  if (!manual && (!request || store.getItem(marker) === request)) return false;
  const keys = Object.keys(store).filter(k => k.startsWith(PREFIX));
  for (const k of keys) {
    const name = k.slice(PREFIX.length);
    if (k === marker || name === pending || keep.test(name)) continue;
    store.removeItem(k);
  }
  // Keep the child's original artwork and unfinished sketches in the gallery.
  // A previously selected drawing must not follow them into the new game.
  for (const k of keys) {
    if (!k.startsWith(PREFIX + 'drawing:v1:')) continue;
    let album;
    try { album = JSON.parse(store.getItem(k) ?? 'null'); } catch { continue; }
    if (Number.isInteger(album?.active) && album.active >= 0) {
      store.setItem(k, JSON.stringify({ ...album, active: -1 }));
    }
  }
  if (request) store.setItem(marker, request);
  if (manual) store.removeItem(PREFIX + pending);
  return true;
}

export function startNewGame() {
  // Reload after the old scene has finished saving on pagehide. This resets
  // active rides, players, hats and minigames as well as saved checkpoints.
  if (saveJson(pending, true)) window.location.reload();
}

export let startedOver = false;
if (!TEST_MODE && typeof document !== 'undefined') {
  const request = document.location?.protocol === 'file:' ? document.documentElement.dataset.startOver : '';
  try { startedOver = restartOnce(window.localStorage, request ?? ''); }
  catch { useSaveWarning.setState(true); }
}

export function loadJson<T>(key: string): T | undefined {
  if (TEST_MODE) return undefined;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    return raw == null ? undefined : (JSON.parse(raw) as T);
  } catch {
    return undefined;
  }
}

/** Returns false when it couldn't be saved (no storage, or it's full). */
export function saveJson(key: string, value: unknown): boolean {
  if (TEST_MODE) return true;
  try {
    const json = JSON.stringify(value);
    const store = window.localStorage;
    // Leave room for discoveries and profile updates. Trailing whitespace is valid
    // JSON even if the page closes between these two atomic writes.
    if (key.startsWith('memory:') && typeof value === 'string') {
      store.setItem(PREFIX + key, json + ' '.repeat(32768));
    }
    store.setItem(PREFIX + key, json);
    return true;
  } catch {
    useSaveWarning.setState(true);
    return false;
  }
}

export function removeKey(key: string) {
  if (TEST_MODE) return;
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // nothing to do
  }
}
