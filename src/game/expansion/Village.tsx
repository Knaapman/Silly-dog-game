import { useMemo, useRef } from 'react';
import { type Group, type Mesh, Vector3 } from 'three';
import { playBell, playBoing, playCheep, playSplash, playTwinkle, playXylo } from '../audio';
import { useCampaign } from '../campaign/state';
import { gameClock, useGameFrame } from '../clock';
import { PLAYER_COLORS } from '../config';
import { burstConfetti, emit, ring } from '../fx';
import { useForestSight } from '../lands/forest-sight';
import { petMode } from '../play/companion-state';
import { daycarePose, yard } from '../play/daycare-layout';
import { players, type PlayerRuntime } from '../runtime';
import { roomX } from '../village/bedroom-plan';
import { Actions, near, Piece, type Action, type Sight } from './common';
import { cycle, gifts, slots, swatches, useStreet } from './keepsakes';
import { pedalCar } from './Outfit';
import { pedalling } from './pedals';
import { Post } from './Post';
import * as art from './village-art';

const homeZ = -40;
function livingRoom(p: PlayerRuntime, total: number): Action | undefined {
  const x = roomX[p.slot], slot = p.slot, unlocked = gifts(total);
  const clothes = useStreet.getState().rooms[slot].outfit;
  if (near(p,x,homeZ-1.66,1.43) && unlocked.outfits) return {
    icon: '👕', hint: clothes >= unlocked.outfits ? 'Uitdoen' : 'Pas aan', run() {
      const n = cycle(slot,'outfit',total);
      playXylo(n+1,p.position);
      emit('star',p.position,{count: 16, up: 3, color: [PLAYER_COLORS[slot], '#ffde71']});
    }
  };
  if (near(p,x-3.63,homeZ-1.15,1.09) && unlocked.garage) return {
    icon:'🎨',hint:'Spuiten',run() {
      const n = cycle(slot,'paint',total);
      emit('puff',p.position,{count: 13, up: 2, color: swatches[n]});
      playXylo(n,p.position);
    }
  };
  if (near(p,x-3.63,homeZ+1.57,1.51) && unlocked.garage) return {
    icon:'🏎️',hint:'Rijden',run() {
      pedalling.set(p, unlocked.car);
      playBell(p.position);
      ring(p.position,{radius: 2.4, color: '#ffc75c'});
    }
  };
  if (near(p,x+3.63,homeZ+.57,1.82) && unlocked.pool) return {
    icon:'💦',hint:'Plons!',run() {
      emit('drop',p.position,{ count:34, up:7, speed:3.5, color:['#acffff','#45bffe'] });
      playSplash(p.position);
      p.hop(11);
    }
  };
  if (near(p,x,homeZ+.94,1.18)) return {
    icon:'🛋️',hint:'Boing!',run() { p.hop(10.3); playBoing(p.position); }
  };
}

function Room({slot,sight}: {slot: number; sight: Sight}) {
  const count = useCampaign(s => s.players[slot].earned.length);
  const {chair, paint} = useStreet(s => s.rooms[slot]);
  const {outfits, garage, pool, car} = gifts(count);
  const colour = PLAYER_COLORS[slot];
  const room = useMemo(() => art.terrace(colour,outfits,pool,garage),[colour,outfits,pool,garage]);
  const chairArt = useMemo(() => art.seat(chair),[chair]);
  const kart = useMemo(() => garage ? pedalCar(swatches[paint],car) : null,[paint,car,garage]);
  const wheels = useRef<Group>(null);
  useGameFrame(() => {
    if (!wheels.current) return;
    const owner = players.get(slot);
    wheels.current.visible = !owner || !pedalling.has(owner);
    wheels.current.position.y = .155 + Math.abs(Math.sin(gameClock.time*2))*.044;
  });
  return <group name={'Tuinkamer ' + (slot + 1)} position={[roomX[slot],0,homeZ]}>
    <Piece geo={room} sight={sight}/>
    <Piece geo={chairArt} pos={[0,.15,.66]}/>
    {kart && <group ref={wheels} position={[-3.63,.18,.79]}><Piece geo={kart} size={1.24}/></group>}
  </group>;
}
function Toy({slot}: {slot: number}) {
  const toy = useStreet(s => s.rooms[slot].toy);
  const mesh = useMemo(() => art.playToy(toy),[toy]);
  const obj = useRef<Group>(null);
  useGameFrame(() => {
    if (!obj.current) return;
    const time = gameClock.time, n = obj.current;
    const friend = daycarePose(slot,time);
    const throwToy = petMode(slot) === 'daycare' && friend.action === 'play';
    const f = Math.abs(Math.sin(time * 2.8 + slot));
    const dx = (slot%2 ? 1 : -1) * (1.7 + Math.floor(slot/2)*.7);
    if (throwToy) {
      n.position.set(friend.x + (yard.x-friend.x)*(.4 + .54*f), .44+1.1*f, friend.z+.3);
      n.rotation.z = time * 4;
    } else {
      n.position.set(yard.x+dx, .49 + .045*f,yard.z+3.86);
      n.rotation.z = .13*f;
    }
  });
  return <group ref={obj} name="Speelgoed opvang"><Piece geo={mesh} size={.81}/></group>;
}
const pancake = ['#ffefac','#fbd05d','#d79242'];

function Shops({sight}: {sight: Sight}) {
  const done = useCampaign(s => s.done);
  const shops = useMemo(art.streetArt,[]);
  const counter = useMemo(art.counters,[]);
  const puppy = useMemo(art.puppy,[]);
  const dog = useRef<Group>(null), pan = useRef<Mesh>(null), preview = useRef<Group>(null);
  const puffs = useMemo(() => slots.map(art.seat),[]);
  const state = useMemo(() => ({
    dogUntil: 0, clinic:0, flipped:-10, cooked:0, chair:0,
    guest: new Vector3(-16.4,1.85,34.49), plate: new Vector3(-4.53,1.45,33.36)
  }),[]);
  useGameFrame((_,dt) => {
    if (!dt || !dog.current || !pan.current || !preview.current) return;
    const t = gameClock.time, s = state;
    dog.current.position.y = .94 + Math.abs(Math.sin(t*7)) * (s.dogUntil > t ? .81 : .046);
    dog.current.rotation.y = Math.sin(t*2) * (s.clinic ? .49 : .21);
    dog.current.rotation.z = (s.dogUntil > t || done.includes('vet')) ? 0 : -.24;
    dog.current.children[1].visible = s.clinic > 0;
    const u = Math.min(1, (t-s.flipped)/.78);
    pan.current.position.y = 1.063 + 2.19*Math.sin(Math.PI*u);
    pan.current.rotation.x = u*Math.PI*2;
    preview.current.children.forEach((g,i) => {g.visible = s.chair === i;});
    preview.current.rotation.y = Math.sin(t*1.3)*.51;
    if (u === 1 && s.cooked === 3) {
      playTwinkle(s.plate);
      burstConfetti(s.plate,14);
      s.cooked = 0;
    }
  });

  function find(p: PlayerRuntime): Action | undefined {
    if (p.position.y > 1.75) return;
    const count = useCampaign.getState().players[p.slot].earned.length;
    const t = gameClock.time, s = state;
    if (near(p,22,41,2.38)) return {
      icon:'🛋️',hint:'Naar huis',run() {
        s.chair = cycle(p.slot,'chair', count);
        playXylo(s.chair+3,p.position);
        emit('heart',p.position,{count: 9, up: 3, color: PLAYER_COLORS[p.slot]});
      }
    };
    if (near(p,-16.4,34.5,1.64)) return {
      icon: s.clinic === 0 ? '🩺' : s.clinic === 1 ? '🩹' : '💗',
      hint:['Luister','Verbind','Knuffel'][s.clinic],run() {
        playCheep(s.guest);
        s.clinic = (s.clinic+1)%3;
        emit('heart',s.guest,{count:s.clinic ? 4 : 15, up:3.3});
        if (!s.clinic) {
          s.dogUntil = t+4;
          playTwinkle(s.guest);
        }
      }
    };
    if (near(p,-4.53,33.36,1.62)) return {
      icon: '🥞', hint:'Keer ' + (s.cooked === 3 ? 3 : s.cooked+1) + '/3',run() {
        if (t - s.flipped < .78) return;
        s.flipped = t;
        s.cooked++;
        playXylo(s.cooked+2,s.plate);
        if (s.cooked === 3) p.feed();
      }
    };
    if (near(p,yard.x+2.6,yard.z+3.86) || near(p,yard.x-2.6,yard.z+3.86)) return {
      icon:'🎾',hint:'Spelen',run() {
        cycle(p.slot,'toy',count);
        playBoing(p.position);
        emit('heart',p.position,{count: 9, up: 2.3});
      }
    };
    if (pedalling.has(p)) return near(p,roomX[p.slot]-3.63,homeZ+1.57,3.54)
      ? {icon:'🏎️', hint:'Uitstappen', key:'jump'} : undefined;
    if (p.position.z < -35) return livingRoom(p,count);
  }
  return <>
    <Piece geo={shops} name="Versmarkt en meubelwinkel" sight={sight}/>
    <Piece geo={counter} name="Pannenkoeken en puppy's" sight={sight}/>
    <group ref={dog} position={[-16.4,.94,34.49]}>
      <Piece geo={puppy}/>
      <mesh position={[0,1.33,.12]} rotation-z={-.21} visible={false}>
        <boxGeometry args={[.91,.18,.58]}/><meshLambertMaterial color="#fff4e0"/>
      </mesh>
    </group>
    <mesh ref={pan} position={[-4.53,1.063,33.36]}>
      <cylinderGeometry args={[.51,.49,.088,16]}/><meshLambertMaterial color={pancake[done.includes('cook') ? 1 : 0]}/>
    </mesh>
    <group ref={preview} position={[22,.24,41]}>
      {puffs.map((g,i)=><Piece key={i} geo={g}/>)}
    </group>
    <Actions find={find}/>
  </>;
}

export function Village() {
  const sight = useForestSight();
  return <>
    <Post sight={sight}/>
    <Shops sight={sight}/>
    {slots.map(slot => <Room key={slot} slot={slot} sight={sight}/>)}
    {slots.map(slot => <Toy key={slot} slot={slot}/>)}
  </>;
}
