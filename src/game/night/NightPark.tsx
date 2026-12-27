import { useLayoutEffect, useMemo } from 'react';
import { useGameFrame } from '../clock';
import { finaleOn } from '../finale';
import { debugInfo } from '../runtime';
import { useGame } from '../store';
import { useSettings } from '../settings';
import { TEST_MODE, systemOn } from '../testMode';
import { parkClock } from './daylight';
import { FallingStars, meteors } from './FallingStars';
import { OwlPaths } from './OwlPaths';
import { OwlTrail, shortcuts } from './trails';

export function NightPark({ anchor }: { anchor: number }) {
  const play = useGame(s => s.phase === 'play');
  return play && systemOn('night') ? <Cycle anchor={anchor} /> : null;
}

function Cycle({ anchor }: { anchor: number }) {
  const surprises = useSettings(s => s.surprises);
  const state = useMemo(() => ({
    clock: parkClock, sky: meteors(), trails: shortcuts.map(path => new OwlTrail(path))
  }), []);
  useLayoutEffect(() => {
    if (TEST_MODE) debugInfo.night = state;
    return () => {
      if (TEST_MODE) delete debugInfo.night;
      parkClock.age = 0;
      parkClock.tick(0, 'day');
    };
  }, [state]);
  useGameFrame((_, dt) => {
    if (!finaleOn()) parkClock.tick(dt, useSettings.getState().night);
  }, -4);
  return surprises ? <>
    <FallingStars anchor={anchor} sky={state.sky} />
    <OwlPaths anchor={anchor} trails={state.trails} />
  </> : null;
}
