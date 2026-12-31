import { create } from 'zustand';
import { activities, type ActivityDefinition, type Step } from './catalog';
import { district, type Point } from '../worldspace';

export const sideTrips = activities.filter(q=>q.kind==='extra');
export function invitation(q:ActivityDefinition):Step {
  if(q.kind!=='extra')return q.steps[0];
  const i=sideTrips.indexOf(q);
  // A fan of seven tickets just through the stage door.
  return {...q.steps[0],area:-1,x:-34+(i-3)*3.65,y:0,z:10-Math.cos((i-3)*.52)*4};
}
export function localPoint(anchor:number,step:Step): Point {
  const offset=district(anchor,step.area);
  return {x:step.x+offset.x,z:step.z+offset.z,y:step.y};
}
export type Hint = {
  icon:string; title:string; line:string; current:number; total:number;
  inviting:boolean; button:string; assist:boolean; bonus:boolean; timing?:'wait'|'go';
  // A live world anchor. Its coordinates follow the action without rerendering the HUD every frame.
  point?:Point; verb?:string; face?:number;
};
export const useHints=create<(Hint|null)[]>(()=>[null,null,null,null]);
export function publish(slot:number,now:Hint|null) {
  const all=useHints.getState(), prev=all[slot];
  if(now===prev||now&&prev&&now.title===prev.title&&now.line===prev.line&&now.icon===prev.icon&&
    now.current===prev.current&&now.total===prev.total&&now.inviting===prev.inviting&&now.assist===prev.assist&&
    now.point===prev.point&&now.face===prev.face&&now.verb===prev.verb&&
    now.timing===prev.timing&&now.button===prev.button&&now.bonus===prev.bonus) return;
  const next=all.slice();
  next[slot]=now;
  useHints.setState(next,true);
}
