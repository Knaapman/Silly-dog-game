import { LabelSprite } from '../nameplates';
import { finishClassic, onQuest } from '../campaign/state';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { gameClock, useGameFrame } from '../clock';
import { players, canBoard } from '../runtime';
import { racing } from '../play/busy';
import { playXylo, playCheer, playCheep } from '../audio';
import { burstConfetti, ring } from '../fx';
import { callKey, jumpKey } from '../noiseCue';
import { hintLayer } from '../views';
import { getInput, type SourceId } from '../input';
import { useGame } from '../store';
import { chick } from '../lands/farm-art';
import { makeCompass } from '../lands/park-guide';
import { zone } from '../worldspace';
import { beaconActive, useBeacon } from './BeaconProgress';
import { advanceChick, reached, trail, useChick } from './ChickProgress';
export { useChick, chickHints, startChick, resetChick, pauseChick } from './ChickProgress';

const gold = '#ffc12e',
  red = '#ef3450';
function spot(stage: number, anchor: number) {
  const [id, x, y, z] = trail[stage];
  return new T.Vector3(zone(id).x + x - zone(anchor).x, y, zone(id).z + z - zone(anchor).z);
}
export function ChickQuest({ anchor }: { anchor: number }) {
  const stage = useChick((s) => s.stage),
    done = useChick((s) => s.done),
    suspended = useChick((s) => s.paused),
    lighting = useBeacon(beaconActive),
    paused = suspended || lighting;
  const path = useRef<T.Group>(null!),
    baby = useRef<T.Group>(null!),
    hen = useRef<T.Group>(null!),
    marker = useRef<T.Group>(null!),
    arrows = useRef<T.Group>(null!);
  const bird = useMemo(chick, []);
  useEffect(() => () => bird.dispose(), [bird]);
  const stops = useMemo(() => trail.map((_, i) => spot(i, anchor)), [anchor]);
  const home = stops[0],
    summit = stops[4],
    goal = stops[stage];
  const heading = useMemo(() => makeCompass(zone(anchor), goal), [anchor, goal]);
  const roster = useGame((s) => s.players);
  const carrier = useRef(-1);
  const following = stage >= 5,
    jumping = [2, 3, 5].includes(stage);
  useGameFrame((_, dt) => {
    if (!dt || paused || beaconActive(useBeacon.getState()) || useChick.getState().paused || stage !== useChick.getState().stage) return;
    const t = gameClock.time;
    path.current.userData.stage = stage;
    path.current.userData.done = done;
    hen.current.rotation.y = 0.4 + 0.32 * Math.sin(2 * t);
    marker.current.position.y = goal.y + 0.1 * Math.sin(3 * t);
    marker.current.rotation.y = t * 1.7;

    const active = (slot: number) => {
      const p = players.get(slot);
      return p && onQuest(slot,'chick') && !p.bot && !p.asleep && !roster.some((child) => child.slot === slot && child.picking);
    };
    if (!active(carrier.current)) carrier.current = roster.find((child) => active(child.slot))?.slot ?? -1;
    const child = players.get(carrier.current);
    const pup = baby.current;
    if (following && child) {
      const pos = child.position;
      const dx = pos.x - pup.position.x,
        dz = pos.z - pup.position.z,
        d = Math.hypot(dx, dz);
      if (d > 12) pup.position.set(pos.x + 1.15, pos.y, pos.z);
      else if (d > 1.2) {
        const k = ((1 - Math.exp(-dt * 8)) * (d - 1.2)) / d;
        pup.position.x += dx * k;
        pup.position.z += dz * k;
        pup.rotation.y = Math.atan2(dx, dz);
      }
      pup.position.y = Math.max(0.08, pos.y - 0.44) + 0.26 * Math.abs(Math.sin(t * 8));
    } else {
      if (done && !stage) pup.position.set(home.x + 1.65, home.y, home.z + 0.6);
      else pup.position.copy(summit);
      pup.position.y += 0.21 * Math.abs(Math.sin(t * 4));
      pup.rotation.y = 0.52 * Math.sin(2 * t);
    }
    for (const a of arrows.current.children) a.visible = false;
    if (done && !stage) return;
    for (const p of players.values()) {
      if (!active(p.slot) || racing.has(p) || useGame.getState().mapSlot===p.slot) continue;
      const pos = p.position;
      const dx = goal.x - pos.x,
        dz = goal.z - pos.z,
        d = Math.hypot(dx, dz);
      const arrow = arrows.current.children[p.slot];
      if (arrow && stage && d > 2.6) {
        arrow.visible = true;
        const yaw = heading(pos);
        arrow.position.set(pos.x + Math.sin(yaw) * 1.65, pos.y + 0.61 + 0.12 * Math.sin(5 * t), pos.z + Math.cos(yaw) * 1.65);
        arrow.rotation.y = yaw;
      }
      if (!canBoard(p)) continue;
      const called = getInput(p.source as SourceId).pressed.noise;
      if (following && carrier.current !== p.slot) {
        if (!called || pup.position.distanceTo(pos) > 3.5) continue;
        carrier.current = p.slot;
        playCheep(pos);
      }
      if (!reached(stage, d, pos.y, called)) continue;
      if (stage === 4) carrier.current = p.slot;
      ring(pos, { radius: 2.5, color: gold, duration: 1 });
      burstConfetti(pos, stage === 6 ? 64 : 15, 5);
      if (stage === 6) playCheer();
      else if (jumping) playXylo(stage, pos);
      else playCheep(pos);
      advanceChick();
      if(stage===6) finishClassic('chick');
      const next = useChick.getState();
      path.current.userData.stage = next.stage;
      path.current.userData.done = next.done;
      break;
    }
  });
  return (
    <group name="Kuikenpad" ref={path} visible={!paused}>
      <group position={home} ref={hen} scale={1.85}>
        <mesh geometry={bird} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        {[-1, 0, 1].map((i) => (
          <mesh key={i} position={[0, 1.26 - 0.03 * i * i, 0.09 + i * 0.18]} scale={[0.116, 0.2, 0.13]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshLambertMaterial color={red} />
          </mesh>
        ))}
        <mesh position={[0, 0.52, 0.444]} scale={[0.09, 0.16, 0.085]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshLambertMaterial color={red} />
        </mesh>
      </group>
      <group ref={baby} name="Bergkuiken" visible={stage >= 4 || (!stage && done)}>
        <mesh geometry={bird} castShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
        <mesh position={[0, 0.45, 0.04]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.375, 0.075, 8, 18]} />
          <meshLambertMaterial color={red} />
        </mesh>
      </group>
      <group position={goal} ref={marker} visible={!!stage || !done}>
        {jumping ? (
          <group rotation-z={-0.48}>
            <mesh scale={[0.31, 0.78, 0.12]}>
              <sphereGeometry args={[1, 14, 10]} />
              <meshLambertMaterial color={gold} />
            </mesh>
            <mesh position={[0, -0.34, 0]}>
              <cylinderGeometry args={[0.03, 0.055, 1.3, 8]} />
              <meshBasicMaterial color="#fff4dd" />
            </mesh>
            {[-1, 1].map((d) => (
              <mesh key={d} position={[0, -0.14, d * 0.115]} rotation-z={-0.42}>
                <boxGeometry args={[0.04, 1, 0.04]} />
                <meshBasicMaterial color="white" />
              </mesh>
            ))}
          </group>
        ) : (
          <group position-y={stage === 4 ? 2 : 3.3}>
            <mesh>
              <cylinderGeometry args={[0.154, 0.09, 0.63, 10]} />
              <meshBasicMaterial color={red} />
            </mesh>
            <mesh position-y={-0.56}>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshBasicMaterial color={red} />
            </mesh>
          </group>
        )}
        <mesh rotation-x={Math.PI / 2} position-y={jumping ? 0 : 0.14}>
          <torusGeometry args={[jumping ? 1.12 : 1.55, 0.071, 7, 48]} />
          <meshBasicMaterial color={gold} />
        </mesh>
      </group>
      {!paused &&
        (jumping || stage === 4) &&
        roster.filter((c) => !c.bot && !c.picking).map((c) => <Button key={c.slot} slot={c.slot} goal={goal} stage={stage} />)}
      <group ref={arrows}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} visible={false}>
            <mesh rotation-x={Math.PI / 2} renderOrder={22} layers-mask={1 << hintLayer(i)}>
              <coneGeometry args={[0.37, 0.84, 5]} />
              <meshBasicMaterial transparent depthTest={false} depthWrite={false} color={gold} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} renderOrder={21} layers-mask={1 << hintLayer(i)}>
              <coneGeometry args={[0.45, 1.03, 5]} />
              <meshBasicMaterial transparent depthTest={false} depthWrite={false} color="#7f3925" />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Button({ slot, goal, stage }: { slot: number; goal: T.Vector3; stage: number }) {
  const ref = useRef<T.Sprite>(null!);
  const texture = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 100;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }, []);
  const last = useRef('');
  useEffect(() => () => texture.dispose(), [texture]);
  useGameFrame(() => {
    const p = players.get(slot);
    const icon = ref.current;
    const distance = p ? Math.hypot(p.position.x - goal.x, p.position.z - goal.z) : Infinity;
    icon.visible =
      !!p &&
      onQuest(slot,'chick') &&
      useGame.getState().mapSlot!==slot &&
      !p.asleep &&
      !racing.has(p) &&
      canBoard(p) &&
      (stage===4 ? reached(stage,distance,p.position.y,true) : distance<=1.7 && Math.abs(p.position.y-goal.y)<4);
    if (!icon.visible || !p) return;
    icon.position.copy(p.position);
    icon.position.y += 1.95;
    const source = p.source as SourceId;
    const key = stage === 4 ? callKey(source) : jumpKey(source);
    const text = stage === 3 ? key + ' ×2' : key;
    if (last.current === text) return;
    last.current = text;
    const ctx = texture.image.getContext('2d')!;
    ctx.clearRect(0, 0, 192, 100);
    ctx.beginPath();
    ctx.roundRect(text.length === 1 ? 52 : 4, 6, text.length === 1 ? 88 : 184, 88, 44);
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + (text.length === 1 ? 62 : 46) + 'px sans-serif';
    ctx.fillStyle = '#372553';
    ctx.fillText(text, 96, 53, 152);
    texture.needsUpdate = true;
  });
  return (
    <LabelSprite ref={ref} visible={false} scale={[2.26, 1.18, 1]} renderOrder={24} layers-mask={1 << hintLayer(slot)}>
      <spriteMaterial map={texture} depthTest={false} depthWrite={false} />
    </LabelSprite>
  );
}
