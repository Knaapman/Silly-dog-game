import { useEffect, useMemo, useRef, useState } from 'react';
import type { Group, Mesh, Sprite } from 'three';
import { gameClock, useGameFrame, useSafeFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import type { SourceId } from '../input';
import { makeJumpCue } from '../noiseCue';
import { players, type PlayerRuntime } from '../runtime';
import { hintLayer, viewFor } from '../views';
import { useSeeThrough } from '../world/seeThrough';
import { useWorldOffset } from '../worldspace';
import { canUseGate } from './CompanionActions';
import { petMode } from './companion-state';
import { chevron, gatePicture, kennel, playYard } from './daycare-art';
import { gate, yard } from './daycare-layout';

export function Daycare() {
  const [near, setNear] = useState(false);
  const visible = useRef(false);
  const offset = useWorldOffset();
  // The garden is visible from across the border with Dinovallei.
  useSafeFrame(() => {
    const range = visible.current ? 48 : 40;
    let show = false;
    for (const p of players.values()) {
      if (Math.hypot(p.position.x - offset.x - yard.x, p.position.z - offset.z - yard.z) < range) {
        show = true;
        break;
      }
    }
    if (show !== visible.current) {
      visible.current = show;
      setNear(show);
    }
  });
  return near ? <Yard /> : null;
}

function Yard() {
  const art = useMemo(() => ({
    lawn: playYard(), house: kennel(), arrow: chevron(),
    drop: gatePicture(false), collect: gatePicture(true),
    buttons: PLAYER_COLORS.map(() => makeJumpCue())
  }), []);
  const house = useRef<Mesh>(null), hints = useRef<Group>(null);
  const visitors = useMemo<PlayerRuntime[]>(() => [], []);
  useSeeThrough(house, yard.x, yard.z - 2.19, 1.77, .16);
  useEffect(() => () => {
    art.lawn.dispose();
    art.house.dispose();
    art.arrow.dispose();
    art.drop.dispose();
    art.collect.dispose();
    for (const cue of art.buttons) cue.map.dispose();
  }, [art]);
  useGameFrame(() => {
    if (!hints.current) return;
    const t = gameClock.time;
    for (const hint of hints.current.children) hint.visible = false;
    visitors.length = 0;
    for (const p of players.values()) if (canUseGate(p)) visitors.push(p);
    // Keep the signs below their owners, left to right on each screen.
    visitors.sort((a, b) => a.position.x - b.position.x);
    for (const p of visitors) {
      const view = viewFor(p.slot);
      let front = -Infinity, i = 0, count = 0;
      for (const other of visitors) {
        if (view && !view.members.includes(other.slot)) continue;
        if (p === other) i = count;
        count++;
        front = Math.max(front, other.position.z - gate.z);
      }
      const pickup = petMode(p.slot) === 'daycare';
      const hint = hints.current.children[p.slot];
      const [button, picture, arrow] = hint.children as [Sprite, Sprite, Mesh];
      hint.visible = true;
      for (const o of hint.children) o.layers.set(hintLayer(p.slot));
      art.buttons[p.slot].paint(p.source as SourceId, p.slot);
      picture.material.map = pickup ? art.collect : art.drop;
      const x = count === 1 || count === 3 && i === 2 ? 0 : (i % 2 ? 2.1 : -2.1);
      const z = front + 1.94 + Math.floor(i / 2) * 1.42;
      button.position.set(x - 1.21, .46, z);
      picture.position.set(x + .74, .46, z);
      const pulse = .5 + .5 * Math.sin(t * 4);
      const post = count <= 2 ? (i ? 1.36 : -1.36) : [-2.79, -1.36, 1.36, 2.79][i];
      arrow.rotation.y = pickup ? Math.PI : 0;
      arrow.position.set(post, 1.42 + pulse * .13, -.23 + (pickup ? 1 : -1) * pulse * .49);
    }
  });
  return <group name="Dierenopvang" position={[yard.x, 0, yard.z]}>
    <mesh geometry={art.lawn} receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
    <mesh ref={house} geometry={art.house} position-z={-3.57} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
    <group ref={hints} position-z={gate.z - yard.z}>
      {art.buttons.map((cue, i) => (
        <group key={i} visible={false}>
          <sprite scale={[1.73, .865, 1]}>
            <spriteMaterial map={cue.map} depthTest={false} depthWrite={false} toneMapped={false} />
          </sprite>
          <sprite scale={[2.22, .865, 1]}>
            <spriteMaterial map={art.drop} depthTest={false} depthWrite={false} toneMapped={false} />
          </sprite>
          <mesh geometry={art.arrow}>
            <meshBasicMaterial vertexColors />
          </mesh>
        </group>
      ))}
    </group>
  </group>;
}
