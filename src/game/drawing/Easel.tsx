import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { Parts, cherry, gold, ink, milk, sea, shades } from '../yard/toys';

function easel() {
  const m = new Parts();
  const wood = '#975035', maple = '#ffbf78';
  for (const d of [-1, 1]) {
    m.rod(wood, [.64 * d, .045, .28], [.25 * d, 2.49, -.21], .095);
    m.rod(wood, [.58 * d, .045, -.53], [.38 * d, 1.78, -.13], .078);
  }
  m.box(wood, [0, 1.52, -.11], [1.84, 1.87, .21], .1);
  m.box(maple, [0, 1.54, 0], [1.75, 1.79, .13], .08);
  m.box(milk, [0, 1.53, .07], [1.6, 1.62, .08], .05);
  m.box(gold, [0, 2.31, .12], [.52, .22, .09], .04);
  m.box(wood, [0, .66, .16], [1.94, .19, .64], .06);
  shades.forEach((c, i) => m.disc(c, [-.73 + i * .291, .79, .31], .117, .12));
  // A creature partly painted in, with its brush still touching its ear.
  m.oval(sea, [-.12, 1.55, .1], [.54, .49, .07], 18);
  for (const d of [-1, 1]) {
    m.oval(sea, [d * .36 - .12, 1.92, .1], [.18, .19, .06]);
    m.oval('#ff8c8d', [d * .36 - .12, 1.94, .15], [.085, .093, .032]);
    const x = d * .2 - .12;
    m.oval(ink, [x, 1.58, .166], [.06, .082, .026]);
    m.oval('#fff', [x - .02, 1.616, .19], [.022, .024, .012]);
    m.rod(ink, [-.12, 1.39, .17], [d * .084 - .12, 1.44, .17], .023);
  }
  m.rod(ink, [.86, .73, .39], [.51, 1.57, .22], .075);
  m.rod(gold, [.59, 1.4, .26], [.46, 1.7, .206], .093);
  m.oval(cherry, [.42, 1.79, .202], [.107, .176, .081]);
  return m.merge();
}

export function Easel() {
  const model = useMemo(easel, []);
  const star = useRef<T.Group>(null!);
  useEffect(() => () => model.dispose(), [model]);
  useGameFrame(() => {
    star.current.rotation.y = gameClock.time * 2;
    star.current.position.y = 2.82 + .11 * Math.sin(gameClock.time * 3);
  });
  return (
    <group name="Toverezel">
      <mesh geometry={model} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={star} position={[0, 2.85, .08]}>
        <mesh scale={[.17, .35, .17]}>
          <octahedronGeometry />
          <meshBasicMaterial color="#ffca22" />
        </mesh>
        <mesh scale={[.31, .13, .13]}>
          <octahedronGeometry />
          <meshBasicMaterial color="#fff4b1" />
        </mesh>
      </group>
    </group>
  );
}
