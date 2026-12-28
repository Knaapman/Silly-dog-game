import {personalTrip} from '../lands/Portals';
import { useLocalRounds } from '../play/ParkEvents';
import { racing } from '../play/busy';
import {active} from '../worldspace';
import { makeFish } from './friends-art';
import { fishGame } from './friends-cat';
import {lands,type Land} from '../lands/themes';
import {assistance} from '../assist';
import { useEffect, useMemo, useRef } from 'react';
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import * as T from 'three';
import { gameNow, useGameFrame } from '../clock';
import { playAnimalNoise, playBell, playTwinkle } from '../audio';
import { emit, burstConfetti } from '../fx';
import { players, type PlayerRuntime } from '../runtime';
import { useGame } from '../store';
import { useJourney, VILLAGE, DREAM,YARD } from '../islands/journey';
import { useSeeThrough } from '../world/seeThrough';
import { AnimalModel, createRig } from '../player/AnimalModel';
import { coatOf } from '../coats';
import { Sculpt } from '../player/sculpt';
import { discover, useBook,type Find } from './book';
import { canFastTravel, useCampaign } from '../campaign/state';
import { goal, homeOf, postman, travel } from './places';
import { groundHeight } from '../terrain';
import { hintLayer } from '../views';
import { getInput, type SourceId } from '../input';

function walking(p: PlayerRuntime) {
  return !p.bot && !p.asleep && !p.isLaunched() && !useGame.getState().players.find((a) => a.slot === p.slot)?.picking;
}

// The honey-coloured bus is a physical entrance to the travel map.
export function Station() {
  const model = useRef<T.Group>(null);
  useSeeThrough(model, 3.18, -16.5, 1.95);
  const chimney = useRef(0);
  const boarded = useRef(-1);
  const bus = useMemo(() => {
    const s = new Sculpt();
    const ink = '#283563',
      red = '#f05236',
      chrome = '#faffed';
    s.oval('#e07c10', [0, 1.03, 0], [1.98, 1, 1.39]);
    s.oval('#ffca26', [0, 1.43, 0], [2.06, 1.23, 1.42]);
    s.oval(ink, [0, 2.24, 0], [1.83, 1.31, 1.24]);
    for (const k of [-1, 1]) {
      s.oval('#60ccdf', [0.72 * k, 2.29, 0.83], [0.843, 0.87, 0.49], [0, 0.32 * k, 0]);
      s.oval('#b3fbf9', [0.72 * k, 2.56, 0.84], [0.72, 0.54, 0.5], [0, 0.32 * k, 0]);
      for (const z of [-0.64, 0.64]) {
        s.oval(ink, [1.73 * k, 0.53, z], [0.34, 0.59, 0.56]);
        s.oval(chrome, [1.93 * k, 0.53, z], [0.19, 0.34, 0.34]);
        s.oval(red, [2.07 * k, 0.53, z], [0.096, 0.18, 0.18]);
      }
      s.oval('#f9822c', [k * 1.35, 1.31, 1.04], [0.41, 0.4, 0.32]);
      s.oval(chrome, [k * 1.35, 1.33, 1.22], [0.31, 0.29, 0.21]);
      s.oval(ink, [k * 0.52, 1.25, 1.4], [0.093, 0.138, 0.066]);
      s.oval('#ff8268', [k * 0.82, 1.03, 1.295], [0.196, 0.084, 0.085]);
      s.oval(ink, [k * 1.98, 2.16, 0.5], [0.17, 0.347, 0.24]);
    }
    s.oval(chrome, [0, 0.6, 1.13], [1.73, 0.19, 0.36]);
    s.sweep(
      ink,
      [
        [-0.27, 1.13, 1.41],
        [0, 0.99, 1.4],
        [0.27, 1.13, 1.41]
      ],
      [0.05, 0.05, 0.05]
    );
    s.oval(red, [0, 3.06, 0], [1.87, 0.55, 1.42]);
    s.oval('#fffdea', [0, 3.22, 1], [0.68, 0.46, 0.32]);
    s.star([0, 3.22, 1.32], 0.39);
    return s.finish();
  }, []);
  useGameFrame((_, dt) => {
    if (!dt) return;
    const now = gameNow();
    if (chimney.current < now) {
      chimney.current = now + 800;
      emit('puff', [4.45, 1, -17.7], { count: 2, color: ['#e2f5ff', '#fff'], up: 2.6, gravity: 0.05, speed: 0.7, size: 0.4 });
    }
    for (const p of players.values()) {
      if (!walking(p) || p.position.distanceToSquared(busStop) > 10) continue;
      if ((p.noiseAt > 0 && p.noiseAt > boarded.current && now - p.noiseAt < 60) || getInput(p.source as SourceId).pressed.bonk) {
        boarded.current = now;
        playBell();
        useBook.setState({ page: 'places' });
        useGame.getState().setMapOpen(true,p.source as SourceId);
        break;
      }
    }
  });
  return (
    <group position={[3.18, 0, -16.5]}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1.54, 1.34, 1.12]} position-y={1.34} />
      </RigidBody>
      <group ref={model}>
        <mesh scale={[.82,.88,.92]} geometry={bus} castShadow receiveShadow>
          <meshLambertMaterial vertexColors />
        </mesh>
      </group>
    </group>
  );
}
const busStop = new T.Vector3(3.18, 0.65, -14.25);

// An animal-postman with a sealed envelope runs away the first time, then comes to say hello.
export function PostCat() {
  const fish = useRef<T.Mesh>(null);
  const toy = useMemo(makeFish, []);
  const toss = useMemo(fishGame, []);
  useEffect(() => () => toy.dispose(), [toy]);
  const rig = useRef(useMemo(createRig, []));
  const cat = useRef<T.Group>(null),
    envelope = useRef<T.Group>(null);
  const state = useRef({ x: -2.2, z: -1.6, target: 0, turn: 0.5, running: false, wait: 0 });
  const team=useGame(s=>s.players);
  const found = useBook(s=>team.filter(p=>!p.bot&&!p.asleep).every(k=>s.personal[k.slot].includes('cat')));
  const route = [
    [-1.85, 4.7],
    [-7.5, 8.75],
    [-13, 8.75],
    [0, 9],
    [7.5, 8.7],
    [0.3, 4.7],
    [-2.2, -1.6]
  ];
  useGameFrame((_, dt) => {
    if (!dt || !cat.current || !envelope.current) return;
    const s = state.current;
    const now = gameNow() / 1000;
    let close = Infinity,
      kid: PlayerRuntime | undefined;
    for (const p of players.values()) {
      if (!walking(p)||(!found&&useBook.getState().personal[p.slot].includes('cat'))) continue;
      const d = Math.hypot(s.x - p.position.x, s.z - p.position.z, p.position.y - 0.6);
      if (d < close) {
        kid = p;
        close = d;
      }
    }
    if (kid && !useBook.getState().personal[kid.slot].includes('cat') && close < (1.46+assistance(kid.slot)*.55)*kid.size) {
      discover('cat', kid.slot);
      playAnimalNoise('cat', kid.position);
      emit('heart', [s.x, 1.8, s.z], { count: 9, color: ['#ff3977', '#ffc4eb'], up: 2.7, speed: 1.55, gravity: 0.45 });
      s.wait = now + 3;
    }
    if (kid && close < 3.96) s.running = true;
    const [x, z] = route[s.target];
    const d = Math.hypot(x - s.x, z - s.z);
    const moving = s.running && now >= s.wait && !!kid;
    if (moving && d < 0.12) {
      s.target = (s.target + 1) % route.length;
      s.wait = now + (found ? 2 : 1.1);
    }
    if (moving && d > 0.01) {
      const step = Math.min(1, (dt * (found ? 1.65 : close < 4 ? 3.9-1.6*assistance(kid!.slot) : 1.5)) / d);
      s.x += (x - s.x) * step;
      s.z += (z - s.z) * step;
      s.turn = Math.atan2(x - s.x, z - s.z);
    } else s.turn = 0;
    const t = now * 17;
    cat.current.position.set(s.x, 0.035 + (moving ? 0.117 * Math.abs(Math.sin(t)) : 0.015 * Math.cos(now * 3)), s.z);
    cat.current.rotation.y +=
      Math.atan2(Math.sin(s.turn - cat.current.rotation.y), Math.cos(s.turn - cat.current.rotation.y)) * Math.min(1, 9 * dt);
    rig.current.legs.forEach((g, i) => {
      if (g) g.rotation.x = moving ? Math.sin(t) * 0.67 * (i === 0 || i === 3 ? 1 : -1) : 0;
    });
    if (rig.current.tail) rig.current.tail.rotation.y = Math.sin(now * 6) * 0.52;
    if (rig.current.head) rig.current.head.rotation.z = Math.sin(now * 2) * 0.123;
    envelope.current.visible = !found;
    envelope.current.position.y = 1.94 + 0.08 * Math.sin(4 * now);
    envelope.current.rotation.y = -cat.current.rotation.y;
    if (fish.current) toss(fish.current, cat.current, now, found && !!kid);
    postman[0] = s.x;
    postman[1] = s.z;
  });
  return (
    <>
    <mesh ref={fish} geometry={toy} visible={false} castShadow>
      <meshLambertMaterial vertexColors />
    </mesh>
    <group ref={cat}>
      <AnimalModel rig={rig} species="cat" color="#0d96b2" hat="none" coat={coatOf('cat', 0)} />
      <mesh rotation-x={-Math.PI / 2} position-y={0.014}>
        <circleGeometry args={[0.53, 22]} />
        <meshBasicMaterial transparent opacity={0.17} color="#432310" />
      </mesh>
      <group ref={envelope}>
        <mesh>
          <boxGeometry args={[0.84, 0.56, 0.11]} />
          <meshLambertMaterial color="#fff4e5" />
        </mesh>
        {[-1, 1].map((k) => (
          <mesh key={k} position={[0.193 * k, 0.114, 0.061]} rotation-z={k * 0.54}>
            <boxGeometry args={[0.47, 0.05, 0.018]} />
            <meshBasicMaterial color="#db9a65" />
          </mesh>
        ))}
        <mesh position-z={0.09}>
          <sphereGeometry args={[0.113, 12, 8]} />
          <meshLambertMaterial color="#fa3250" />
        </mesh>
      </group>
    </group>
    </>
  );
}

export function WishGate() {
  const count = useCampaign((s) => Math.min(4, s.chapter - 1));
  const open = useCampaign(() => canFastTravel(-2));
  const arch = useRef<T.Group>(null);
  const stars = useRef<T.Group>(null);
  useSeeThrough(arch, 0, 18, 3);
  const geometry = useMemo(() => {
    const s = new Sculpt();
    ['#8257cf', '#ff75a1', '#ffb04d', '#fff3ad', '#74ebde'].forEach((col, i) => {
      const r = 3.4 - 0.25 * i;
      s.sweep(
        col,
        Array.from({ length: 13 }, (_, j) => [Math.cos((j * Math.PI) / 12) * r, 0.47 + Math.sin((j * Math.PI) / 12) * r, 0]),
        [0.152, 0.152]
      );
    });
    for (const k of [-1, 1])
      for (let j = 0; j < 7; j++) {
        const a = j * 2.39;
        s.oval(
          j % 2 ? '#fffaff' : '#ede4ff',
          [2.91 * k + Math.sin(a), 0.31 + 0.4 * Math.sin(j), 0.34 + 0.44 * Math.cos(a)],
          [0.86, 0.68, 0.69]
        );
      }
    return s.finish();
  }, []);
  const star = useMemo(() => {
    const s = new Sculpt();
    s.star([0, 0, 0], 0.315);
    return s.finish();
  }, []);
  const next = useRef(0);
  useGameFrame((_, dt) => {
    if (!dt || !stars.current) return;
    const now = gameNow();
    stars.current.rotation.y = Math.sin(now * 0.0014) * 0.06;
    stars.current.children.forEach((m, i) => (m.rotation.y = i < count ? now * 0.003 + i : 0));
    if (open && now > next.current) {
      next.current = now + 230;
      emit('star', [0, 0.19, 18], {
        count: 2,
        speed: 1.3,
        gravity: -0.25,
        size: 0.155,
        up: 2.3,
        color: ['#fff1c1', '#ff9aea', '#48eed3'],
        life: 1.22,
        spread: 1.65
      });
    }
    if (!open) return;
    for (const p of players.values()) {
      if (walking(p) && Math.hypot(p.position.x, p.position.z - 18) < 1.86 && p.noiseAt > 0 && now - p.noiseAt < 55) {
        burstConfetti([0, 2, 18]);
        playTwinkle();
        if(!personalTrip(p,-2)) travel('moon');
        break;
      }
    }
  });
  return (
    <group position-z={18} ref={arch}>
      <mesh castShadow geometry={geometry}>
        <meshLambertMaterial vertexColors />
      </mesh>
      <group ref={stars}>
        {Array.from({ length: 4 }, (_, i) => (
          <mesh key={i} position={[2.78 * Math.cos(0.43 + i * 0.76), 0.44 + 2.78 * Math.sin(0.43 + i * 0.76), 0.27]} geometry={star}>
            {i < count ? <meshBasicMaterial vertexColors /> : <meshLambertMaterial color="#503179" />}
          </mesh>
        ))}
      </group>
    </group>
  );
}

// A brief, individual trail only after a long pause. Never redirect a child
// who is busy, on a ride, or following a chosen photo.
const ideas:Record<number,Find[]>={
  [VILLAGE]:['cart','bounce','wake','ducks','mud','ice','button','cat','adopt','treehouse','firetruck','disco','portrait','egg','bear','water'],
  [-9]:['forest'],[YARD]:['truck','crane','tower'],[DREAM]:['whale','dream','float'],
  [lands.farm.id]:['farm','harvest'],[lands.dino.id]:['dino','safari'],
  [lands.beach.id]:['beach','castle'],[lands.carnival.id]:['carnival','prize'],[lands.winter.id]:['winter','sled']
};

function localPhotoGoal(target: Find, region: number | null, slot: number) {
  const place = homeOf(target);
  if (place in lands) {
    if (region !== lands[place as Land].id) return;
  } else if (place === 'forest') {
    if (region !== -9 && region !== null) return;
  } else {
    const home = place === 'yard' ? YARD : place === 'home' ? VILLAGE : place === 'moon' ? DREAM : null;
    if (region !== home) return;
  }
  return goal(target, slot);
}

function Trail({ slot }: { slot: number }) {
  const node = useRef<T.Group>(null);
  const rounds = useLocalRounds();
  const idle=useRef({x:0,z:0,since:0,region:null as number|null,idea:null as Find|null});
  useGameFrame(() => {
    const group = node.current;
    if (!group) return;
    const book=useBook.getState();
    const {owner}=book;
    let target=book.target;
    const p=players.get(slot), region=active?.id??useJourney.getState().island;
    const s=idle.current, now=gameNow();
    group.visible=false;
    if(!p||p.asleep||p.bot||racing.has(p)||useGame.getState().players.find(a=>a.slot===slot)?.picking){s.since=now;return;}
    if(target||region!==s.region||Math.hypot(p.position.x-s.x,p.position.z-s.z)>.85||p.isLaunched()||now-p.noiseAt<1200||now-p.jumpedAt<900){
      s.since=now;s.region=region;s.x=p.position.x;s.z=p.position.z;s.idea=null;
    }
    // Let a selected photo take precedence. A brief ripple of the existing
    // trail makes an invitation just outside this child's view discoverable.
    const round = !target ? rounds.find((e) => e.phase === 'invited' || e.phase === 'active') : undefined;
    const invitation = round && round.phase === 'invited' && round.age % 16 < 4 && !p.isLaunched() &&
      round.can(p) && Math.hypot(p.position.x - round.place.x, p.position.z - round.place.z) <= 17;
    // Mobile targets, such as a hat on another child's head, draw their own
    // live pointers. Otherwise lead the map opener back to the play area.
    const returning = round?.phase === 'active' && round.trailFor === slot && !p.isLaunched() && round.can(p) &&
      !['hat', 'bridge', 'bear', 'chick', 'dino'].includes(round.id) &&
      !(round.id === 'lights' && round.helpers.has(slot));
    if (round && (invitation || returning || round.helpers.has(slot))) {
      s.since = now;
      s.idea = null;
    }
    if(!target&&region!==null&&ideas[region]){
       const wait=11500-5000*assistance(slot);
       if(now-s.since>wait+4200){s.since=now;s.idea=null;}
       if(now-s.since>wait){
         s.idea??=ideas[region].find(id=>!book.personal[slot].includes(id))??null;
         target=s.idea;
       }
    }
    if (book.target && owner !== null && owner !== slot) return;
    const dest = invitation || returning ? [round.place.x, round.place.z] : target && localPhotoGoal(target, region, slot);
    if (!dest) return;
    const dx = dest[0] - p.position.x,
      dz = dest[1] - p.position.z,
      len = Math.hypot(dx, dz);
    if (returning && len < 2.5) round.trailFor = null;
    if (len < 1.8) return;
    group.visible = true;
    group.position.copy(p.position);
    group.rotation.y = Math.atan2(dx, dz);
    group.children.forEach((o, i) => {
      const d = 1.22 + 0.84 * i;
      o.visible = d < len;
      o.position.set(
        0,
        0.35 +
          groundHeight(p.position.x + (dx * d) / len, p.position.z + (dz * d) / len) -
          p.position.y +
          0.1 * Math.sin(gameNow() * 0.005 - i),
        d
      );
    });
  });
  return (
    <group ref={node} visible={false}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} onUpdate={(o) => o.layers.set(hintLayer(slot))}>
          <sphereGeometry args={[0.172 - i * 0.012, 9, 7]} />
          <meshBasicMaterial color={i === 0 ? '#ff8b38' : '#fff885'} />
        </mesh>
      ))}
    </group>
  );
}
export function PawTrail() {
  const active = useBook((s) => s.target);
  const local=useJourney(s=>s.island!==null&&s.island<0);
  return active||local ? (
    <>
      {[0, 1, 2, 3].map((slot) => (
        <Trail key={slot} slot={slot} />
      ))}
    </>
  ) : null;
}
