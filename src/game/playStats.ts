import { create } from 'zustand';
import { loadJson, saveJson, removeKey } from './storage';
import { BUILD, events, labels, STATS_PATH, syncStates, type SyncState, type Event, type Activity } from './playStatsSchema';
import { TEST_MODE } from './testMode';
export type { Activity } from './playStatsSchema';
declare const __LOCAL_PLAY__: boolean;
export const localPlayFile =
  typeof __LOCAL_PLAY__ !== 'undefined' &&
  __LOCAL_PLAY__ &&
  !TEST_MODE &&
  typeof window !== 'undefined' &&
  window.location.protocol === 'http:' &&
  ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);

// Totals by fixed game label only. No sessions, device IDs, timestamps or event history.
const STORE = 'activity-counts:v1';
const OPT_OUT = 'activity-counts:off';
const LIMIT = labels.size;
const validKey = (key: unknown): key is string => typeof key === 'string' && labels.has(key);
const count = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0);
const three = (input: unknown) => [0, 1, 2].map((i) => (Array.isArray(input) ? count(input[i]) : 0));

// Read only known fields even if a save was edited or a previous version stored more.
export function readActivities(raw: unknown) {
  const aggregate = new Map<string, Activity>();
  if (Array.isArray(raw))
    for (const item of raw.slice(0, LIMIT)) {
      if (!validKey(item?.key)) continue;
      const counts: Activity['counts'] = {};
      for (const event of events) {
        const n = count(item.counts?.[event]);
        if (n) counts[event] = n;
      }
      aggregate.set(item.key, { key: item.key, counts, retries: three(item.retries), checkpoints: three(item.checkpoints) });
    }
  return aggregate;
}
let enabled = loadJson(OPT_OUT) !== true;
// An in-progress run must not add its finish to a newly cleared or restarted tally.
let generation = 0;
export const playStatsGeneration = () => generation;
const totals = readActivities(loadJson(STORE));
let dirty = false;
// A complete snapshot replaces the file, so retries or closing twice never add counts.
// Browsers can keep this small request alive even when the game tab closes.
export const useLocalStatsError = create<string>(() => '');
export const usePlayStatsSync = create<SyncState>(() => localPlayFile ? 'unknown' : 'local');
const CLEAR_PENDING = 'activity-counts:clear-pending';
let clearing = localPlayFile && loadJson(CLEAR_PENDING) === true;
let sent = '';
let paused: boolean | undefined;
let busy = false;
let queued = false;
let leaving = false;

async function post(body: string) {
  const response = await fetch(STATS_PATH, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    mode: 'same-origin',
    credentials: 'omit',
    redirect: 'error',
    keepalive: true,
    cache: 'no-store'
  });
  if (!response.ok) throw Error();
  const status = response.headers.get('X-Play-Sync') as SyncState;
  usePlayStatsSync.setState(syncStates.includes(status) ? status : 'unknown');
}

// Serialize writes so a slow request can't restore an old snapshot after a clear.
// Only remember the clear until the local server has taken responsibility for it.
async function sendLocal(check = false) {
  if (!localPlayFile) return;
  queued = true;
  if (busy) return;
  busy = true;
  try {
    while (queued) {
      queued = false;
      if (paused !== !enabled) {
        const requested = !enabled;
        await post(JSON.stringify({ paused: requested }));
        paused = requested;
        sent = '';
        if (paused !== !enabled) continue;
      }
      if (clearing) {
        await post('{"clear":true}');
        clearing = false;
        sent = '';
        removeKey(CLEAR_PENDING);
      }
      const body = enabled && totals.size ? playStatsFile() : '';
      if (body && sent !== body) {
        await post(body);
        sent = body;
      } else if (check) await post('{"status":true}');
      if (leaving) {
        leaving = false;
        if (enabled && usePlayStatsSync.getState() === 'pending') await post('{"flush":true}');
      }
      useLocalStatsError.setState('');
    }
  } catch {
    paused = undefined;
    sent = '';
    usePlayStatsSync.setState('unknown');
    useLocalStatsError.setState(clearing
      ? 'Wissen wacht op de lokale server. Start het spel opnieuw via play.bat.'
      : 'De lokale server is niet bereikbaar. Start het spel via play.bat om het overzicht bij te werken.');
  } finally {
    busy = false;
    if (queued) void sendLocal();
  }
}

export function watchPlayStats() {
  if (!localPlayFile) return;
  void sendLocal(true);
  const poll = setInterval(() => { if (!document.hidden) void sendLocal(true); }, 5000);
  return () => clearInterval(poll);
}

let timer: ReturnType<typeof setTimeout> | undefined;
export function flushPlayStats() {
  clearTimeout(timer);
  timer = undefined;
  if (dirty) dirty = !saveJson(STORE, [...totals.values()]);
  void sendLocal();
}
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  void sendLocal();
  window.addEventListener('online', flushPlayStats);
  window.addEventListener('pagehide', () => {
    leaving = true;
    flushPlayStats();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPlayStats();
  });
}
export function recordPlay(key: string, event: Event, section?: number) {
  if (!enabled || !validKey(key) || !events.includes(event)) return;
  const amount = event === 'finishSeconds' ? Math.round(section ?? 0) : 1;
  if (!Number.isSafeInteger(amount) || amount < 1) return;
  let row = totals.get(key);
  if (!row) {
    if (totals.size >= LIMIT) return;
    row = { key, counts: {}, retries: [0, 0, 0], checkpoints: [0, 0, 0] };
    totals.set(key, row);
  }
  // Compare starts to completions in these same totals. This also handles a
  // new trip after a page reload, without remembering who was on the ride.
  if (event === 'start' && row.counts.finish) row.counts.replay = (row.counts.replay ?? 0) + 1;
  row.counts[event] = (row.counts[event] ?? 0) + amount;
  if (section && Number.isInteger(section) && section >= 1 && section <= 3) {
    if (event === 'retry') row.retries[section - 1]++;
    if (event === 'checkpoint') row.checkpoints[section - 1]++;
  }
  dirty = true;
  if (timer === undefined) timer = setTimeout(flushPlayStats, 15000);
}
export function activityRows() {
  return Array.from(totals.values()).sort(
    (a, b) =>
      (b.counts.retry ?? 0) - (a.counts.retry ?? 0) ||
      (b.counts.start ?? 0) - (a.counts.start ?? 0) ||
      (b.counts.attempt ?? 0) - (a.counts.attempt ?? 0) ||
      (b.counts.seconds ?? 0) - (a.counts.seconds ?? 0) ||
      a.key.localeCompare(b.key, 'nl')
  );
}
export const playStatsEnabled = () => enabled;
export function setPlayStatsEnabled(value: boolean) {
  if (enabled !== value) generation++;
  enabled = value;
  flushPlayStats();
  saveJson(OPT_OUT, !enabled);
}
export function clearPlayStats() {
  generation++;
  clearTimeout(timer);
  dirty = false;
  timer = undefined;
  totals.clear();
  removeKey(STORE);
  sent = '';
  if (localPlayFile) {
    clearing = true;
    saveJson(CLEAR_PENDING, true);
    void sendLocal();
  }
}
export function playStatsFile() {
  return JSON.stringify({ version: 1, build: BUILD, activities: activityRows() }, null, 2);
}
