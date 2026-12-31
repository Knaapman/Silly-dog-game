import { expect, test, type Locator } from '@playwright/test';
import { Game } from './game';

async function inside(child: Locator, parent: Locator) {
  await expect(child).toBeVisible();
  const a = (await child.boundingBox())!, b = (await parent.boundingBox())!;
  expect(a.x).toBeGreaterThanOrEqual(b.x - 1);
  expect(a.y).toBeGreaterThanOrEqual(b.y - 1);
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 1);
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 1);
}

test('Snow mountain and Dino valley keep their own portraits, discoveries and animal choices', async ({page}) => {
  const g = new Game(page);
  await page.setViewportSize({width:1280, height:720});
  await g.open(3, { fresh:true });
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useSettings.getState().set({ quality:'low', buddy:false, split:true });
    s.useGame.getState().start('kb1',false,-1);
  });
  await g.seconds(1);
  await g.join('kb2');
  await g.teleport(0,0,1,-123);
  await g.teleport(1,-126,1,3);
  await g.seconds(1.6,true);
  const snow = page.getByTestId('play-pane-0');
  const dino = page.getByTestId('play-pane-1');
  for (const [slot, pane] of [snow, dino].entries()) {
    await inside(pane.getByTestId('player-badge-'+slot), pane);
    await inside(pane.getByTestId('rejoin-'+slot), pane);
    await expect(pane.locator('.player-row button')).toHaveCount(1);
  }
  for (const owner of [1, null]) {
    await page.evaluate(owner => (window as any).__silly.useBook.setState({owner,target:'dino',last:null}), owner);
    await expect(dino.locator('.discovery-toast')).toContainText('dinosaurus');
    await inside(dino.locator('.discovery-toast'), dino);
    await expect(snow.locator('.discovery-toast')).toHaveCount(0);
  }
  await dino.getByTestId('player-badge-1').click();
  await inside(page.getByTestId('animal-picker-go-1'), dino);
  await inside(page.getByTestId('profile-1'), dino);
  await expect(snow.getByTestId('player-badge-0')).toBeVisible();
  await page.getByTestId('animal-picker-go-1').click();
  await expect(page.getByTestId('pick-pane-1')).toHaveCount(0);
  g.expectNoErrors();
});
