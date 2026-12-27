import { inPlaySession, racing } from '../play/busy';
import { hiddenKids } from '../play/hidden';
import { playing } from '../play/Interactions';
import { canBoard, vehicleOf, type PlayerRuntime } from '../runtime';
import { useSky } from '../sky/state';

export const roaming = (p: PlayerRuntime) =>
  playing(p) && canBoard(p) && !vehicleOf.has(p) && !p.swimming && p.position.y < 2.45
  && !hiddenKids.has(p) && !racing.has(p) && !inPlaySession.has(p) && !useSky.getState().slots[p.slot];
