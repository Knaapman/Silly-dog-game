import { useEffect } from 'react';
import { advance, useCampaign } from '../campaign/state';
import { byId, type Step } from '../campaign/catalog';
import { gameClock } from '../clock';
import { playTwinkle, playXylo } from '../audio';
import { emit, ring } from '../fx';
import type { PlayerRuntime } from '../runtime';

type Moving = 'tractor' | 'truck' | 'cart' | 'bumper' | 'fire';
type Spot = {x:number; z:number};
type Target = Spot | (()=>Spot);
const parked = new Map<string,Target>();
// Coordinates are district-local like the catalog. Entries exist only for
// mounted actors. The guide falls back to the original parking spot at range.
export function useRideSpot(id: Moving, unit: Target, enabled = true) {
  useEffect(()=>{
    if (!enabled) return;
    parked.set(id,unit);
    return ()=> {if (parked.get(id)===unit) parked.delete(id);};
  },[id,unit,enabled]);
}
export function rideSpot(id:string, step:Step): Step {
  const t=parked.get(id);
  if(!t || step.action!=='ride') return step;
  const {x,z}=typeof t==='function'?t():t;
  return {...step,x,z};
}
export function activeRide(p:PlayerRuntime,id:string) {
  const kid=useCampaign.getState().players[p.slot];
  if(!kid || p.bot || p.asleep || kid.active!==id) return -1;
  const index=kid.progress[id]??0;
  return byId.get(id)?.steps[index]?.action==='ride' ? index : -1;
}
export function finishRide(p:PlayerRuntime,id:string) {
  const index=activeRide(p,id);
  if(index<0 || !advance(p.slot,id,index)) return false;
  playTwinkle(p.position);
  ring(p.position,{color:'#ffdf4c',radius:2.55});
  emit('star',p.position,{count:14,up:3.34});
  return true;
}
type Journey = Spot & {id:string; metres:number; last:number};
const drives = new WeakMap<PlayerRuntime, Journey>();
// The same six metres can be done in a straight line or with short turns.
// Count each passenger individually and ignore discontinuities after rescues.
export function driveStep(p:PlayerRuntime,id:Moving,unit:Spot) {
  if(activeRide(p,id)<0){ drives.delete(p);return; }
  const trip=drives.get(p);
  const {x,z}=unit;
  if(!trip||trip.id!==id||gameClock.time-trip.last>.16) {
    drives.set(p,{x,z,id,metres:0,last:gameClock.time});
    return;
  }
  trip.last=gameClock.time;
  const d=Math.hypot(trip.x-x,trip.z-z);
  trip.x=x;
  trip.z=z;
  if(d>1.75) return;
  const n=Math.floor(trip.metres/2);
  trip.metres+=d;
  if(trip.metres>=6) {
    drives.delete(p);
    finishRide(p,id);
  } else if(Math.floor(trip.metres/2)>n) {
    playXylo(2+n*2,p.position);
    emit('star',p.position,{count:5,up:2.1});
  }
}
