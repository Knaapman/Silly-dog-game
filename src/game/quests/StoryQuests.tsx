import { LabelSprite } from '../nameplates';
import { finishClassic, onQuest } from '../campaign/state';
import { useEffect, useMemo, useRef } from 'react';
import * as T from 'three';
import { simpleControls } from '../assist';
import { playCheer, playTwinkle, playWhoosh, playXylo } from '../audio';
import { gameClock, gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import type { SourceId } from '../input';
import { arrow } from '../lands/farm-country';
import { makeCompass } from '../lands/park-guide';
import { makeCue, makeJumpCue } from '../noiseCue';
import { grab, playing, take } from '../play/Interactions';
import { inPlaySession, racing } from '../play/busy';
import { earnTrophy } from '../play/club-rewards';
import { markMoment } from '../play/moments';
import { canBoard, players } from '../runtime';
import { useSky } from '../sky/state';
import { hintLayer } from '../views';
import { zone } from '../worldspace';
import { collectStorySpot, finishedStory, pauseStories, stories, useStories, type Story } from './StoryProgress';
import * as art from './story-art';

export function StoryQuests({ anchor }: { anchor: number }) {
  const active = useStories(s => s.active);
  return active ? <Adventure key={active} anchor={anchor} id={active} /> : null;
}

function Adventure({ anchor, id }: { anchor: number; id: Story }) {
  const progress = useStories(s => s[id]);
  const step = stories[id][Math.min(progress.stage, stories[id].length - 1)];
  const { action, object } = step;
  const done = finishedStory(id, progress);
  const targets = useMemo(() => step.spots.map(([x, z]) => {
    const origin = zone(anchor);
    const area = zone(step.area);
    const spot = new T.Vector3(x + area.x - origin.x, 0, z + area.z - origin.z);
    return { spot, heading: makeCompass(origin, spot) };
  }), [step, anchor]);
  const models = useMemo(() => {
    const props = step.spots.map((_, i) => object === 'bow' || object === 'gate' ? art[object](art.ribbons[i]) : art[object]());
    const teddy = object === 'letter' || object === 'cake' ? art.bear() : null;
    const picnic = object === 'cake' ? art.picnic() : null;
    const marker = object === 'gate' ? art.kite() : null;
    return { props, teddy, picnic, marker };
  }, [object, step]);
  const hints = useMemo(() => ({
    arrow: arrow(),
    buttons: [0, 1, 2, 3].map(() => action === 'jump' ? makeJumpCue() : makeCue())
  }), [action]);
  useEffect(() => () => {
    models.props.forEach(m => m.dispose());
    models.teddy?.dispose();
    models.picnic?.dispose();
    models.marker?.dispose();
  }, [models]);
  useEffect(() => () => {
    hints.arrow.dispose();
    hints.buttons.forEach(c => c.map.dispose());
  }, [hints]);

  const group = useRef<T.Group>(null!);
  const guides = useRef<T.Group>(null!);
  const teddy = useRef<T.Mesh>(null!);
  const string = useRef<T.Mesh>(null!);
  const finale = useRef({ time: 0, slot: -1 });
  useGameFrame((_, dt) => {
    const state = useStories.getState();
    if (!dt || !group.current || !guides.current || state.active !== id || progress.stage !== state[id].stage) return;
    const t = gameClock.time;
    const finish = finale.current;
    if (done) {
      finish.time += dt;
      if (finish.time > 7) return pauseStories();
    }
    if (teddy.current) {
      teddy.current.position.y = done ? .15 + .72 * Math.abs(Math.sin(t * 5)) : .06;
      teddy.current.rotation.z = (done ? .29 : .06) * Math.sin(t * 5);
    }
    for (const g of guides.current.children) g.visible = false;
    let mask = state[id].mask;
    const available = (i: number) => !(mask & (1 << i)) && (object !== 'gate' || mask === (1 << i) - 1);
    for (const [i, g] of group.current.children.entries()) {
      g.visible = !(mask & (1 << i));
      const [prop, halo] = g.children;
      const bob = .15 * Math.sin(t * 3 + i);
      halo.visible = !done && available(i);
      halo.scale.setScalar(1 + .08 * Math.sin(t * 4));
      if (object === 'gate' || object === 'cake') continue;
      prop.rotation.z = bob;
      prop.rotation.y = Math.sin(t * 2 + i) * .35;
      prop.position.y = (object === 'berry' ? 2 : 1.4) + bob;
      if (object === 'kite') {
        const handle = string.current;
        const child = players.get(finish.slot);
        const end = child ? child.position.clone().sub(g.position) : new T.Vector3();
        end.y += .65;
        const rise = done ? Math.min(1, finish.time / 1.15) : 0;
        prop.position.set(1 + 1.7 * rise * Math.sin(2 * t), 2.2 + 2.5 * rise + bob, -1.5 - 2 * rise).add(end);
        handle.position.lerpVectors(end, prop.position, .5);
        handle.scale.y = prop.position.distanceTo(end);
        handle.quaternion.setFromUnitVectors(T.Object3D.DEFAULT_UP, prop.position.clone().sub(end).normalize());
      }
    }
    if (done) return;
    for (const p of players.values()) {
      const { slot, position } = p;
      if (!onQuest(slot,id==='story1'?'bear':'kite')) continue;
      if (!playing(p) || p.isLaunched() || useSky.getState().slots[slot] || inPlaySession.has(p)) continue;
      let nearest = -1, distance = Infinity;
      for (let i = 0; i < targets.length; i++) {
        if (!available(i)) continue;
        const point = targets[i].spot;
        const d = Math.hypot(position.x - point.x, position.z - point.z);
        if (d < distance) {
          nearest = i;
          distance = d;
        }
      }
      if (nearest < 0) continue;
      const { spot, heading } = targets[nearest];
      const guide = guides.current.children[slot];
      const [pointer, button] = guide.children;
      const near = distance < (action === 'run' ? 1.75 : 2.45) && position.y < 1.75 && canBoard(p);
      // Only show one route. If a child goes back to the selected story
      // and does its action, that action still counts and ends their run.
      if (racing.has(p) && !near) continue;
      guide.visible = true;
      guide.position.copy(position);
      button.visible = near && action !== 'run';
      pointer.visible = !near;
      if (!near) {
        const angle = heading(position);
        pointer.rotation.y = angle;
        pointer.position.set(1.63 * Math.sin(angle), .38 + .09 * Math.sin(4 * t), 1.63 * Math.cos(angle));
        continue;
      }
      if (action !== 'run') {
        // Keep the hint beside the child when the item floats overhead.
        // In particular, the wide space-bar cue must not cover the berry.
        const dx = spot.x - position.x;
        const offset = action === 'jump' ? 1.88 : 1.4;
        button.position.x = Math.abs(dx) > offset - .15 ? 0 : dx > .2 ? -offset : offset;
        hints.buttons[slot].paint(p.source as SourceId, slot, action === 'grab' && !simpleControls(slot));
        if (action === 'call' && !take(p, 'noise')) continue;
        if (action === 'grab' && !grab(p)) continue;
        if (action === 'jump' && (!p.jumpedAt || gameNow() - p.jumpedAt > 70)) continue;
      }
      guide.visible = false;
      racing.delete(p);
      collectStorySpot(id, nearest);
      const next = useStories.getState()[id];
      mask = next.mask;
      ring(spot, { color: art.ribbons[nearest], radius: 2.8 });
      emit('star', position, { color: art.ribbons, count: 15, up: 4 });
      playXylo(2 + nearest * 2, position);
      if (next.stage === progress.stage) continue;
      if (finishedStory(id, next)) {
        finishClassic(id==='story1'?'bear':'kite');
        finish.time = 0;
        finish.slot = slot;
        earnTrophy(id);
        markMoment(id, p);
        burstConfetti([spot.x, 2.4, spot.z], 65, 5);
        playCheer();
        if (object === 'kite') playWhoosh(position);
        else emit('heart', [spot.x, 1.8, spot.z], { count: 18, up: 4, color: '#ff5871' });
      } else playTwinkle(position);
      // The next stop may be in a different district. Let React install its
      // models and compass before looking for another player's contribution.
      break;
    }
  }, -1);

  return (
    <group name="Samen op avontuur" userData={{ id, ...progress, done }}>
      <group ref={group} key={object}>
        {targets.map(({ spot }, i) => (
          <group key={i} position={spot}>
            <mesh geometry={models.props[i]} position-z={models.teddy ? -.68 : 0} rotation-y={object === 'gate' ? .52 : 0} castShadow>
              <meshLambertMaterial vertexColors />
              {object === 'cake' && !done && art.ribbons.map((color, j) => (
                <mesh key={color} position={[(j - 1) * .52, 1.95, -.18]} scale={[.09, .18, .09]}>
                  <sphereGeometry args={[1, 8, 6]} />
                  <meshBasicMaterial color="#ffba21" />
                </mesh>
              ))}
            </mesh>
            <mesh rotation-x={-Math.PI / 2} position-y={.07}>
              <ringGeometry args={[1.32, 1.57, 48]} />
              <meshBasicMaterial color="#fff4a8" />
            </mesh>
            {models.teddy && (
              <mesh ref={teddy} geometry={models.teddy} position={[-1.85, 0, -1.28]} rotation-y={.42} castShadow>
                <meshLambertMaterial vertexColors />
              </mesh>
            )}
            {models.picnic && (
              <mesh geometry={models.picnic} receiveShadow>
                <meshLambertMaterial vertexColors />
              </mesh>
            )}
            {object === 'kite' && (
              <mesh ref={string}>
                <cylinderGeometry args={[.023, .023, 1, 6]} />
                <meshBasicMaterial color="#45324c" />
              </mesh>
            )}
          </group>
        ))}
      </group>
      <group ref={guides}>
        {hints.buttons.map(({ map }, slot) => (
          <group key={slot} visible={false}>
            <group>
              <mesh geometry={hints.arrow} layers-mask={1 << hintLayer(slot)} renderOrder={16}>
                <meshBasicMaterial vertexColors depthTest={false} depthWrite={false} />
              </mesh>
              <mesh geometry={models.marker ?? models.props[0]} scale={object === 'cake' ? .26 : .34}
                position-y={object === 'kite' || object === 'gate' ? 1.15 : .65} layers-mask={1 << hintLayer(slot)}>
                <meshLambertMaterial vertexColors />
              </mesh>
            </group>
            <LabelSprite position-y={1.91} scale={action === 'jump' ? [2.4, 1.2, 1] : [1.32, 1.32, 1]}
              renderOrder={22} layers-mask={1 << hintLayer(slot)}>
              <spriteMaterial map={map} depthTest={false} depthWrite={false} />
            </LabelSprite>
          </group>
        ))}
      </group>
    </group>
  );
}
