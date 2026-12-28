import { useEffect, useMemo, useRef } from 'react';
import { CylinderGeometry, type Mesh } from 'three';
import { Model } from '../village/market-models';
import { SPECIES_SPECS } from '../player/bodies';
import { useGameFrame } from '../clock';
import { players } from '../runtime';
import type { Species } from '../config';
import { suitColours, swatches, useStreet } from './keepsakes';
import { pedalling } from './pedals';

const gold = '#ffcb3c', ink = '#37364c', cream = '#fff2d6';
export function pedalCar(colour: string, level: number) {
  const m = new Model();
  m.box(colour, [0,.205,0],[1.04,.26,1.31],.11);
  m.box(cream,[0,.28,.66],[.94,.16,.13],.06);
  m.box(ink,[0,.31,-.62],[.77,.25,.14],.05);
  for (const s of [-1,1]) {
    m.box(colour,[s*.44,.36,-.03],[.16,.19,1.18],.06);
    m.oval(gold,[s*.33,.38,.69],[.105,.105,.065]);
    m.oval('#ff536a',[s*.33,.34,-.65],[.072,.075,.05]);
    m.box(cream,[s*.528,.35,.01],[.018,.1,.33]);
    for (const d of [-1,1]) {
      const r = level === 1 ? .213 : .174;
      m.add(ink,new CylinderGeometry(r,r,.21,12),[s*.535,r,d*.43],[0,0,Math.PI/2]);
      m.add(level === 2 ? gold : cream,new CylinderGeometry(r*.56,r*.56,.22,10),[s*.54,r,d*.43],[0,0,Math.PI/2]);
      m.oval(colour,[s*.66,r,d*.43],[.028,.051,.051]);
    }
    if (level === 1) m.box(ink, [s*.45,.45,0],[.08,.14,.21],.03);
    if (level === 2) {
      m.rod(ink,[s*.42,.3,-.56],[s*.48,.6,-.64],.025);
      m.box(colour,[s*.54,.64,-.64],[.08,.14,.26],.03);
    }
  }
  if (level === 2) m.box(gold,[0,.61,-.65],[1.13,.061,.24],.03);
  return m.finish();
}
function cape(species: Species, outfit: number) {
  const { hip, size } = SPECIES_SPECS[species];
  const y = species === 'duck' ? .493 : hip[1] + .128;
  const [w,h,d] = size;
  const main = suitColours[outfit - 1];
  const m = new Model();
  const top = y + h + .052;
  m.oval(main,[0,y+.045,-.066],[w+.042,h+.024,d*.87]);
  m.oval(cream,[0,y+.062,-.24],[w+.05,h+.017,.073]);
  for (const s of [-1,1]) {
    if (outfit === 1) { // Rescue medic
      m.box(cream,[s*(w+.025),y+.025,0],[.065,.24,.31],.026);
      m.box(main,[s*(w+.063),y+.025,0],[.018,.153,.058]);
      m.box(main,[s*(w+.063),y+.025,0],[.018,.058,.16]);
    } else if (outfit === 2) { // Reef explorer
      m.rod(gold,[s*.105,top+.035,-.34],[s*.105,top+.035,.1],.094);
      m.rod(ink,[s*.105,top+.035,-.17],[s*.105,top+.035,-.1],.1);
    } else if (outfit === 3) { // Honeybee
      m.oval('#a4edff',[s*.31,top+.17,-.13],[.138,.32,.089],[.05,0,-s*.85]);
      m.oval(ink,[0,y+.052,s*.14],[w+.041,h+.027,.053]);
    } else { // Dream wings
      for (let j=0;j<3;j++)
        m.oval(j === 1 ? gold : '#ffaeef',[s*(.44-j*.058),top+.14-j*.115,-.13-j*.12],[.36,.093,.1],[0,.21*s,.41*s]);
    }
  }
  return m.finish();
}
function Suit({ species, id }: { species: Species; id: number }) {
  const geo = useMemo(() => cape(species,id), [species,id]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh name="Parkkostuum" geometry={geo}><meshLambertMaterial vertexColors /></mesh>;
}

function Wheels({ slot, paint }: {slot: number; paint: number}) {
  const car = useRef<Mesh>(null);
  const geos = useMemo(() => [0,1,2].map(n => pedalCar(swatches[paint], n)),[paint]);
  useEffect(() => () => geos.forEach(g => g.dispose()), [geos]);
  useGameFrame(() => {
    if (!car.current) return;
    const player = players.get(slot);
    const model = player && pedalling.get(player);
    car.current.visible = model !== undefined;
    if (model !== undefined) car.current.geometry = geos[model];
  });
  return <mesh ref={car} visible={false} geometry={geos[0]} name="Trapauto"><meshLambertMaterial vertexColors/></mesh>;
}

export function Outfit({ slot, species }: {slot: number; species: Species}) {
  const room = useStreet(s => s.rooms[slot]);
  if (!room) return null;
  return <>
    {room.outfit > 0 && <Suit species={species} id={room.outfit}/>}
    <Wheels slot={slot} paint={room.paint}/>
  </>;
}
