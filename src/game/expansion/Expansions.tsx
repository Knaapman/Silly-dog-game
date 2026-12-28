import { useMemo, useRef, useState, type ComponentType } from 'react';
import { canEnter, useCampaign } from '../campaign/state';
import { useGameFrame } from '../clock';
import { players } from '../runtime';
import { district, WorldContext } from '../worldspace';
import { Village } from './Village';
import { Lagoon } from './Lagoon';
import { Treetops } from './Treetops';

function Local({anchor, id, Component, x, z, width, depth}: {
  anchor:number; id:number; Component:ComponentType; x:number; z:number; width:number; depth:number;
}) {
  const offset = useMemo(() => district(anchor,id),[anchor,id]);
  const active = useRef(false);
  const [present,setPresent] = useState(false);
  useGameFrame(() => {
    const margin = active.current ? 43 : 32;
    let close = false;
    for (const p of players.values()) {
      if (Math.abs(p.position.x - offset.x - x) < width/2+margin &&
          Math.abs(p.position.z - offset.z - z) < depth/2+margin) {
        close=true;
        break;
      }
    }
    if (active.current !== close) {
      active.current=close;
      setPresent(close);
    }
  });
  return present ? <WorldContext.Provider value={offset}>
    <group position={[offset.x,0,offset.z]}><Component/></group>
  </WorldContext.Provider> : null;
}

export function Expansions({anchor}: {anchor:number}) {
  useCampaign(s => s.chapter);
  return <>
    <Local anchor={anchor} id={-1} Component={Village} x={-10} z={0} width={80} depth={92}/>
    <Local anchor={anchor} id={-7} Component={Lagoon} x={24} z={-33} width={40} depth={19}/>
    {canEnter(-9) && <Local anchor={anchor} id={-9} Component={Treetops} x={-28} z={9} width={40} depth={62}/>}
  </>;
}
