import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useGameFrame } from '../clock';
import { useJourney } from '../islands/journey';
import { randomStream } from '../rng';
import { debugInfo, players, type PlayerRuntime } from '../runtime';
import { useSettings } from '../settings';
import { useSky } from '../sky/state';
import { useGame } from '../store';
import { systemOn, TEST_MODE, testInvitation } from '../testMode';
import { location, useWorldOffset } from '../worldspace';
import { inPlaySession, racing } from './busy';
import { playing } from './Interactions';
import { parkRounds, type ParkEventId, type ParkRound } from './park-rounds';

type Rounds = Record<ParkEventId, ParkRound>;
const Events = createContext<Rounds | null>(null);

// The atlas lives outside the canvas and opens while the simulation is paused.
// Read the current session on opening, without publishing per-frame changes.
let current: Rounds | undefined;
export function unfinishedRounds() {
  return current && useSettings.getState().surprises ? Object.values(current).filter(e => e.inProgress) : [];
}
export function useParkEvent(id: ParkEventId) {
  return useContext(Events)![id];
}

// Do not allocate meshes and controller textures for every district as it
// streams in. A round carries its own progress across mounts.
export function useVisibleParkEvent(id: ParkEventId) {
  const round = useParkEvent(id);
  const visible = () => round.phase !== 'idle' && round.phase !== 'cooldown';
  const [present, setPresent] = useState(visible);
  useGameFrame(() => {
    const show = visible();
    if (show !== present) setPresent(show);
  });
  return present ? round : null;
}

// The same trail component also runs outside the world park.
export function useLocalRounds() {
  const events = useContext(Events);
  const { id } = useWorldOffset();
  return useMemo(() => events ? Object.values(events).filter((e) => e.place.id === id) : [], [events, id]);
}

function available(p: PlayerRuntime) {
  return playing(p) && !racing.has(p) && !inPlaySession.has(p) && !useSky.getState().slots[p.slot];
}

function eligible(p: PlayerRuntime, area: number) {
  return useSettings.getState().surprises && players.get(p.slot) === p && available(p)
    && location(useJourney.getState().island, p.position).id === area;
}

// The map replaces the world and its local models. Keep one set of rounds
// above that boundary so the next child can pick up where a friend left off.
export function ParkEventDirector({ anchor, title, children }: { anchor: number; title: boolean; children: ReactNode }) {
  const session = useMemo(() => parkRounds(eligible, randomStream('park-invitations')), []);
  const enabled = useSettings((s) => s.surprises) && systemOn('parkEvents') && !title;
  useEffect(() => {
    current = session.events;
    if (TEST_MODE) debugInfo.parkEvents = session.events;
    // Map travel recreates player bodies. A real departure, on the other
    // hand, must not give the next child in that seat an automatic role.
    const unsubscribe = useGame.subscribe((next, prev) => {
      if (next.players === prev.players) return;
      for (const old of prev.players) {
        if (next.players.some((p) => p.slot === old.slot && p.joinedAt === old.joinedAt)) continue;
        for (const round of Object.values(session.events)) {
          round.helpers.delete(old.slot);
          if (round.trailFor === old.slot) round.trailFor = null;
        }
      }
    });
    return () => {
      unsubscribe();
      if (current === session.events) current = undefined;
      session.reset();
      if (TEST_MODE) delete debugInfo.parkEvents;
    };
  }, [session]);
  useEffect(() => {
    if (!enabled) session.reset();
  }, [session, enabled]);

  useGameFrame((_, dt) => {
    if (!enabled || !dt) return;
    const visitors = [];
    for (const p of players.values()) {
      if (available(p)) visitors.push(location(anchor, p.position));
    }
    session.tick(dt, visitors, testInvitation);
  }, -3);

  return <Events.Provider value={session.events}>{children}</Events.Provider>;
}
