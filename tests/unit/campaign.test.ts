import { describe,it,expect,afterEach,vi } from 'vitest';
import { activities, chapters, finales, label } from '../../src/game/campaign/catalog';
import { advance, available, canEnter, canFastTravel, districts, finishClassic, finishRace, localQuests, noteVisit, pauseQuest, resetCampaign, restoreCampaign, startQuest, trackParticipants, useCampaign } from '../../src/game/campaign/state';
import { resetStories } from '../../src/game/quests/StoryProgress';
import { resetChick } from '../../src/game/quests/ChickProgress';
import { resetBeacon } from '../../src/game/quests/BeaconProgress';
import { labels } from '../../src/game/playStatsSchema';
vi.mock('../../src/game/storage',()=>({loadJson:vi.fn(),saveJson:vi.fn(),removeKey:vi.fn()}));
afterEach(()=>{trackParticipants(()=>true);resetCampaign();resetStories();resetChick();resetBeacon();});
const get=useCampaign.getState;
function finish(id:string,slot=0){
  expect(startQuest(slot,id)).toBe(true);
  for(const [i] of activities.find(q=>q.id===id)!.steps.entries()){
    expect(advance(slot,id,i)).toBe(true);
    expect(advance(slot,id,i)).toBe(false);
  }
}
describe('Het Grote Parkfeest',()=>{
  it('only offers reachable steps, even with no photos, no weather events and one player',()=>{
    expect(new Set(activities.map(q=>q.id)).size).toBe(57);
    expect(activities.every(q=>labels.has(label(q.id)))).toBe(true);
    expect(activities.filter(q=>q.kind==='extra').every(q=>q.steps.length===9)).toBe(true);
    expect(startQuest(0,'chick')).toBe(false);
    for(const [i,areas] of chapters.entries()){
      expect(get().chapter).toBe(i+1);
      expect(available(finales[i])).toBe(false);
      for(const q of activities.filter(q=>available(q.id))) expect(q.steps.every(step=>canEnter(step.area))).toBe(true);
      for(const area of areas)for(const q of localQuests.get(area)!.slice(0,3))finish(q.id);
      expect(available(finales[i])).toBe(true);
      finish(finales[i]);
      expect(restoreCampaign(get())).toEqual(get());
    }
    expect(get().chapter).toBe(6);
    expect(activities.every(q=>available(q.id))).toBe(true);
    expect(get().done).toHaveLength(32);
    for(const q of activities) if(!get().done.includes(q.id))finish(q.id);
    expect(get().done).toHaveLength(57);
    expect(get().rail).toBe(9);
    expect(restoreCampaign(get())).toEqual(get());
  });
  it('accepts each of ten distinct triples per area, ignores repeat wins and shares doors across four slots',()=>{
    for(const [i,areas] of chapters.entries()){
      for(const area of areas){
        const ids=localQuests.get(area)!.map(q=>q.id);
        expect(ids.length).toBe(5);
        for(let mask=0;mask<32;mask++){
          const done=activities.filter(q=>q.area!==area||q.kind!=='local').map(q=>q.id);
          const picked=ids.filter((_,bit)=>mask&(1<<bit));
          const result=restoreCampaign({done:[...done,...picked,...picked]});
          expect(result.chapter).toBe(picked.length>=3?6:i+1);
        }
      }
    }
    for(let i=0;i<4;i++) finish('post',i);
    expect(get().done).toEqual(['post']);
    expect(get().players.every(p=>p.earned.includes('post'))).toBe(true);
  });
  it('protects all 81 origin/destination pairs, including before the first visit',()=>{
    for(let i=1;i<=6;i++){
      const before=activities.filter(q=>q.kind==='local'||finales.indexOf(q.id)>=0&&finales.indexOf(q.id)<i-1).map(q=>q.id);
      useCampaign.setState(restoreCampaign({done:before}));
      const open=chapters.slice(0,i).flat();
      expect(districts.filter(canEnter)).toEqual(open);
      expect(districts.filter(canFastTravel)).toEqual([-1]);
      for(const a of districts) noteVisit(a);
      for(const a of districts)for(const b of districts)expect(canEnter(a)&&canFastTravel(b)).toBe(open.includes(a)&&open.includes(b));
    }
  });
  it('keeps individual checkpoints, resumes paused stages and prevents stale rewards',()=>{
    expect(startQuest(0,'post')).toBe(true);
    expect(startQuest(1,'cart')).toBe(true);
    expect(advance(0,'post',0)).toBe(true);
    pauseQuest(0);
    expect(advance(0,'post',1)).toBe(false);
    expect(get().players[1].active).toBe('cart');
    useCampaign.setState(restoreCampaign(JSON.parse(JSON.stringify(get()))));
    startQuest(0,'post');
    expect(get().players[0].progress.post).toBe(1);
    expect(advance(0,'post',2)).toBe(false);
    expect(advance(0,'post',1)).toBe(true);
    expect(advance(0,'post',2)).toBe(true);
    expect(get().players[1].earned).toEqual([]);
  });
  it('gives both participants credit once, without finishing a third player’s unrelated activity',()=>{
    for(const a of chapters[0]) for(const q of localQuests.get(a)!.slice(0,3)) finish(q.id);
    startQuest(2,'vet');
    startQuest(0,'bear');startQuest(1,'bear');
    finishClassic('bear');finishClassic('bear');
    expect(get().chapter).toBe(2);
    expect(get().players[1].earned).toEqual(['bear']);
    expect(get().players[2].active).toBe('vet');
    expect(get().done.filter(id=>id==='bear')).toHaveLength(1);
    startQuest(2,'bear');finishClassic('bear');
    expect(get().chapter).toBe(2);
    expect(get().players[2].earned).toEqual(['bear']);
  });
  it('does not let an asleep sibling block a finale or receive credit for missing it',()=>{
    useCampaign.setState(restoreCampaign({done:activities.map(q=>q.id)}));
    startQuest(3,'bear');
    expect(startQuest(0,'kite')).toBe(false);
    trackParticipants(slot=>slot!==3);
    expect(startQuest(0,'kite')).toBe(true);
    expect(get().players[3].active).toBeNull();
    startQuest(3,'kite');
    finishClassic('kite');
    expect(get().players[0].earned).toEqual(['kite']);
    expect(get().players[3].earned).toEqual([]);
    expect(get().players[3].active).toBeNull();
  });
  it('stores the eight choices independently and only advances the matching race',()=>{
    useCampaign.setState(restoreCampaign({done:activities.map(q=>q.id)}));
    startQuest(1,'concert');advance(1,'concert',0);
    const picks=[0,1,1,0,1,0,1,0];
    finishRace(1,-3,picks);
    expect(get().players[1].progress.concert).toBe(1);
    finishRace(1,-8,picks.slice().reverse());
    const p=restoreCampaign(get()).players[1];
    expect(p.progress.concert).toBe(2);
    expect(p.robot).toEqual(picks);
    expect(p.song).toEqual(picks.slice().reverse());
    expect(get().players[0].song).toEqual([]);
  });
  it('recovers malformed progress without allowing locked zones or erasing valid projects',()=>{
    const data={chapter:6,visited:[-2,999,-7],done:['post','post','feast','bad'],players:[{active:'train',earned:['post','bad'],progress:{post:-1,train:5},robot:[2]}]};
    expect(restoreCampaign(data as any)).toMatchObject({chapter:1,visited:[-1,-7],done:['post'],rail:0});
    expect(restoreCampaign(data as any).players[0]).toEqual({active:null,progress:{},earned:['post'],robot:[],song:[]});
  });
});
