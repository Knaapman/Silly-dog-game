import { expect,test } from '@playwright/test';
import { Game } from './game';

async function park(g:Game, area:number) {
  await g.page.goto('/?test=1&fixture=complete');
  await g.page.waitForFunction(()=>!!(window as any).__silly?.world && typeof (window as any).__silly?.step === 'function');
  await g.page.evaluate(()=>(window as any).__silly.useSettings.getState().set({quality:'low',buddy:false}));
  await g.state("g=>g.start('kb1',false," + area + ")");
  await g.seconds(1.3);
}
// Put the family at a saved checkpoint. Only the normal ride and input code
// can move the quest forward from there.
async function resume(g:Game,id:string,at?:number) {
  const index = await g.page.evaluate(({id,at})=>{
    const app=(window as any).__silly;
    const q=app.activities.find((q:any)=>q.id===id);
    const index=at??q.steps.findIndex((s:any)=>s.action==='ride');
    const players=app.useCampaign.getState().players.slice();
    players[0]={...players[0],active:id,progress:{[id]:index}};
    app.useCampaign.setState({players});
    return index;
  },{id,at});
  expect(index).toBeGreaterThan(0);
  return index;
}
async function task(g:Game) {
  return g.page.evaluate(()=>{
    const p=(window as any).__silly.useCampaign.getState().players[0];
    return p.active ? p.active + '/' + p.progress[p.active] : 'finished';
  });
}
async function stand(g:Game,x:number,z:number,y=.75) {
  await g.teleport(0,x,y,z);
  await g.seconds(.49);
}

test('mail delivery, outfits, cars and pool all work before the first mission', async({page},info)=>{
  const g=new Game(page);
  await page.goto('/?test=1');
  await page.waitForFunction(()=>!!(window as any).__silly?.world && typeof (window as any).__silly?.step==='function');
  await page.evaluate(()=>(window as any).__silly.useSettings.getState().set({quality:'low',buddy:false}));
  await g.state("g=>g.start('kb1',false,-1)");
  await g.seconds(1.3);
  await stand(g,5,14.4);
  const post=()=>page.evaluate(()=>{
    const scene=(window as any).__silly.scene;
    return { x:scene.getObjectByName('Postbode Pluis').position.x, flag:!!scene.getObjectByName('Feestlijn') };
  });
  expect((await post()).flag).toBe(false);
  await g.screenshot(info.outputPath('pluis.png'));
  await stand(g,9,34);
  await g.tap('KeyR');
  await g.seconds(.2);
  const route=()=>page.evaluate(()=>(window as any).__silly.scene.getObjectByName('Postroute').children[0].visible);
  expect(await route()).toBe(true);
  await stand(g,-14,21);
  await g.tap('KeyR');
  await g.seconds(.2);
  expect(await route()).toBe(false);
  await stand(g,-6.67,-32.62);
  await g.hold('KeyW',.94);
  expect((await g.player()).z).toBeLessThan(-37);
  await stand(g,-10,-41.66);
  await g.tap('KeyR');
  await g.seconds(.5);
  expect(await page.evaluate(()=>!!(window as any).__silly.scene.getObjectByName('Parkkostuum'))).toBe(true);
  await stand(g,-11.91,-39.94);
  const model=()=>page.evaluate(()=>(window as any).__silly.scene.getObjectByName('Tuinkamer 1').getObjectByName('Garageauto').geometry.attributes.position.count);
  const cars=[await model()];
  for(let i=0;i<2;i++) {
    await g.tap('KeyR');
    await g.seconds(.2);
    cars.push(await model());
  }
  expect(new Set(cars).size).toBe(3);
  await stand(g,-13.63,-38.43);
  await g.tap('KeyR');
  await g.seconds(.45);
  const wheels=()=>page.evaluate(()=>(window as any).__silly.scene.getObjectByName('avatar-0').getObjectByName('Trapauto').visible);
  expect(await wheels()).toBe(true);
  await g.screenshot(info.outputPath('home.png'));
  await g.tap('Space');
  await g.seconds(.4);
  expect(await wheels()).toBe(false);
  await stand(g,-6.37,-39.43);
  await g.tap('KeyR');
  expect(await g.maxY(0,1)).toBeGreaterThan(2);
  const profile=await page.evaluate(()=>(window as any).__silly.useCampaign.getState().players[0]);
  expect(profile.earned).toEqual([]);
  expect(profile.active).toBeFalsy();
  // Pluis still celebrates the optional mission separately.
  await page.evaluate(()=>(window as any).__silly.useCampaign.setState({done:['post']}));
  await stand(g,9,36);
  expect(await post()).toMatchObject({flag:true});
  expect((await post()).x).toBeGreaterThan(10);
  await g.screenshot(info.outputPath('dispatch.png'));
  g.expectNoErrors();
});

test('a zipline takes one child down to the bell and a jump leaves it early',async({page})=>{
  const g=new Game(page);
  await park(g,-9);
  await resume(g,'zip',2);
  await stand(g,-13,-18,6.81);
  await g.seconds(1.5);
  expect((await g.player()).launched).toBe(true);
  await g.tap('Space');
  await g.seconds(.65);
  expect((await g.player()).launched).toBe(false);
  await stand(g,-13,-18,6.81);
  await g.seconds(5.4);
  const p=await g.player();
  expect(Math.hypot(p.x+38,p.z-9)).toBeLessThan(2);
  expect(p.launched).toBe(false);
  await g.tap('KeyR');
  expect(await task(g)).toBe('finished');
  await stand(g,-26,35.6);
  await g.hold('KeyW',1.45);
  expect((await g.player()).y).toBeGreaterThan(4);
  g.expectNoErrors();
});

test('the red ferry actually docks and swimming ends at the edge of the reef',async({page})=>{
  const g=new Game(page);
  await park(g,-7);
  await stand(g,21,-33);
  const swimming=()=>page.evaluate(()=>(window as any).__silly.runtime.players.get(0).swimming);
  expect(await swimming()).toBe(true);
  await stand(g,10,-29);
  expect(await swimming()).toBe(false);
  await resume(g,'boat');
  await stand(g,-21,9);
  expect(await task(g)).toBe('boat/1');
  await g.seconds(6.7);
  expect(await task(g)).toBe('boat/2');
  g.expectNoErrors();
});

test('chairlift and sled arrive at their destination before the quest advances',async({page})=>{
  const g=new Game(page);
  await park(g,-6);
  await resume(g,'lift');
  await stand(g,26,-10);
  await g.seconds(8);
  expect(await task(g)).toBe('finished');
  await g.seconds(1.2);
  await resume(g,'sled');
  await stand(g,7,-1);
  await g.seconds(10);
  expect(await task(g)).toBe('sled/2');
  g.expectNoErrors();
});

test('a coaster lap, a real claw win and steering a bumper car advance separate tasks',async({page})=>{
  const g=new Game(page);
  await park(g,-8);
  await resume(g,'coaster');
  await stand(g,25,-6.1);
  expect(await task(g)).toBe('coaster/3');
  await g.seconds(18.5);
  expect(await task(g)).toBe('finished');
  await resume(g,'claw');
  await stand(g,-40,-7.94);
  for(let i=0;i<3 && (await task(g))==='claw/1';i++) {
    await g.tap('KeyR');
    await g.seconds(2);
  }
  expect(await task(g)).toBe('claw/2');
  await resume(g,'bumper');
  await stand(g,-13.22,-23);
  await g.hold('KeyW',1.3);
  expect(await task(g)).toBe('finished');
  g.expectNoErrors();
});

test('fire engine requires a real spray, the cart requires driving',async({page})=>{
  const g=new Game(page);
  await park(g,-1);
  await resume(g,'fire');
  await stand(g,16,9);
  expect(await task(g)).toBe('fire/2');
  await g.tap('KeyR');
  expect(await task(g)).toBe('fire/3');
  await g.tap('Space');
  await g.seconds(1.4);
  await resume(g,'cart');
  await stand(g,6,-3);
  expect(await task(g)).toBe('cart/2');
  await g.hold('KeyS',1.2);
  expect(await task(g)).toBe('cart/3');
  g.expectNoErrors();
});

for(const [id,area,x,z,index] of [['tractor',-5,4,1,2],['truck',-3,5,0,1]] as const) {
  test('drive the ' + id + ' instead of simply standing next to it',async({page})=>{
    const g=new Game(page);
    await park(g,area);
    await resume(g,id);
    await stand(g,x,z);
    expect(await task(g)).toBe(id+'/'+index);
    await g.hold('KeyS',1.5);
    expect(await task(g)).toBe(id+'/'+(index+1));
    g.expectNoErrors();
  });
}
