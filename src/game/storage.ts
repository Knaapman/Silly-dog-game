import { create } from 'zustand';
import { TEST_MODE } from './testMode';

// Small, forgiving wrapper around localStorage. Storage can be missing, full, or throw
// (private windows, blocked site data): then things simply aren't remembered. Test mode never
// reads or writes it, so every test starts from the same clean park.

export const useSaveWarning = create<boolean>(() => false);

const PREFIX = 'silly-park:';

// A local installation can request a single restart. Run before the stores
// hydrate, never from a link or a query string. Ordinary updates carry no
// request. Keep controller bindings, family photos and parental preferences.
export function restartOnce(store: Storage, request: string) {
  const marker = PREFIX + 'last-restart';
  if (!request || store.getItem(marker) === request) return false;
  const keys = Object.keys(store).filter(k => k.startsWith(PREFIX));
  for (const k of keys) {
    const name = k.slice(PREFIX.length);
    if (/^(settings:|simple-controls:|pad-labels:|switch-buttons:|stadia-buttons:|activity-counts:|playlog:|photos:)/.test(name)) continue;
    store.removeItem(k);
  }
  store.setItem(marker, request);
  return true;
}

export let startedOver = false;
if (!TEST_MODE && typeof document !== 'undefined' && document.location?.protocol === 'file:') {
  const request = document.documentElement.dataset.startOver;
  if (request) {
    try { startedOver = restartOnce(window.localStorage, request); }
    catch { useSaveWarning.setState(true); }
  }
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
