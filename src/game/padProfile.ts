import { loadJson, saveJson } from './storage';

// A preference belongs to a controller model, not to a player number.
// Keep the original key so previous manual Switch choices become functional.
export const styles = ['auto', 'switch', 'xbox', 'position'] as const;
export type Style = (typeof styles)[number];
const overrides = new Map<string, Style>();
export function preference(id: string): Style {
  const value = overrides.get(id) ?? loadJson<Style>('pad-labels:' + id);
  const result = value && styles.includes(value) ? value : 'auto';
  overrides.set(id, result);
  return result;
}
export function changeLabels(id: string, style: Style) {
  overrides.set(id, style);
  saveJson('pad-labels:' + id, style);
}
export function layout(id = '') {
  const mode = preference(id);
  if (mode !== 'auto') return mode;
  if (/switch|hori.*(?:mini|pad +s\b|switch)|hori[- ]?pad\b|nintendo|joy.con|vendor: 057e|0f0d.*00c1|^pro controller/i.test(id))
    return 'switch';
  if (/xbox|xinput/i.test(id)) return 'xbox';
  return 'position';
}
export const faces = { switch: ['B', 'A', 'Y', 'X'], xbox: ['A', 'B', 'X', 'Y'], position: ['↓', '→', '←', '↑'] } as const;
export function labels(id?: string) {
  return faces[layout(id)];
}

// Physical slots are south, east, west, north. Game slots are jump/choose,
// bonk/back, lick/book, sound. B is below A on a Switch-style controller.
const switchOrder = [1, 0, 2, 3] as const,
  standardOrder = [0, 1, 2, 3] as const;
export function actionSlots(id?: string) {
  return layout(id) === 'switch' ? switchOrder : standardOrder;
}
const switchActions = ['A', 'B', 'Y', 'X'] as const;
export function actionLabels(id?: string) {
  return layout(id) === 'switch' ? switchActions : labels(id);
}

// Some adapters expose a generic Xbox name and permute the face buttons.
// Store actual hardware indices separately from both the lettering and USB
// mapping. A different driver for the same model can report different indices.
const saved = new Map<string, number[] | null>();
function profileKey(id: string, standard: boolean) {
  return 'switch-buttons:' + (standard ? 'standard' : 'usb') + ':' + id;
}
function valid(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    new Set(value).size === 4 &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n <= 3)
  );
}
export function calibrated(id: string, standard: boolean) {
  const key = profileKey(id, standard);
  if (!saved.has(key)) {
    const order = loadJson<number[]>(key);
    saved.set(key, valid(order) ? order : null);
  }
  return saved.get(key);
}
export function learnSwitch(id: string, standard: boolean, indices: number[]) {
  if (!valid(indices)) return false;
  // Entered as A,B,X,Y. The tester draws bottom (B),right (A),left (Y),top (X).
  const [a, b, x, y] = indices,
    order = [b, a, y, x],
    key = profileKey(id, standard);
  saved.set(key, order);
  saveJson(key, order);
  changeLabels(id, 'switch');
  return true;
}
