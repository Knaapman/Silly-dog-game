import { loadJson, saveJson } from './storage';

// A preference belongs to a controller model, not to a player number.
// Keep the original key so previous manual Switch choices become functional.
export const styles = ['auto', 'switch', 'xbox', 'stadia', 'position'] as const;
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
  if (/stadia|18d1.*9400/i.test(id)) return 'stadia';
  if (/switch|hori.*(?:mini|pad +s\b|switch)|hori[- ]?pad\b|nintendo|joy.con|vendor: 057e|0f0d.*00c1|^pro controller/i.test(id))
    return 'switch';
  if (/xbox|xinput/i.test(id)) return 'xbox';
  return 'position';
}
export const faces = { switch: ['B', 'A', 'Y', 'X'], stadia: ['A', 'B', 'X', 'Y'], xbox: ['A', 'B', 'X', 'Y'], position: ['↓', '→', '←', '↑'] } as const;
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
export type LearnStyle = 'switch' | 'stadia';
function profileKey(id: string, standard: boolean, style: LearnStyle) {
  return style + '-buttons:' + (standard ? 'standard' : 'usb') + ':' + id;
}
function valid(value: unknown, max: number): value is number[] {
  return (
    Array.isArray(value) &&
    value.length === 4 &&
    new Set(value).size === 4 &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n <= max)
  );
}
export function calibrated(id: string, standard: boolean) {
  const style = layout(id);
  if (style !== 'switch' && style !== 'stadia') return null;
  const key = profileKey(id, standard, style);
  if (!saved.has(key)) {
    const order = loadJson<number[]>(key);
    saved.set(key, valid(order, style === 'stadia' && !standard ? 4 : 3) ? order : null);
  }
  return saved.get(key);
}
export function learnButtons(id: string, standard: boolean, indices: number[], style: LearnStyle) {
  if (!valid(indices, style === 'stadia' && !standard ? 4 : 3)) return false;
  // Entered as A,B,X,Y. Store the physical slots in bottom, right, left, top order.
  const [a, b, x, y] = indices,
    order = style === 'switch' ? [b, a, y, x] : [a, b, x, y],
    key = profileKey(id, standard, style);
  saved.set(key, order);
  saveJson(key, order);
  changeLabels(id, style);
  return true;
}
