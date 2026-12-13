import { loadJson, saveJson } from '../game/storage';

// Labels only. Gameplay always uses physical positions, including on raw USB pads.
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
  if (/switch|horipad (?:s\b|mini)|hori.*mini|nintendo|joy.con|vendor: 057e|0f0d.*00c1|^pro controller/i.test(id)) return 'switch';
  if (/xbox|xinput/i.test(id)) return 'xbox';
  return 'position';
}
export const faces = { switch: ['B', 'A', 'Y', 'X'], xbox: ['A', 'B', 'X', 'Y'], position: ['↓', '→', '←', '↑'] } as const;
export function labels(id?: string) {
  return faces[layout(id)];
}
