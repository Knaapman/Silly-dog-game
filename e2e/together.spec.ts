import {test, expect} from '@playwright/test';
import { Game } from './game';
test('Two controllers choose colours, own their photos independently and can each travel',async({page})=>{
 const game=new Game(page);
 await game.withPads();await game.open();
 await page.evaluate(()=>(window as any).__addPad(0,'','HORIPAD S'));
 await game.pad(0,2);await game.seconds(1.2);
 await game.pad(0,4);await game.seconds(.62);
 await expect(page.getByTestId('animal-picker-1')).toBeVisible();
 await game.pad(0,2);
 await page.evaluate(()=>(window as any).__addPad(1,'standard','Xbox'));
 await game.pad(1,0);await game.seconds(.74);
 await game.pad(1,0);await game.seconds(.46);
 expect(await game.state('g=>g.players.map(p=>[p.source,p.slot,p.picking])')).toEqual([['pad1',0,false],['pad0',1,false]]);
 await game.teleport(0,-12,1,16);await game.seconds(.68);
 await game.pad(0,12);
 await expect(page.locator('[data-owner=all]')).toHaveAttribute('aria-pressed','true');
 await game.pad(0,3);await game.pad(0,3);
 await expect(page.locator('[data-owner="1"]')).toHaveAttribute('aria-pressed','true');
 await game.pad(0,1);
 await game.teleport(1,-13,1,16);
 await game.seconds(.75);
 const books=await page.evaluate(()=>(window as any).__silly.useBook.getState().personal);
 expect(books[0]).toContain('ducks');expect(books[1]).toContain('ducks');
 await game.pad(1,6);await game.pad(1,3);await game.pad(1,15);await game.pad(1,0);await game.seconds(.85);
 expect(await page.evaluate(()=>(window as any).__silly.useJourney.getState().island)).toBe(-3);
 await game.pad(0,6);await game.pad(0,3);await game.pad(0,2);await game.seconds(.6);
 expect(await page.evaluate(()=>(window as any).__silly.useJourney.getState().island)).toBe(-1);
 game.expectNoErrors();
});
test('Every world loads from the picture map and a child can return from each',async({page})=>{
 const game=new Game(page);
 await game.open();await page.getByLabel('Play',{exact:true}).click();
 await game.seconds(1);await page.getByTestId('animal-picker-go-0').click();
 for(const [place,id] of Object.entries({yard:-3,dino:-4,farm:-5,winter:-6,beach:-7,carnival:-8})){
  await page.keyboard.press('v');
  if(place==='carnival') await page.locator('[data-place=quests]').click();
  await page.locator('[data-place='+place+']').click();
  await game.seconds(1.3,true);
  expect(await page.evaluate(()=>(window as any).__silly.useJourney.getState().island)).toBe(id);
  expect((await game.player(0)).y).toBeGreaterThan(0);
  if(place==='carnival'){await game.teleport(0,-14,1,-10.65);await game.seconds(.55);expect((await game.player(0)).belly).toBeGreaterThan(0);}
  if(place==='yard'){
   await page.keyboard.press('v');await page.locator('[data-place=home]').click();
  }else{
   await game.teleport(0,0,1,16);await game.seconds(.5);await game.tap('KeyR');await game.seconds(.15);expect(await page.evaluate(()=>(window as any).__silly.useJourney.getState().island)).toBe(id);await game.hold('KeyR',.7);
  }
  await game.seconds(.5);
  expect(await page.evaluate(()=>(window as any).__silly.useJourney.getState().island)).toBe(-1);
 }
 game.expectNoErrors();
});
