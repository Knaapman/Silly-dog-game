import type { Camera } from 'three';
import type { PlayerRuntime } from '../runtime';
import { cameraGroups } from '../views';
import { district } from '../worldspace';
import { club } from './club-rewards';
import type { Studio } from './studio';

// Drawers need one canvas each. Everyone watching shares the same projector,
// even on opposite sides of the room. Keep other children playing together
// unless the normal distance rule would split their group.
export function studioGroups(kids: PlayerRuntime[], studio: Studio, previous: number[][], span: number, separate: boolean) {
  const audience = studio.watching.map(slot => kids.find(p => p.slot === slot)).filter((p): p is PlayerRuntime => !!p);
  const artists = kids.filter(p => studio.editing.includes(p.slot));
  const outside = kids.filter(p => !audience.includes(p) && !artists.includes(p));
  const groups = separate ? cameraGroups(outside, previous, span) : outside.length ? [outside] : [];
  for (const artist of artists) groups.push([artist]);
  if (audience.length) groups.push(audience);
  return groups.sort((a, b) => a[0].slot - b[0].slot);
}

export function faceScreen(cam: Camera, anchor: number, aspect: number) {
  const home = district(anchor, -1);
  const x = home.x + club.x, z = home.z + club.z - 3.04;
  // Keep the bottom fifth of the pane for the transport controls. A tall
  // half-screen needs more horizontal room than a full landscape display.
  const distance = Math.max(3.43, 4.65 / aspect) / Math.tan(Math.PI / 8);
  cam.position.set(x, 3.27, z + distance);
  cam.lookAt(x, 2.12, z);
  cam.layers.set(0);
}
