import { useVillageMemory } from './memory';
import { gameNow } from '../clock';
import { MAX_PHOTOS, usePhotos } from '../photo';
let pendingAt = -Infinity;

export function rememberFlip() {
  useVillageMemory.getState().rememberFlip();
  const { photos, startedAt } = usePhotos.getState();
  if (startedAt === null && photos.length < MAX_PHOTOS && !photos.some((p) => p.stunt)) pendingAt = gameNow();
}

export function takeFlip() {
  const age = gameNow() - pendingAt;
  pendingAt = -Infinity;
  return age >= 0 && age < 150;
}
