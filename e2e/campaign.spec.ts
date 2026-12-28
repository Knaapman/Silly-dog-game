import {test,expect} from '@playwright/test';
import {Game} from './game';
import {byId, chapters, finales} from '../src/game/campaign/catalog';
import {zone} from '../src/game/worldspace';

async function village(g:Game) {
  await g.open(3,{fresh:true});
  await g.page.evaluate(()=>(window as any).__silly.useSettings.getState().set({quality:'low',buddy:false}));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1);
}
async function stand(g:Game,x:number,z:number,slot=0){
  await g.teleport(slot,x,.65,z);
  await g.seconds(.36);
}
const read=(g:Game)=>g.page.evaluate(()=>(window as any).__silly.useCampaign.getState());
const target=(g:Game)=>g.page.evaluate(()=>(window as any).__silly.scene.getObjectByName('Parkfeest 0').userData);

test('a fresh park offers a real letter, three aligned blocks and a delivery, only after a deliberate call',async({page},info)=>{
  const g=new Game(page);
  await village(g);
  expect((await read(g)).chapter).toBe(1);
  await stand(g,5,13);
  await g.screenshot(info.outputPath('letter.png'));
  expect((await target(g)).id).toBe('post');
  await g.tap('Space');await g.seconds(.9);
  expect((await read(g)).players[0].active).toBeNull();
  await g.tap('KeyR');
  expect((await read(g)).players[0].active).toBe('post');
  await g.tap('KeyR');
  expect((await read(g)).players[0].progress.post).toBe(1);
  await stand(g,9,34);
  await g.screenshot(info.outputPath('building.png'));
  for(let i=0;i<30&&(await read(g)).players[0].progress.post===1;i++){
    if((await target(g)).ready)await g.tap('KeyR');
    await g.seconds(.24);
  }
  expect((await read(g)).players[0].progress.post).toBe(2);
  await stand(g,-9,34);
  await g.tap('KeyR');
  expect((await read(g)).done).toEqual(['post']);
  await g.seconds(.4,true);
  await expect(page.getByTestId('parkquest-0')).toContainText('Goed gedaan');
  g.expectNoErrors();
});

test('two separate tasks and a paused checkpoint survive switching the active adventure',async({page})=>{
  const g=new Game(page);await village(g);await g.join('kb2');
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await page.locator('[data-activity=post]').click();
  await stand(g,5,13);
  await g.tap('KeyR');
  await stand(g,-14,12,1);
  await g.tap('Slash');
  const kids=(await read(g)).players;
  expect(kids[0].progress.post).toBe(1);
  expect(kids[1].active).toBe('cart');
  await page.keyboard.press('v');
  await page.locator('[data-place=quests]').click();
  await page.locator('[data-activity=post]').click();
  await g.seconds(.2);
  expect((await read(g)).players[0]).toMatchObject({active:null,progress:{post:1}});
  expect((await read(g)).players[1].active).toBe('cart');
  g.expectNoErrors();
});

test('the first finale really opens two new districts and no other chapter',async({page})=>{
  const g=new Game(page);await village(g);
  const started=await page.evaluate(()=>{
    const api=(window as any).__silly;
    const early=api.startQuest(0,'bear');
    api.useCampaign.setState({done:['post','cart','vet','lambs','harvest','tractor','boat','dive','castle']});
    return [early,api.startQuest(0,'bear')];
  });
  expect(started).toEqual([false,true]);
  await stand(g,-8.5,21);await g.tap('KeyR');
  for(const [x,z] of [[-9,14],[-5,17],[-1,14]]){
    await stand(g,x,z+110);
    await g.tap('Space');
    await g.seconds(.25);
  }
  await stand(g,-8.5,21);await g.tap('KeyR');await g.seconds(.25);
  expect((await read(g)).chapter).toBe(2);
  expect(await page.evaluate(()=>['zip','robot','sled','lights'].map(id=>(window as any).__silly.startQuest(0,id)))).toEqual([true,true,false,false]);
  g.expectNoErrors();
});

test('children light the stage, play music and fire the last rocket to reach the seven adventures', async({page},info)=>{
  const g=new Game(page);await village(g);
  await page.evaluate(()=>{
    const api=(window as any).__silly;
    api.useCampaign.setState({chapter:5,done:api.activities.filter((q:any)=>q.kind!=='extra'&&q.id!=='feast').map((q:any)=>q.id)});
    api.startQuest(0,'feast');
    const players=api.useCampaign.getState().players.slice();
    players[0]={...players[0],progress:{feast:2}};
    api.useCampaign.setState({players});
  });
  for (const x of [-38,-34,-30]){await stand(g,x,19);await g.tap('KeyR');await g.seconds(.2);}
  await g.screenshot(info.outputPath('parkfeest.png'));
  expect((await read(g)).chapter).toBe(6);
  expect(await page.evaluate(()=> (window as any).__silly.startQuest(0,'train'))).toBe(true);
  g.expectNoErrors();
});

test('one child accepts and plays all five finales in order, starting at each invitation',async({page})=>{
  const g=new Game(page);
  await village(g);
  async function visit(area:number,x:number,z:number,y=.95,wait=.6) {
    await g.teleport(0,zone(area).x+x,y,zone(area).z+z);
    await g.seconds(wait);
  }
  async function call() {
    await g.tap('KeyR');
    await g.seconds(.25);
  }
  for(const [i,areas] of chapters.entries()){
    // Supply just this chapter's prerequisite stars. Enter each finale on foot
    // and use the actual inputs, including the double jump in the chick quest.
    await page.evaluate(areas=>{
      const api=(window as any).__silly, s=api.useCampaign.getState();
      const stars=areas.flatMap(a=>api.activities.filter((q:any)=>q.kind==='local'&&q.area===a).slice(0,3).map((q:any)=>q.id));
      api.useCampaign.setState({done:[...s.done,...stars]});
    },areas);
    const id=finales[i],spot=byId.get(id)!.steps[0];
    await visit(spot.area,0,0);
    await visit(spot.area,spot.x,spot.z,1,3.3);
    await call();
    expect((await read(g)).players[0].active).toBe(id);
    if(id==='bear'){
      await call();
      for (const [x,z] of [[-9,14],[-5,17],[-1,14]]){
        await visit(-5,x,z);await g.tap('Space');await g.seconds(.35);
      }
      await visit(-1,-8.5,21);await call();
    }else if(id==='kite'){
      await visit(-3,4,16);await g.tap('KeyQ');await g.seconds(.25);
      for(const [x,z] of [[9,10],[13,14],[17,10]])await visit(-9,x,z);
      for(const x of [4,9,14])await visit(-7,x,18);
      await g.tap('Space');await g.seconds(.6);
    }else if(id==='chick'){
      await visit(-1,0,20);await g.tap('Space');await g.seconds(.62);
      await visit(-1,0,-21);await g.tap('Space');await g.seconds(.28);
      await g.tap('Space');await g.seconds(.48);
      await visit(-6,0,0);await visit(-6,30,-43,11);await call();
      await visit(-1,0,20);await g.tap('Space');await g.seconds(.62);
      await visit(-5,-7,-7);
    }else if(id==='lights'){
      for (const [a,x,y,z] of [[-7,40.5,6.8,-22.67],[-8,-27,3.7,17],[-4,30,7.65,-31.9]]){
        await visit(a,0,0);await visit(a,x,z,y+.4);await call();
      }
    }else if(id==='feast'){
      for(let j=0;j<14&&!(await read(g)).players[0].progress.feast;j++){
        const {x,z}=await target(g);
        await g.teleport(0,x,1,z);await g.seconds(.52);
      }
      await visit(-2,9,-7);
      for(let j=0;j<26&&(await read(g)).players[0].progress.feast===1;j++){
        if((await target(g)).ready)await call();
        await g.seconds(.24);
      }
      for(const x of [-38,-34,-30]){await visit(-1,x,19);await call();}
    }
    const s=await read(g);
    expect(s.chapter,id).toBe(i+2);
    expect(s.done).toContain(id);
    g.expectNoErrors();
  }
});

test('four children can keep separate routes across several split-screen reunions',async({page})=>{
  test.setTimeout(300000);
  const g=new Game(page);
  await g.withPads();
  await village(g);
  await g.join('kb2');
  await page.evaluate(()=>{
    const w=window as any;
    w.__addPad(0,'standard','Xbox Pad');
    w.__addPad(1,'','HORIPAD S (Vendor: 0f0d Product: 00c1)');
  });
  await g.pad(0,0);
  await g.pad(1,2);
  await g.seconds(1.2);
  const objectives=['post','boat','tractor','vet'];
  const slots=await page.evaluate(ids=>{
    const a=(window as any).__silly;
    for(const kid of a.useGame.getState().players) {
      if(kid.picking)a.useGame.getState().setPicking(kid.slot,false);
      a.startQuest(kid.slot,ids[kid.slot]);
    }
    return a.useGame.getState().players.length;
  },objectives);
  expect(slots).toBe(4);
  const seconds=Number(process.env.PARK_SOAK_SECONDS||18);
  for(let n=0;n<seconds;n+=3){
    const apart=n%6===0;
    for(const [slot,[x,z]] of [[3,11],[120,2],[8,117],[-14,12]].entries())
      await g.teleport(slot,apart?x:slot*1.6,.8,apart?z:4);
    await g.seconds(.5);
    await g.seconds(2.5,n%12===0);
  }
  expect((await read(g)).players.map((p:any)=>p.active)).toEqual(objectives);
  expect(await page.evaluate(()=>(window as any).__silly.faults.count)).toBe(0);
  g.expectNoErrors();
});
