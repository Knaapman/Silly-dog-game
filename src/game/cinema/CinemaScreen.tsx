import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { useGameFrame } from '../clock';
import { useStudio } from '../play/studio';
import { Parts, cherry, gold, ink, milk, sea } from '../yard/toys';
import { advanceFilm, playback, premiere, project, useCinema } from './library';
import { duration } from './reel';
import { score } from './score';
import { StageScreen } from './Stage';

function machine() {
  const m = new Parts(), forward: [number, number, number] = [Math.PI / 2, 0, 0];
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.rod(ink, [x * .52, .12, z * .42], [x * .29, 1, z * .2], .095);
  m.box(sea, [0, 1.25, 0], [1.32, .89, .84], .16);
  m.disc(ink, [0, 1.26, .53], .38, .44, forward);
  m.disc(gold, [0, 1.26, .74], .32, .107, forward);
  m.disc(milk, [0, 1.26, .81], .263, .075, forward);
  for (const s of [-1, 1]) {
    const x = .446 * s;
    m.disc(ink, [x, 1.947, 0], .433, .295, forward);
    m.disc(cherry, [x, 1.947, .16], .37, .054, forward);
    for (let j = 0; j < 5; j++) {
      const a = j * 2 * Math.PI / 5;
      m.disc(ink, [x + .208 * Math.sin(a), 1.947 + .208 * Math.cos(a), .195], .081, .024, forward);
    }
  }
  return m.merge();
}

function bezel() {
  const m = new Parts();
  m.box(ink, [0, 0, -.09], [8.78, 5.1, .132], .06);
  for (const s of [-1, 1]) {
    m.box(cherry, [s * 4.52, 0, 0], [.45, 5.088, .27], .13);
    for (let i = -10; i <= 10; i++) m.oval(gold, [i * .403, s * 2.44, .015], [.067, .067, .056], 7);
    for (let i = -5; i <= 5; i++) m.oval(milk, [s * 4.53, i * .435, .138], [.081, .081, .076], 7);
  }
  return m.merge();
}

function Screening() {
  const current = useCinema(s => s.current);
  const surround = useMemo(bezel, []);
  const board = useRef<T.Group>(null), age = useRef(0);
  useLayoutEffect(() => {
    premiere();
    return () => project([]);
  }, []);
  useEffect(() => () => surround.dispose(), [surround]);
  useGameFrame((_, dt) => {
    if (!dt || !board.current) return;
    age.current += dt;
    board.current.scale.y = T.MathUtils.smoothstep(age.current, 0, 0.47);
    const s = useCinema.getState();
    if (s.paused || s.ended || !s.current || age.current < 0.47) return;
    const prev = playback.time;
    playback.time += dt;
    score(prev, playback.time, s.current.kind);
    if (playback.time >= duration) advanceFilm();
  }, -0.5);
  return <group name="Ons filmdoek" position={[0, 5.11, -3.04]} ref={board} scale-y={0.01}>
    <group position-y={-2.34}>
      <mesh geometry={surround}><meshLambertMaterial vertexColors /></mesh>
      {current && <StageScreen shot={current} />}
    </group>
  </group>;
}

export function CinemaScreen() {
  const watching = useStudio(s => s.watching.length > 0);
  const art = useMemo(machine, []);
  useEffect(() => () => art.dispose(), [art]);
  return <>
    <mesh geometry={art} position={[6.1, 0, -3.3]} castShadow name="Projector">
      <meshLambertMaterial vertexColors />
    </mesh>
    {watching && <Screening />}
  </>;
}
