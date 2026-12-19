import { recordPlay } from '../playStats';
import { useEffect, createContext, useContext, useMemo, useRef, type ReactNode } from 'react';
import { CylinderGeometry, Group, Vector3 } from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, type PlayerRuntime } from '../runtime';
import { playBell, playTwinkle } from '../audio';
import { burstConfetti, emit } from '../fx';
import { cuts } from '../lands/portal-views';
import { setRun, useSky, runTitle } from './state';
import { FinishPads } from './Station';

export function moveTo(p: PlayerRuntime, x: number, z: number) {
  p.position.set(x, 1.1, z);
  const body = p.getBody();
  body?.setTranslation(p.position, true);
  body?.setLinvel({ x: 0, y: 0, z: 0 }, true);
  cuts.add(p.slot);
}
function api(id: number, x: number, z: number, level: number) {
  return {
    id,
    level,
    players: () => Array.from(players.values()).filter((p) => !p.bot && !p.asleep && Math.abs(p.position.x - x) < 48),
    local: (p: PlayerRuntime) => new Vector3(p.position.x - x, p.position.y, p.position.z - z),
    reset: (p: PlayerRuntime) => {
      const run = useSky.getState().slots[p.slot];
      if (run?.id !== id || run.level !== level) return;
      if (!run.finished) {
        recordPlay(runTitle(run), 'retry', run.checkpoint + 1);
        setRun(p.slot, { ...run, retries: run.retries + 1 });
      }
      moveTo(p, x + (p.slot % 2 ? 1 : -1) * 0.92, z - 28 * run.checkpoint + Math.floor(p.slot / 2));
      emit('puff', p.position, { color: '#fff8dc', count: 10, speed: 2, up: 2 });
    }
  };
}
const Context = createContext<ReturnType<typeof api> | null>(null);
export const useCourse = () => useContext(Context)!;
export function Course({ id, x, z, level, children }: { id: number; level: number; x: number; z: number; children: ReactNode }) {
  const c = useMemo(() => api(id, x, z, level), [id, x, z, level]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    for (const p of c.players()) {
      const run = useSky.getState().slots[p.slot];
      if (run?.id !== id || run.level !== level) continue;
      const q = c.local(p);
      if (q.y < -3 || q.z > 5 || q.z < -90 || Math.abs(q.x) > 32) {
        c.reset(p);
        continue;
      }
      const next = run.checkpoint + 1;
      if (next > 3 || !p.grounded || Math.abs(q.z + 28 * next) > 3.96 || Math.abs(q.x) > 6.1 || q.y > 2.5) continue;
      setRun(p.slot, { ...run, checkpoint: next, finished: next === 3 });
      playBell(p.position);
      burstConfetti(p.position, next === 3 ? 70 : 14);
    }
  });
  return (
    <Context.Provider value={c}>
      {children}
      {[1, 2, 3].map((i) => (
        <group key={i} position={[0, 0, -28 * i]}>
          {[-1, 1].map((side) => (
            <group key={side} position={[5.6 * side, 0, 0]}>
              <mesh position={[0, 1.55, 0]}>
                <cylinderGeometry args={[0.075, 0.12, 3.1, 8]} />
                <meshLambertMaterial color="#533057" />
              </mesh>
              <mesh position={[-side * 0.65, 2.52, 0]}>
                <boxGeometry args={[1.3, 0.86, 0.12]} />
                <meshLambertMaterial color={i === 3 ? '#ffc42c' : '#01cdc5'} />
              </mesh>
              <mesh position={[0, 3.2, 0]}>
                <sphereGeometry args={[0.19, 10, 8]} />
                <meshBasicMaterial color="#fff4b9" />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      <group position={[0, 0, -86]}>
        <FinishPads level={level} />
      </group>
    </Context.Provider>
  );
}
export function Marker({ kind, index, x, y, z }: { kind: 'hard' | 'secret'; index: number; x: number; y: number; z: number }) {
  const course = useCourse(),
    ref = useRef<Group>(null),
    pink = kind === 'secret';
  const star = useMemo(() => {
    if (!pink) return;
    const g = new CylinderGeometry(0.73, 0.73, 0.24, 10).rotateX(Math.PI / 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++)
      if (Math.round((Math.atan2(pos.getX(i), pos.getY(i)) * 5) / Math.PI) % 2) {
        pos.setXY(i, pos.getX(i) * 0.49, pos.getY(i) * 0.49);
      }
    g.computeVertexNormals();
    return g;
  }, [pink]);
  useEffect(() => () => star?.dispose(), [star]);
  useGameFrame((_, dt) => {
    if (!dt) return;
    ref.current.position.y = y + 0.13 * Math.sin(gameClock.time * 3);
    ref.current.rotation.y = Math.sin(gameClock.time * 2) * 0.75;
    let pending = false,
      seen = false;
    for (const p of course.players()) {
      const s = useSky.getState().slots[p.slot];
      if (s?.id !== course.id || s.level !== course.level) continue;
      seen = true;
      if (s.finished || (pink ? s.secret : s.mask & (1 << index))) continue;
      const q = course.local(p);
      if (Math.hypot(q.x - x, q.y - y, q.z - z) > 1.65) {
        pending = true;
        continue;
      }
      setRun(p.slot, pink ? { ...s, secret: true } : { ...s, mask: s.mask | (1 << index) });
      playTwinkle(p.position, 1.3);
      emit('star', p.position, { color: pink ? '#ff5294' : '#ffc936', up: 4, count: 18, speed: 3 });
    }
    ref.current.visible = !seen || pending;
  });
  return (
    <group ref={ref} position={[x, y, z]}>
      <mesh>
        {pink ? <primitive object={star} attach="geometry" /> : <octahedronGeometry args={[0.62]} />}
        <meshLambertMaterial color={pink ? '#ff277b' : '#ffb300'} emissive={pink ? '#8f144a' : '#a75b00'} flatShading />
      </mesh>
      <mesh position={[0, 0, pink ? 0.145 : 0.48]}>
        <octahedronGeometry args={[0.15]} />
        <meshBasicMaterial color="#fffadf" />
      </mesh>
    </group>
  );
}
