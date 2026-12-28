import {recordPlay} from '../playStats';
import { advance, useCampaign } from '../campaign/state';
import { byId } from '../campaign/catalog';
import { FairArcade } from './FairArcade';
import { FairRides } from './FairRides';
import { FairWalk } from './FairWalk';
import { BalloonParty } from './BalloonParty';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { useMemo, useRef } from 'react';
import * as T from 'three';
import { assistance, simpleControls } from '../assist';
import { playSquawk, playBoing, playCheer, playChomp, playPop, playSpin, playSplash, playWhoosh, playXylo } from '../audio';
import { gameNow, useGameFrame } from '../clock';
import { burstConfetti, emit, ring } from '../fx';
import { getInput, rumble, type SourceId } from '../input';
import { boarded, readyToHopOff, canBoard, players, rider, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { discover, useBook } from '../village/book';
import { picnicCue } from '../village/market-models';
import { mallard } from '../village/playtime-models';
import { useSeeThrough } from '../world/seeThrough';
import { atDuckBooth, melody, newSong, onStar, chime } from './star-shot';
import { booth, starPad, shootingStar, duckRainbow, boothBall, carousel, colours, drum, fairCup, fairground } from './fair-art';

const tau = Math.PI * 2;
const active = (p: PlayerRuntime) => !p.bot && !p.asleep && !useGame.getState().players.find((q) => q.slot === p.slot)?.picking;
const input = (p: PlayerRuntime) => getInput(p.source as SourceId);

type Toss = { by: PlayerRuntime; start: number; from: T.Vector3; landing: T.Vector3; target: number; bonus: boolean; trick: boolean; quest?: {id:string; index:number} };
const dots = [0.2, 0.4, 0.6, 0.8];
function trajectory(out: T.Vector3, from: T.Vector3, to: T.Vector3, t: number) {
  out.copy(from).lerp(to, t);
  out.y += t * (1 - t) * 6.12;
}
const lanes = [0, 1, 2, 3, 4];
const seats = [0, 1, 2, 3];

// Line up with a duck and tap while it's above water. The dotted path
// and the ball use the same trajectory, locked in on the throwing frame.
function DuckPond() {
  const game = useMemo(
    () => ({
      hit: new Set<number>(),
      helped: new Set<PlayerRuntime>(),
      next: new WeakMap<PlayerRuntime, number>(),
      flights: new Map<number, Toss>(),
      tries: new WeakMap<PlayerRuntime, number>(),
      flip: 0,
      from: new T.Vector3(),
      landing: new T.Vector3(),
      cheer: 0
    }),
    []
  );
  const stand = useMemo(booth, []);
  const track = useMemo(newSong, []);
  const prize = useMemo(() => ({ pad: starPad(), spark: shootingStar(), bow: duckRainbow() }), []);
  const disc = useRef<T.Group>(null);
  const rainbow = useRef<T.Group>(null);
  const notes = useRef<T.Group>(null);
  const duck = useMemo(() => mallard(), []);
  const king = useMemo(() => mallard(true), []);
  const toys = useMemo(() => colours.map(boothBall), []);
  const key = useMemo(picnicCue, []);
  const pond = useRef<T.Mesh>(null);
  const row = useRef<T.Group>(null);
  const buttons = useRef<T.Group>(null);
  const balls = useRef<T.Group>(null);
  const crown = useRef<T.Mesh>(null);
  const acrobat = useRef<T.Mesh>(null);
  useSeeThrough(pond, 0, -10.39, 5.5, 0.18);
  useGameFrame((_, dt) => {
    if (!dt || !row.current || !balls.current || !buttons.current || !crown.current) return;
    const now = gameNow(),
      s = game;
    if (s.cheer && now - s.cheer >= 5100) {
      s.hit.clear();
      s.helped.clear();
      s.cheer = 0;
    }
    crown.current.visible = !!s.cheer;
    if (s.cheer) {
      const t = (now - s.cheer) / 1000;
      crown.current.scale.setScalar(Math.max(0.01, Math.min(1, t * 3.25, (5.1 - t) * 2.8)) * 2.43);
      crown.current.position.set(0, 1.58 + 0.47 * Math.abs(Math.sin(t * 5)), -9.76);
      crown.current.rotation.y = 0.56 * Math.sin(t * 4);
    }
    row.current.children.forEach((obj, i) => {
      obj.visible = !s.hit.has(i);
      if (!obj.visible) return;
      // Pause a reserved duck where the player saw it instead of letting
      // the ball appear to hit a different duck half a second later.
      for (const f of s.flights.values()) if (f.target === i) return;
      const wave = now * 0.00232 + i * 0.72;
      const dip = T.MathUtils.smoothstep(Math.sin(now * 0.00196 + i * 2.35), 0.22, 0.84);
      obj.position.set((i - 2) * 1.8 + 0.71 * Math.sin(wave), 1.53 + 0.07 * Math.cos(2 * wave) - 1.62 * dip, -9.88);
      obj.rotation.set(0.34 * dip, 0.29 * Math.cos(wave), 0.08 * Math.sin(2 * wave));
    });
    const linedUp = [...players.values()].filter(
      (p) => active(p) && canBoard(p) && atDuckBooth(p.position.x, p.position.y, p.position.z)
    );
    // After the ordinary prize, throw from three star pads in any
    // number of rounds. Everyone can still throw at the ducks as usual.
    const extra = useBook.getState().found.includes('prize');
    const shownNote = track.note;
    const onStage = extra && shownNote < melody.length && !s.cheer;
    if (disc.current) {
      disc.current.visible = onStage;
      if (onStage) {
        disc.current.position.x = melody[track.note];
        const star = disc.current.children[1];
        star.position.y = 0.49 + 0.093 * Math.sin(now * 0.006);
        star.rotation.z = 0.14 * Math.sin(now * 0.004);
        disc.current.children[2].visible = linedUp.some((p) => onStar(track, p.position.x, p.position.z));
      }
    }
    if (notes.current) {
      notes.current.visible = extra;
      notes.current.children.forEach((star, i) => {
        star.scale.setScalar(i < track.note ? 0.89 : 0.43);
        star.position.y = 5.55 + (i === track.note ? 0.12 * Math.sin(now * 0.007) : 0);
      });
    }
    if (rainbow.current) {
      rainbow.current.visible = track.note === melody.length;
      rainbow.current.children.forEach((m, i) => {
        if (i === 0) return;
        m.visible = track.duet;
        const a = now * 0.002 + i * Math.PI;
        m.position.set(3.82 * Math.cos(a), 4.94 + 0.8 * Math.abs(Math.sin(a * 2)), -8.67);
        m.rotation.y = -0.88 * Math.sin(a);
      });
    }
    if (acrobat.current && s.flip) {
      const t = Math.min(1, (now - s.flip) / 970);
      acrobat.current.visible = t < 1;
      acrobat.current.position.y = 1.6 + 4 * t * (1 - t) * 3.95;
      acrobat.current.rotation.x = -tau * t;
      if (t === 1) s.flip = 0;
    }
    buttons.current.children.forEach((item) => (item.visible = false));
    for (const p of linedUp) {
      if (s.cheer || s.flights.has(p.slot) || now < (s.next.get(p) ?? 0)) continue;
      const tries = s.tries.get(p) ?? 0;
      const cooperative = linedUp.length >= 2;
      const help = simpleControls(p.slot) ? 1 : assistance(p.slot);
      // Help with the last few centimetres only. Even with two players
      // and unlimited retries the next lane stays out of reach from centre.
      const aim = Math.min(0.95, 0.48 + 0.24 * help + 0.09 * tries + (cooperative ? 0.06 : 0));
      let nearest = -1,
        distance = Infinity;
      for (const i of lanes) {
        if (s.hit.has(i) || [...s.flights.values()].some((t) => t.target === i)) continue;
        const duck = row.current.children[i].position;
        if (duck.y < 1.23 - 0.23 * help - 0.045 * tries) continue;
        const d = Math.abs(duck.x - p.position.x);
        if (d < distance) {
          nearest = i;
          distance = d;
        }
      }
      const target = distance <= aim ? nearest : -1;
      const ready = target >= 0;
      const { from, landing } = s;
      from.copy(p.position);
      from.y += 0.89;
      if (ready) {
        landing.copy(row.current.children[target].position);
        landing.y += 0.78;
        landing.z += 0.52;
      } else landing.set(p.position.x, 1.58, -9.45);
      const guide = buttons.current.children[p.slot];
      guide.visible = true;
      const [reticle, horn, line] = guide.children;
      reticle.position.set(landing.x, ready ? landing.y : 2.23, -8.92);
      reticle.children[0].visible = !ready;
      reticle.children[1].visible = ready;
      horn.visible = ready;
      horn.position.set(landing.x, 3.77 + 0.1 * Math.sin(now * 0.009), -8.16);
      line.children.forEach((dot, i) => trajectory(dot.position, from, landing, dots[i]));
      const { pressed } = input(p);
      if (!(pressed.noise || pressed.lick || pressed.bonk)) continue;
      guide.visible = false;
      if (onStage && onStar(track, p.position.x, p.position.z)) {
        const who = useGame.getState().players.find((k) => k.slot === p.slot);
        if (who && chime(track, shownNote, who.species)) {
          playXylo([0, 2, 4, 7][track.note], p.position);
          emit(track.duet ? 'heart' : 'star', p.position, { color: ['#ffce17', '#ff5e8d', '#fff8e4'], count: 12, up: 3.2 });
          if (track.note === melody.length) burstConfetti([0, 5, -8.6], 54, 5);
        }
      }
      recordPlay('Eendjes','attempt');
      const kid = useCampaign.getState().players[p.slot];
      const id = kid?.active;
      const index = id ? kid.progress[id] ?? 0 : 0;
      s.flights.set(p.slot, {
        by: p,
        quest: id && byId.get(id)?.steps[index]?.action === 'toss' ? {id,index} : undefined,
        start: now,
        from: from.clone(),
        landing: landing.clone(),
        target,
        bonus: cooperative,
        trick: !p.grounded && p.position.y > 1.3
      });
      playWhoosh(p.position);
      s.next.set(p, now + 730);
    }
    balls.current.children.forEach((obj, slot) => {
      const f = s.flights.get(slot);
      obj.visible = !!f;
      if (!f) return;
      const t = Math.min(1, (now - f.start) / 515);
      trajectory(obj.position, f.from, f.landing, t);
      obj.rotation.z = t * tau;
      if (t < 1) return;
      s.flights.delete(slot);
      obj.visible = false;
      emit('drop', f.landing, { count: 15, up: 5, speed: 3.64, color: ['#65eaff', '#f0ffff', '#23add3'] });
      if (f.target < 0) {
        playSplash(f.landing, false);
        s.tries.set(f.by, Math.min(4, (s.tries.get(f.by) ?? 0) + 1));
        return;
      }
      s.tries.set(f.by, 0);
      recordPlay('Eendjes','success');
      s.hit.add(f.target);
      if (f.trick && acrobat.current) {
        s.flip = now;
        acrobat.current.position.set(f.landing.x, 1.6, -7.72);
        playSquawk(f.landing);
      }
      playXylo(s.hit.size + 1, f.landing);
      if (players.get(slot) === f.by) {
        if (f.quest) advance(slot, f.quest.id, f.quest.index);
        s.helped.add(f.by);
        discover('carnival', slot);
        rumble(f.by.source as SourceId, 0.35, 0.42, 110);
      }
      emit(f.bonus ? 'heart' : 'star', f.landing, { count: 12, color: f.bonus ? '#ff3d61' : '#ffce17', speed: 2.9, up: 5 });
      if (s.hit.size === 5 && !s.cheer) {
        recordPlay('Eendjes', 'goal');
        s.cheer = now;
        playCheer();
        burstConfetti(f.landing);
        for (const helper of s.helped) if (players.get(helper.slot) === helper) discover('prize', helper.slot);
      }
    });
  });
  return (
    <>
      <group name="Star shot" visible={false} ref={disc} position-z={-5.7}>
        <mesh geometry={prize.pad}>
          <meshBasicMaterial vertexColors />
        </mesh>
        <mesh geometry={prize.spark} rotation-x={-1.05}>
          <meshBasicMaterial vertexColors />
        </mesh>
        <mesh geometry={key} scale={0.65} position={[0, 2.1, 0]} rotation-x={-0.55}>
          <meshBasicMaterial vertexColors />
        </mesh>
      </group>
      <group ref={notes} visible={false}>
        {[-1, 0, 1].map((i) => (
          <mesh key={i} position={[i * 0.85, 5.55, -8.44]} geometry={prize.spark} rotation-x={-0.45}>
            <meshBasicMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group name="Duck rainbow" visible={false} ref={rainbow}>
        <mesh geometry={prize.bow}>
          <meshBasicMaterial vertexColors />
        </mesh>
        {[0, 1].map((i) => (
          <mesh key={i} geometry={duck} scale={0.86}>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <mesh ref={pond} geometry={stand} receiveShadow castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider position={[0, 1.24, -10.34]} args={[5.34, 1.24, 1.56]} />
      </RigidBody>
      <group name="Vijvereendjes" ref={row}>
        {lanes.map((i) => (
          <mesh key={i} geometry={duck} scale={1.13} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group name="Gooiballen" ref={balls}>
        {seats.map((i) => (
          <mesh key={i} geometry={toys[i]} visible={false} castShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
      <group ref={buttons} name="Mikpunten">
        {seats.map((i) => (
          <group key={i} visible={false}>
            <group rotation-x={-0.45}>
              <mesh>
                <torusGeometry args={[0.53, 0.042, 6, 24, Math.PI * 1.6]} />
                <meshBasicMaterial color="#ffffff" />
              </mesh>
              <mesh>
                <torusGeometry args={[0.76, 0.079, 6, 32]} />
                <meshBasicMaterial color="#36ff8e" />
              </mesh>
            </group>
            <mesh geometry={key} scale={0.65} rotation-x={-0.43}>
              <meshBasicMaterial vertexColors />
            </mesh>
            <group>
              {dots.map((f) => (
                <mesh key={f}>
                  <sphereGeometry args={[0.082, 7, 5]} />
                  <meshBasicMaterial color={colours[i]} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
      </group>
      <mesh ref={acrobat} name="Salto-eend" geometry={duck} scale={1.13} visible={false}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <mesh ref={crown} geometry={king} visible={false} castShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
    </>
  );
}

// A teacup carousel. Each new arrival takes a free cup. Honking together
// spins the cups faster for a little while. Jumping puts you back on the path.
function TeaCups() {
  const base = useMemo(carousel, []);
  const cups = useMemo(() => colours.map(fairCup), []);
  const hub = useRef<T.Mesh>(null);
  const tray = useRef<T.Group>(null);
  const state = useMemo(
    () => ({
      aboard: new Map<PlayerRuntime, number>(),
      cool: new WeakMap<PlayerRuntime, number>(),
      angle: 0,
      boost: 0,
      last: 0,
      seat: new T.Vector3()
    }),
    []
  );
  useSeeThrough(hub, 12, 1.3, 4.12, 0.148);
  useGameFrame((_, dt) => {
    if (!dt || !hub.current || !tray.current) return;
    const s = state,
      now = gameNow();
    for (const [p] of s.aboard) {
      const valid = rider(p.slot) === p && active(p) && Math.hypot(p.position.x - 12, p.position.z) < 6;
      if (!valid || (readyToHopOff(p) && input(p).pressed.jump)) {
        p.hold(null);
        s.aboard.delete(p);
        if (valid) p.launchTo(new T.Vector3(7, 0, 2.52), 3.7);
        s.cool.set(p, now + 2000);
      } else if (input(p).pressed.noise) {
        s.boost = now + 2700;
        playSpin(p.position);
        burstConfetti(p.position, 16, 3);
      }
    }
    for (const p of players.values()) {
      const d = Math.hypot(p.position.x - 12, p.position.z);
      if (d > 3.78 || p.position.y > 2.95 || !active(p) || !canBoard(p) || s.aboard.has(p) || (s.cool.get(p) ?? 0) > now) continue;
      let best = Infinity,
        free = -1;
      for (const i of seats) {
        if ([...s.aboard.values()].includes(i)) continue;
        const dist = tray.current.children[i].position.distanceToSquared(p.position);
        if (dist < best) {
          best = dist;
          free = i;
        }
      }
      if (free < 0) continue;
      s.aboard.set(p, free);
      boarded(p);
      playPop(p.position);
      emit('heart', p.position, { count: 6, color: '#ff5e81', speed: 1, up: 3 });
    }
    s.angle += dt * (s.aboard.size ? 0.8 : 0.33) * (now < s.boost ? 1.67 : 1);
    hub.current.rotation.y = s.angle;
    tray.current.children.forEach((cup, i) => {
      const a = s.angle + (i * tau) / 4;
      cup.position.set(12 + Math.sin(a) * 2.24, 0.586 + 0.115 * Math.sin(3 * a), Math.cos(a) * 2.24);
      cup.rotation.y = a + Math.sin(a * 2.35);
    });
    for (const [p, i] of s.aboard) {
      const cup = tray.current.children[i];
      s.seat.copy(cup.position);
      s.seat.y += 0.728 + 0.5 * p.size;
      p.hold(s.seat, false, cup.rotation.y, s);
      if (now > s.last) {
        s.last = now + 440;
        emit('star', p.position, { count: 3, up: 3, gravity: 1.75, life: 0.84, speed: 1, color: colours[i] });
      }
    }
  });
  return (
    <>
      <mesh ref={hub} position-x={12} geometry={base} castShadow receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={tray}>
        {seats.map((i) => (
          <mesh key={i} geometry={cups[i]} castShadow receiveShadow>
            <meshLambertMaterial vertexColors />
          </mesh>
        ))}
      </group>
    </>
  );
}

function BigDrum() {
  const frame = useMemo(drum, []);
  const skin = useRef<T.Mesh>(null);
  const game = useMemo(() => ({ cool: new WeakMap<PlayerRuntime, number>(), last: -3000, note: 0 }), []);
  useGameFrame((_, dt) => {
    if (!dt || !skin.current) return;
    const now = gameNow();
    for (const p of players.values()) {
      if (!active(p) || !canBoard(p) || p.position.y > 1.3 || p.velocity.y > 2 || (game.cool.get(p) ?? 0) > now) continue;
      const r = Math.hypot(p.position.x + 12, p.position.z);
      if (r > 3.18) continue;
      const together = now - game.last < 550;
      game.last = now;
      game.cool.set(p, now + 600);
      p.hop(together ? 19 : 16 - r);
      playBoing(p.position, 1.01 + r * 0.1);
      playXylo([0, 2, 4, 5, 7, 5, 4, 2][game.note++ % 8], p.position);
      ring([-12, 0.74, 0], { radius: 3.5, color: '#fff5af' });
      burstConfetti(p.position, together ? 50 : 16, together ? 7 : 4);
    }
    skin.current.scale.y = 1 - 0.422 * Math.sin((now - game.last) * 0.029) * Math.exp(-(now - game.last) * 0.006);
  });
  return (
    <mesh ref={skin} position-x={-12} geometry={frame} castShadow receiveShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
  );
}

export function Fairland() {
  const art = useMemo(fairground, []);
  const snacking = useMemo(() => new WeakSet<PlayerRuntime>(), []);
  useGameFrame((_, dt) => {
    if (!dt) return;
    // Each child gets a sample by walking up to the counter. Back away
    // and return for another, without any time limit or coins.
    for (const p of players.values()) {
      if (!active(p) || !canBoard(p)) continue;
      const { x, y, z } = p.position;
      const dx = Math.abs(Math.abs(x) - 14),
        dz = Math.abs(z + 10.98);
      if (dx > 3.1 || dz > 2.65) snacking.delete(p);
      if (dx > 2.76 || dz > 1.31 || y > 2.25 || snacking.has(p)) continue;
      snacking.add(p);
      p.feed();
      playChomp(p.position);
      emit('chunk', [x, 1.66, z], {
        count: 24,
        color: x < 0 ? ['#ffe25a', '#fff2c2', '#ffffff'] : colours,
        up: 5,
        speed: 3.64,
        size: 0.131
      });
      if (x < 0) {
        playPop(p.position);
        p.hop(9.8);
      } else {
        emit('heart', p.position, { count: 10, up: 3, gravity: 0.5, speed: 1.75, color: '#ff438a' });
      }
    }
  });
  return (
    <>
      <mesh geometry={art} receiveShadow>
        <meshLambertMaterial vertexColors />
      </mesh>
      <FairRides />
      <FairArcade />
      <FairWalk />
      <BalloonParty />
      <RigidBody type="fixed" colliders={false}>
        {[-14, 14].map((x) => (
          <CuboidCollider key={x} position={[x, 1.06, -12.66]} args={[2.41, 1.06, 1.25]} />
        ))}
      </RigidBody>
      <DuckPond />
      <TeaCups />
      <BigDrum />
    </>
  );
}
