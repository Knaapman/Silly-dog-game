import { create } from 'zustand';
import { loadJson, removeKey, saveJson } from '../storage';
import { TEST_MODE } from '../testMode';
import { recordPlay } from '../playStats';
import { pauseStories, resetStories, startStory, useStories } from '../quests/StoryProgress';
import { pauseChick, resetChick, startChick } from '../quests/ChickProgress';
import { pauseBeacon, resetBeacon, startBeacon } from '../quests/BeaconProgress';
import { activities, byId, chapters, finales, label } from './catalog';

type Adventurer = {
  active:string|null;
  progress:Record<string,number>;
  earned:string[];
  song:number[];
  robot:number[];
};
export type Campaign = {chapter:number; visited:number[]; done:string[]; players:Adventurer[]; rail:number};
const key = 'parkfeest:v1';
export const legacyPark = TEST_MODE && typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('fixture') === 'complete';
export const districts = chapters.flat();
export const localQuests = new Map(districts.map(area=>[area, activities.filter(q=>q.area===area && q.kind==='local')]));
export const areasComplete = (chapter:number,done:string[]) =>
  chapters[chapter-1]?.every(area => localQuests.get(area)!.filter(q=>done.includes(q.id)).length>=3) ?? false;
const inChapter = (area:number,chapter:number) => districts.includes(area) && chapters.findIndex(c=>c.includes(area)) < chapter;
function unlocked(id:string,chapter:number,done:string[]) {
  const q = byId.get(id);
  if (!q) return false;
  if (q.kind==='local') return inChapter(q.area,chapter);
  if (q.kind==='extra') return chapter===6;
  const n=finales.indexOf(id)+1;
  return n<chapter || (n===chapter && areasComplete(n,done));
}
const list = (x:unknown):unknown[] => Array.isArray(x)? x:[];
function choices(x:unknown) {
  const a=list(x);
  return a.length===8 && a.every(i=>i===0||i===1)?a as number[]:[];
}
export function restoreCampaign(data?:Partial<Campaign>|null):Campaign {
  // Derive access from distinct earned projects, never trust a stored chapter alone.
  const valid:string[]=[];
  let chapter=1;
  for (const areas of chapters) {
    for(const area of areas) for(const q of localQuests.get(area)!) if(list(data?.done).includes(q.id)) valid.push(q.id);
    const finale=finales[chapter-1];
    if(!areasComplete(chapter,valid) || !list(data?.done).includes(finale)) break;
    valid.push(finale);
    chapter++;
  }
  if(chapter===6) for(const q of activities) if(q.kind==='extra') valid.push(q.id);
  const earnedInOrder=(raw:unknown,allowed:string[])=>[...new Set(list(raw).filter((id):id is string=>typeof id==='string'&&allowed.includes(id)))];
  const done=earnedInOrder(data?.done,valid);
  const visited = districts.filter(a=>a===-1 || (inChapter(a,chapter)&&list(data?.visited).includes(a)));
  const players = Array.from({length:4},(_,slot):Adventurer=>{
    const p=data?.players?.[slot];
    const progress:Record<string,number>={};
    for (const q of activities) {
      const n=p?.progress?.[q.id];
      if(n && Number.isInteger(n) && n>0 && n<q.steps.length && unlocked(q.id,chapter,done)) progress[q.id]=n;
    }
    const active=p?.active && unlocked(p.active,chapter,done)? p.active:null;
    return {active,progress,earned:earnedInOrder(p?.earned,done),song:choices(p?.song),robot:choices(p?.robot)};
  });
  const rail=done.includes('train')?9:Math.max(0,...players.map(p=>(p.progress.train??0)-2));
  return {chapter,visited,done,players,rail};
}
const prior=loadJson<Campaign>(key);
const initial = restoreCampaign(legacyPark?{done:activities.map(q=>q.id),visited:districts}:prior);
// Old freestanding stories can otherwise drop a child into the middle of
// their new finale. Only retire those checkpoints after a successful save.
if(!TEST_MODE && !prior && typeof window!=='undefined' && saveJson(key,initial)){
  resetStories();
  resetChick();
  resetBeacon();
}
export const useCampaign=create<Campaign>(()=>initial);
function save(change:Partial<Campaign>) {
  useCampaign.setState(change);
  saveJson(key,useCampaign.getState());
}
export function resetCampaign(){
  removeKey(key);
  useCampaign.setState(restoreCampaign());
}
export const canEnter=(area:number)=>inChapter(area,useCampaign.getState().chapter);
export const canFastTravel=(area:number)=>canEnter(area)&&useCampaign.getState().visited.includes(area);
export function noteVisit(area:number){
  if(canEnter(area)&&!canFastTravel(area)) save({visited:[...useCampaign.getState().visited,area]});
}
export function whyLocked(area:number){
  if(canEnter(area)) return canFastTravel(area)?'':'Loop hier eerst zelf naartoe';
  const n=chapters.findIndex(c=>c.includes(area));
  return n>0?'Na '+byId.get(finales[n-1])!.title:'Nog gesloten';
}
export function available(id:string) {
  const {chapter,done}=useCampaign.getState();
  return unlocked(id,chapter,done);
}
export const isClassic=(id:string|null)=>!!id && byId.get(id)?.steps[0].action==='story';
// The old finales have a single set of shared props. A disconnected
// controller keeps its checkpoint, but cannot occupy a different finale.
let present=(slot:number)=>slot>=0;
export function trackParticipants(check:(slot:number)=>boolean){present=check;}
export const onQuest=(slot:number,id:string)=>legacyPark || useCampaign.getState().players[slot]?.active===id;
function update(slot:number,p:Partial<Adventurer>,shared:Partial<Campaign>={}) {
  const players=useCampaign.getState().players.slice();
  players[slot]={...players[slot],...p};
  save({...shared,players});
}
function suspend(id:string){
  if(id==='chick') pauseChick(true);
  if(id==='lights') pauseBeacon(true);
  if(id==='bear'||id==='kite') pauseStories();
}
export function pauseQuest(slot:number) {
  const id=useCampaign.getState().players[slot]?.active;
  if(!id) return;
  recordPlay(label(id),'leave');
  update(slot,{active:null});
  if(!useCampaign.getState().players.some(p=>p.active===id)) suspend(id);
}
export function startQuest(slot:number,id:string) {
  const {players}=useCampaign.getState();
  const p=players[slot];
  if(!p||!available(id)) return false;
  if(p.active===id) return true;
  // Classic stories use one physical set of props. Everyone can join that
  // finale; choosing another one must not interrupt a sibling's run.
  if(isClassic(id)){
    const conflict=(i:number)=>i!==slot&&isClassic(players[i].active)&&players[i].active!==id;
    if(players.some((_,i)=>conflict(i)&&present(i)))return false;
    players.forEach((_,i)=>{if(conflict(i))pauseQuest(i);});
  }
  pauseQuest(slot);
  if(isClassic(id)&&!players.some(kid=>kid.active===id)) {
    if(id==='bear'||id==='kite') startStory(id==='bear'?'story1':'story2');
    if(id==='chick') {pauseBeacon(true);startChick();}
    if(id==='lights') startBeacon();
  }
  update(slot,{active:id});
  recordPlay(label(id),'start');
  return true;
}
export function advance(slot:number,id:string,index:number) {
  const {players,done,chapter,rail}=useCampaign.getState();
  const p=players[slot], q=byId.get(id);
  if(!q||!p||p.active!==id||index!==(p.progress[id]??0)||!available(id)) return false;
  const progress={...p.progress};
  const next=index+1;
  const finished=next===q.steps.length;
  const shared:Partial<Campaign>={};
  if(id==='train') shared.rail=Math.max(rail,finished?9:next-2);
  if(!finished){
    progress[id]=next;
    update(slot,{progress},shared);
    recordPlay(label(id),'checkpoint',Math.min(3,Math.floor(index*3/q.steps.length)+1));
    return true;
  }
  delete progress[id];
  if(!done.includes(id)){
    shared.done=[...done,id];
    if(finales[chapter-1]===id) shared.chapter=chapter+1;
  }
  update(slot,{progress,active:null,earned:p.earned.includes(id)?p.earned:[...p.earned,id]},shared);
  recordPlay(label(id),'finish');
  return true;
}
export function finishClassic(id:string){
  if(!isClassic(id)) return;
  for(const [slot,p] of useCampaign.getState().players.entries()) if(p.active===id){
    if(present(slot))advance(slot,id,0);
    else pauseQuest(slot);
  }
}
export function finishRace(slot:number,area:number,picks:number[]){
  const p=useCampaign.getState().players[slot];
  if(!p) return;
  if((area===-3||area===-8)&&choices(picks).length) update(slot,{[area===-3?'robot':'song']:picks.slice()});
  const id=p.active;
  if(!id) return;
  const index=p.progress[id]??0, step=byId.get(id)?.steps[index];
  if(step?.action==='race'&&step.area===area) advance(slot,id,index);
}
export function resumeClassic(){
  if(legacyPark) return;
  const id=useCampaign.getState().players.find(p=>isClassic(p.active))?.active;
  if(id==='bear'||id==='kite') {
    const story=id==='bear'?'story1':'story2';
    if(useStories.getState().active!==story) startStory(story);
  } else pauseStories();
  if(id==='chick') startChick();
  else pauseChick(true);
  if(id==='lights') startBeacon();
  else pauseBeacon(true);
}
