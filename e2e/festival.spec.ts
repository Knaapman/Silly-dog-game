import { expect, test } from '@playwright/test';
import { Game } from './game';
import { stations } from '../src/game/festival/rail';

async function park(game:Game, anchor=-1) {
  await game.open(22, {fresh:true});
  await game.page.evaluate(()=>(window as any).__silly.useSettings.getState().set({quality:'low',buddy:false}));
  await game.state("g=>g.start('kb1',false,"+anchor+")");
  await game.seconds(1);
}
async function move(game:Game,x:number,z:number,slot=0,y=.83){
  await game.teleport(slot,x,y,z);
  await game.seconds(.62);
}
const train=(g:Game)=>g.page.evaluate(()=>{
  const rail=(window as any).__silly.runtime.debugInfo.parkTrain;
  return {riders:rail.riders.map((p:any)=>p.slot),from:rail.from,to:rail.to,speed:rail.speed};
});

test('children board the new train separately, drive to the farm and hop off without moving a sibling',async({page},info)=>{
  const g=new Game(page);
  await park(g);
  await g.join('kb2');
  const village=stations[0];
  await move(g,village.x,village.z+1.6);
  expect((await train(g)).riders).toEqual([]);
  await g.tap('KeyR');
  expect((await train(g)).riders).toEqual([0]);
  await move(g,village.x,village.z+2,1);
  await g.tap('Slash');
  expect((await train(g)).riders).toEqual([0,1]);
  await g.screenshot(info.outputPath('train.png'));
  await g.hold('KeyS',3);
  expect((await train(g)).speed).toBeGreaterThan(7);
  expect((await g.player(0)).y).toBeGreaterThan(5);
  await g.hold('KeyS',2.45);
  expect(await train(g)).toMatchObject({from:1,to:2,riders:[0,1]});
  await g.hold('ArrowRight',.2); // a passenger cannot steer
  expect((await train(g)).to).toBe(2);
  await g.hold('KeyD',.18);
  expect((await train(g)).to).toBe(8);
  await g.tap('Space');
  await g.seconds(1.2);
  expect((await train(g)).riders).toEqual([1]);
  expect((await g.player(0)).launched).toBe(false);
  g.expectNoErrors();
});

test('the restored bridge has a real deck and the new chair and carousel require a call',async({page},info)=>{
  const g=new Game(page);
  await park(g);
  await move(g,-87,109);
  for (const [direction, sign] of [['KeyD',1],['KeyA',-1]] as const) {
    let high=0;
    await page.keyboard.down(direction);
    for(let i=0;i<24;i++) {
      await g.seconds(.36);
      const p=await g.player(0);
      high=Math.max(high,p.y);
      if(sign*(p.x+66.5)>19.2) break;
    }
    await page.keyboard.up(direction);
    await g.seconds(.28);
    const across=await g.player(0);
    expect(high).toBeGreaterThan(1.3);
    expect(sign*(across.x+66.5)).toBeGreaterThan(19);
    expect(across.y).toBeLessThan(1.2);
  }
  await move(g,-9,-142);
  expect((await g.player(0)).launched).toBe(false);
  await g.tap('KeyR');
  await g.seconds(5);
  const midway=await g.player(0);
  expect(midway.launched).toBe(true);
  expect(midway.y).toBeGreaterThan(4);
  await g.seconds(6.7);
  expect((await g.player(0)).launched).toBe(false);
  expect((await g.player(0)).y).toBeGreaterThan(9);
  await move(g,119,-101.67);
  expect((await g.player(0)).launched).toBe(false);
  await g.tap('KeyR');
  await g.seconds(3.2);
  expect((await g.player(0)).launched).toBe(true);
  await g.screenshot(info.outputPath('spookmolen.png'));
  await g.tap('Space');
  await g.seconds(1.2);
  expect((await g.player(0)).launched).toBe(false);
  g.expectNoErrors();
});

test('the spaceship lands automatically in the same district even with the stick held',async({page})=>{
  const g=new Game(page);
  await park(g,-2);
  await move(g,21,22);
  await g.tap('KeyR');
  await g.seconds(4);
  expect((await g.player(0)).y).toBeGreaterThan(8);
  await g.hold('KeyD',14);
  await g.seconds(1.8);
  const landed=await g.player(0);
  expect(landed.launched).toBe(false);
  expect(landed.y).toBeLessThan(2);
  expect(Math.hypot(landed.x-21,landed.z-22)).toBeLessThan(6);
  g.expectNoErrors();
});

test('the driver sees the farm fork, can change direction, and actually rides the chosen leg',async({page},info)=>{
  const g=new Game(page);
  await g.withPads();
  await g.open(22,{fresh:true});
  await page.evaluate(()=>{
    const w=window as any;
    w.__addPad(0);
    w.__silly.useSettings.getState().set({quality:'low',buddy:false});
    w.__silly.useGame.getState().start('pad0',false,-5);
  });
  // Enter from the farm (non-zero world offset). Its call button must be
  // next to the platform even in a game that did not start in the village.
  const farm=stations[1], z=farm.z-110;
  await g.seconds(1);
  await move(g,farm.x,z+1.6);
  await g.seconds(.2,true);
  const marker=await page.evaluate(()=>{
    const w=(window as any).__silly, a=w.scene.getObjectByName('Festivalacties').children[0];
    const v=a.getWorldPosition(a.position.clone());
    return {visible:a.visible,x:v.x,z:v.z};
  });
  expect(marker.visible).toBe(true);
  expect(marker.x).toBeCloseTo(farm.x);
  expect(marker.z).toBeCloseTo(z+1.65);
  await g.pad(0,3);
  await g.seconds(.3,true);
  expect(await train(g)).toMatchObject({from:1,to:2,riders:[0]});
  await g.pad(0,12); // up to the village
  expect((await train(g)).to).toBe(0);
  await g.pad(0,14); // left to the yard
  expect((await train(g)).to).toBe(2);
  const steer=(x:number)=>page.evaluate(x=>{(window as any).__pads[0].axes[0]=x;},x);
  await steer(1);
  await g.seconds(.25);
  await steer(0);
  await g.seconds(.9,true);
  expect((await train(g)).to).toBe(8);
  expect(await page.evaluate(()=>{
    const sign=(window as any).__silly.scene.getObjectByName('Treinrichting');
    return sign.visible&&sign.material.opacity>.9;
  })).toBe(true);
  await g.screenshot(info.outputPath('farm-switch.png'));
  await g.seconds(4.5);
  expect((await g.player(0)).x).toBeGreaterThan(farm.x+4);
  expect((await train(g)).speed).toBeGreaterThan(0);
  await steer(1);
  await g.seconds(4.8);
  expect(await train(g)).toMatchObject({from:8,to:7,riders:[0]});
  g.expectNoErrors();
});
