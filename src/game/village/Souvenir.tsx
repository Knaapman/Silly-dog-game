import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { playCrack, playCheep } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { emit } from '../fx';
import { players, spawners } from '../runtime';
import { useGame } from '../store';
import { BabyDinos } from '../world/Critters';
import { Sculpt } from '../player/sculpt';
import { useBook } from './book';

const nest = new T.Vector3(-12.9, 0.45, -8.7);

// The dinosaur egg really comes home after the first visit to the nest in the park.
// A fresh visit gives a different child the chance to have the hatchling follow them.
function Egg() {
  const shell = useRef<T.Mesh>(null);
  const due = useRef(0);
  const owner = useRef<number | null>(null);
  const art = useMemo(() => {
    const s = new Sculpt();
    s.oval('#b4f7d1', [0, 0.36, 0], [0.57, 0.745, 0.57]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 4) * Math.PI;
      const h = i % 2 ? 0.36 : 0.75;
      const r = i % 2 ? 0.52 : 0.435;
      s.oval('#17aa95', [r * Math.cos(a), h, r * Math.sin(a)], [0.14, 0.135, 0.14]);
    }
    s.oval('#fffbd1', [-0.27, 0.68, 0.394], [0.106, 0.151, 0.078]);
    return s.finish();
  }, []);
  useEffect(() => () => art.dispose(), [art]);
  useGameFrame((_, dt) => {
    const egg = shell.current;
    if (!dt || !egg?.visible) return;
    const now = gameNow();
    if (owner.current !== null && !players.has(owner.current)) owner.current = null;
    if (owner.current === null) {
      egg.rotation.z = 0.065 * Math.sin(now * 0.004);
      for (const kid of useGame.getState().players) {
        const p = players.get(kid.slot);
        if (!p || kid.bot || kid.picking || kid.asleep || p.position.distanceTo(nest) > 3.6) continue;
        due.current = now + 940;
        owner.current = kid.slot;
        playCheep(nest);
        break;
      }
    } else if (now < due.current) {
      egg.rotation.z = 0.35 * Math.sin(now * 0.035);
      egg.position.y = nest.y + 0.165 * Math.abs(Math.sin(now * 0.018));
    } else {
      egg.visible = false;
      emit('chunk', nest, { count: 28, speed: 3.3, up: 6, color: ['#b4f7d1', '#fff', '#17aa95'] });
      emit('heart', nest, { count: 7, gravity: 0, speed: 1, up: 2.5, color: ['#ff426d', '#ffbddc'] });
      playCrack(nest);
      spawners.babyDino(owner.current, nest);
    }
  });
  return (
    <mesh ref={shell} position={nest} geometry={art} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

export function Souvenir() {
  const egg = useBook((s) => s.found.includes('dino'));
  return egg ? (
    <>
      <BabyDinos />
      <Egg />
    </>
  ) : null;
}
