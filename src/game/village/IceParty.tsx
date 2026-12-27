import { useEffect, useMemo, useRef } from 'react';
import { Group, Object3D, Vector3 } from 'three';
import { assistance } from '../assist';
import { playGiggle, playXylo } from '../audio';
import { gameClock, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { resident } from '../play/gardenArt';
import { useParkEvent } from '../play/ParkEvents';
import { players, type PlayerRuntime } from '../runtime';
import { flavours, type makeSurprises } from './surprises-art';

type Art = ReturnType<typeof makeSurprises>;
export const stops = [
  [-1.82, 10.25],
  [1.44, 8.4],
  [4.5, 10.3]
];
const queue = stops.map(([x]) => new Vector3(x, 1, 14.7));
const stopsPoint = stops.map(([x, z]) => new Vector3(x, 0.12, z));

// Each guest and their matching scoop have the same colour and trail of
// chocolate chips. The original sundae remains available for the penguin.
function Flavour({ art, index }: { art: Art; index: number }) {
  return (
    <group>
      <mesh geometry={art.extras[index]} scale={1.4}>
        <meshLambertMaterial vertexColors />
      </mesh>
      {Array.from({ length: index + 1 }, (_, i) => (
        <mesh key={i} position={[(i - index / 2) * 0.235, 0.05, 0.46]}>
          <sphereGeometry args={[0.085, 8, 6]} />
          <meshBasicMaterial color="#643646" />
        </mesh>
      ))}
    </group>
  );
}

export function useIceParty(art: Art) {
  const event = useParkEvent('ice');
  const root = useRef<Group>(null);
  const guests = useMemo(() => flavours.slice(1).map(resident), []);
  useEffect(() => () => guests.forEach(g => g.dispose()), [guests]);
  const s = useMemo(() => ({
    shake: [0, 0, 0], cheer: [0, 0, 0], near: new WeakMap<PlayerRuntime, number>(),
    avatars: new WeakMap<PlayerRuntime, Object3D>()
  }), []);
  const open = () => event.phase === 'invited' || event.phase === 'active';

  function offer(p: PlayerRuntime, scoops: number) {
    if (!open() || !event.can(p)) return;
    const i = queue.findIndex(q => p.position.distanceTo(q) < 1.48 + 0.43 * assistance(p.slot));
    const last = s.near.get(p);
    s.near.set(p, i);
    if (i < 0 || last === i || (event.step & (1 << i))) return;
    if (!(scoops & (1 << i))) {
      s.shake[i] = gameClock.time + 0.88;
      playGiggle(queue[i], 1.27);
      emit('puff', queue[i], { count: 8, color: flavours[i + 1] });
      ring(stopsPoint[i], { radius: 1.64, duration: 1.45, color: flavours[i + 1] });
      return;
    }
    if (!event.start(p)) return;
    event.step |= 1 << i;
    s.cheer[i] = gameClock.time + 1.48;
    playXylo(5 + i, queue[i]);
    emit('heart', queue[i], { count: 8 });
    if (event.step === 7) {
      burstConfetti(queue[i], 38, 6);
      event.finish();
    }
    return queue[i];
  }

  useGameFrame(({ scene }, dt) => {
    const stage = root.current;
    if (!dt || !stage) return;
    const party = event.phase === 'celebrating';
    const [locals, icons, whiskers] = stage.children;
    whiskers.visible = party;
    stage.visible = open() || party;
    if (!stage.visible) return;
    const t = gameClock.time;
    locals.children.forEach((g, i) => {
      const served = !!(event.step & (1 << i));
      const [guest, request, gift] = g.children;
      const excited = party || s.cheer[i] > t;
      // Step aside so that approaching children can see their own animal.
      let aside = 0;
      for (const p of players.values()) {
        const dz = queue[i].z - p.position.z;
        if (p.bot || p.asleep || Math.abs(queue[i].x - p.position.x) > 0.94 || dz < -0.5 || dz > 4.8) continue;
        aside = 1;
        break;
      }
      g.position.x += (queue[i].x + aside - g.position.x) * (1 - Math.exp(-11 * dt));
      guest.position.y = Math.abs(Math.sin(t * (excited ? 8 : 4) + i)) * (excited ? 0.68 : 0.14);
      guest.rotation.y = Math.sin(t * 3 + i) * 0.23 + (s.shake[i] > t ? Math.sin(t * 25) * 1.3 : 0);
      request.visible = icons.children[i].visible = !served;
      request.position.y = 2.57 + 0.14 * Math.sin(t * 4 + i);
      icons.children[i].position.y = 0.68 + 0.12 * Math.sin(t * 4 + i);
      gift.visible = served;
      gift.position.y = guest.position.y + 0.44;
    });
    if (!party) return;
    // Follow the animated muzzle through turns and jumps, including when
    // the village is viewed from a different world-map origin.
    whiskers.updateWorldMatrix(true, false);
    for (const moustache of whiskers.children) moustache.visible = false;
    for (const p of players.values()) {
      if (p.bot || p.asleep || Math.hypot(p.position.x - 1, p.position.z - 12) > 11) continue;
      const avatar = s.avatars.get(p) ?? scene.getObjectByName('avatar-' + p.slot);
      if (!avatar) continue;
      s.avatars.set(p, avatar);
      const head = avatar.getObjectByName('portrait');
      if (!head) continue;
      const moustache = whiskers.children[p.slot];
      head.updateWorldMatrix(true, false);
      moustache.visible = true;
      moustache.matrix.copy(whiskers.matrixWorld).invert().multiply(head.matrixWorld);
      moustache.matrixWorldNeedsUpdate = true;
    }
  });

  const view = (
    <group ref={root} visible={false} name="IJsfestijn">
      <group>
        {guests.map((geo, i) => (
          <group key={i} position={[queue[i].x, 0, queue[i].z]}>
            <mesh geometry={geo} castShadow>
              <meshLambertMaterial vertexColors />
            </mesh>
            <group scale={0.88} rotation-x={-0.47}>
              <mesh position-z={-0.28} scale={[0.78, 0.78, 0.18]}>
                <sphereGeometry args={[1, 16, 10]} />
                <meshBasicMaterial color="#354568" />
              </mesh>
              <mesh position-z={-0.18} scale={[0.71, 0.71, 0.22]}>
                <sphereGeometry args={[1, 16, 10]} />
                <meshBasicMaterial color="#fffced" />
              </mesh>
              <Flavour art={art} index={i} />
            </group>
            <group position={[0.48, 0.44, 0.55]} scale={0.76}>
              <mesh geometry={art.sundae}>
                <meshLambertMaterial vertexColors />
              </mesh>
              <mesh geometry={art.extras[i]} position-y={1.3}>
                <meshLambertMaterial vertexColors />
              </mesh>
            </group>
          </group>
        ))}
      </group>
      <group>
        {stops.map(([x, z], i) => (
          <group key={i} position={[x, 0.68, z]}>
            <Flavour art={art} index={i} />
          </group>
        ))}
      </group>
      <group visible={false} name="IJssnorren">
        {[0, 1, 2, 3].map(slot => (
          <group key={slot} matrixAutoUpdate={false}>
            {[-1, 1].map(side => (
              <mesh key={side} position={[0.122 * side, -0.116, 0.458]} rotation-z={-0.22 * side} scale={[0.173, 0.087, 0.107]}>
                <sphereGeometry args={[1, 10, 7]} />
                <meshLambertMaterial color={flavours[slot]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
  return { view, offer, event };
}
