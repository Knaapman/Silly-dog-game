import { getInput, setInputFrame, type SourceId, type ActionName } from '../input';
import { useGame } from '../store';
import type { PlayerRuntime } from '../runtime';
import { simpleControls } from '../assist';
import { gameClock } from '../clock';

export function playing(p: PlayerRuntime) {
  const game = useGame.getState();
  return game.phase === 'play' && game.mapSlot !== p.slot && !p.bot && !p.asleep && game.players.some((c) => c.slot === p.slot && !c.picking && !c.asleep);
}
export const controls = (p: PlayerRuntime) => getInput(p.source as SourceId);
const claims = new WeakMap<PlayerRuntime, number>();
export function take(p: PlayerRuntime, button: ActionName) {
  const f = controls(p);
  if (!f.pressed[button] || claims.get(p) === gameClock.time) return false;
  claims.set(p, gameClock.time);
  setInputFrame(p.source as SourceId, { ...f, pressed: { ...f.pressed, [button]: false }, held: { ...f.held, [button]: false } });
  return true;
}
export function grab(p: PlayerRuntime) {
  return take(p, 'lick') || (simpleControls(p.slot) && take(p, 'noise'));
}
