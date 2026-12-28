import { expect, test } from '@playwright/test';

// Test mode never touches storage, so this runs the normal game: what grown-ups set, the
// stars found and the photos taken must survive closing the browser.

const ready = (page: import('@playwright/test').Page) =>
  page.waitForFunction(() => (window as any).__silly?.runtime?.props.size > 50, null, { timeout: 60_000 });

test('settings, stars and photos are still there after a reload (old photos move to IndexedDB)', async ({ page }) => {
  await page.goto('/?classic=1');
  await ready(page);
  // a photo saved the old way (localStorage), from before photos moved to IndexedDB
  const tiny = await page.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 4;
    return c.toDataURL('image/jpeg');
  });
  await page.evaluate((url) => localStorage.setItem('silly-park:photos:v1', JSON.stringify([{ id: 1, at: 1, url }])), tiny);

  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useSettings.getState().set({ speed: 2, together: 0 });
    s.useProgress.getState().addStar();
    s.useStickers.getState().earn('goal');
    s.useGame.getState().start('kb1');
    s.useGame.getState().setSpecies(0, 'sheep');
    s.usePhotos.getState().request();
  });
  await page.waitForFunction(() => (window as any).__silly.usePhotos.getState().photos.length === 1, null, { timeout: 90_000 });

  await page.reload();
  await ready(page);
  await page.waitForFunction(() => (window as any).__silly.usePhotos.getState().photos.length === 2, null, { timeout: 10_000 });
  const state = await page.evaluate(() => {
    const s = (window as any).__silly;
    const set = s.useSettings.getState();
    return {
      speed: set.speed,
      together: set.together,
      stars: s.useProgress.getState().starsEver,
      stickers: s.useStickers.getState().got,
      photoIds: s.usePhotos.getState().photos.map((p: any) => p.id),
      oldKey: localStorage.getItem('silly-park:photos:v1'),
      // player one picked the sheep last time; player two never chose
      animals: (() => {
        s.useGame.getState().start('kb1');
        s.useGame.getState().join('kb2');
        return s.useGame.getState().players.map((p: any) => p.species);
      })()
    };
  });
  expect(state.speed).toBe(2);
  expect(state.together).toBe(0);
  expect(state.stars).toBe(1);
  // (the photo taken above earned the photo sticker)
  expect([...state.stickers].sort()).toEqual(['goal', 'photo']);
  expect(state.photoIds[0]).toBe(1);
  expect(state.oldKey).toBeNull();
  expect(state.animals).toEqual(['sheep', 'goat']);

  // deleting sticks too
  await page.evaluate(() => (window as any).__silly.usePhotos.getState().remove(1));
  await page.waitForTimeout(200);
  await page.reload();
  await ready(page);
  await page.waitForFunction(() => (window as any).__silly.usePhotos.getState().photos.length === 1, null, { timeout: 10_000 });
});

test('a broken save never stops the game: junk in every saved thing, and it starts and plays as new', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/?classic=1');
  await ready(page);
  // every key the game saves, filled with something it didn't write: half-written JSON, wrong types, nulls
  const keys = ['animals:v1', 'coats:v1', 'hunt:v1', 'photos:v1', 'playlog:v1', 'progress:v1', 'settings:v1', 'sled:v1', 'stickers:v1'];
  const junk = [
    '{"half',
    'null',
    '42',
    '"text"',
    '[null,{"start":5},[1,2]]',
    '{"round":"x","found":7,"starsEver":-3,"best":"far","speed":9,"quality":"max"}'
  ];
  await page.evaluate(([keys, junk]) => keys.forEach((k, i) => localStorage.setItem('silly-park:' + k, junk[i % junk.length])), [
    keys,
    junk
  ] as const);
  await page.reload();
  await ready(page);
  await page.evaluate(() => {
    const s = (window as any).__silly;
    s.useGame.getState().start('kb1');
  });
  await page.waitForTimeout(3000);
  const state = await page.evaluate(() => {
    const s = (window as any).__silly;
    s.playlog.tickPlayLog(performance.now());
    return {
      players: s.useGame.getState().players.length,
      stars: s.useProgress.getState().starsEver,
      stickers: s.useStickers.getState().got.length,
      speed: s.useSettings.getState().speed,
      quality: s.useSettings.getState().quality,
      log: JSON.parse(s.playlog.playLogFile()).sessions.length
    };
  });
  expect(state.players).toBe(1);
  expect(state.stars).toBe(0);
  expect(state.stickers).toBe(0);
  expect(state.speed).toBe(1);
  expect(state.quality).toBe('auto');
  expect(state.log).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('A pet and the furniture return after reloading the neighbourhood', async ({ page }) => {
  const play = async () => {
    await page.waitForFunction(() => !!(window as any).__silly?.scene?.getObjectByName('World De buurt'));
    await page.getByLabel('Play', { exact: true }).click();
    await page.getByTestId('animal-picker-go-0').click();
    await page.waitForFunction(
      () => !!(window as any).__silly.runtime.debugInfo.home && !!(window as any).__silly.runtime.players.get(0)?.getBody()
    );
  };
  await page.goto('/');
  await play();
  for (const [x, z, id] of [
    [-10, -12, 'pets'],
    [-11.9, -10, 'pieces']
  ] as const) {
    await page.evaluate(
      ([x, z]) => {
        const body = (window as any).__silly.runtime.players.get(0).getBody();
        body.setTranslation({ x, y: 1, z }, true);
        body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      },
      [x, z]
    );
    await page.waitForFunction(
      ([x, z]) => {
        const p = (window as any).__silly.runtime.players.get(0);
        return Math.hypot(p.position.x - x, p.position.z - z) < 1 && p.grounded;
      },
      [x, z]
    );
    await page.keyboard.press('r');
    await page.waitForFunction((id) => JSON.parse(localStorage.getItem('silly-park:home:v1') || '{}')[id]?.[0] === 1, id);
  }
  await page.reload();
  await play();
  expect(await page.evaluate(() => (window as any).__silly.runtime.debugInfo.home)).toEqual({
    stage: 0,
    pieces: [1, 0],
    pets: [1, 0, 0, 0]
  });
});

test('Stadia mapping survives reopening the game alongside HORI', async ({ page }) => {
  // The deterministic simulation disables storage, so use the real game here.
  await page.addInitScript(() => {
    const pads = ['Generic Bluetooth Controller', 'HORIPAD S'].map((id, index) => ({
      id,
      index,
      mapping: 'standard',
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 }))
    }));
    navigator.getGamepads = () => pads as unknown as Gamepad[];
  });
  const open = async () => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Play' }).click();
    await page.getByTestId('animal-picker-go-0').click();
    await page.keyboard.press('Escape');
    await page.getByTitle('Test controllers').click();
  };
  await open();
  await page.getByLabel('Indeling 1').selectOption('stadia');
  const first = page.locator('[data-pad="0"]');
  await first.getByText('Stadia instellen', { exact: true }).click();
  const press = (i: number, down: boolean) =>
    page.evaluate(
      ([i, down]) => {
        Object.assign(navigator.getGamepads()[0]!.buttons[i], { pressed: down, value: Number(down) });
      },
      [i, down] as const
    );
  for (const raw of [2, 0, 3, 1]) {
    await expect(first.getByRole('status')).toContainText('Druk op');
    await press(raw, true);
    await expect(first.getByRole('status')).toContainText('Laat de knop los');
    await press(raw, false);
  }
  await expect(first.getByRole('status')).toBeHidden();
  await open();
  await expect(page.getByLabel('Indeling 1')).toHaveValue('stadia');
  await expect(page.locator('[data-pad="1"] [data-layout=switch]')).toContainText('A rechts');
  await press(2, true);
  await expect(first.locator('[data-button="0"]')).toHaveAttribute('data-lit', 'true');
});

test('the club and an unfinished family story survive reopening and clear with the album', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('silly-park:play:club:v1', JSON.stringify({
      theme: 2, cabinet: ['story1', 'bear'], spots: ['bear', null, 'story1']
    }));
    localStorage.setItem('silly-park:stories:v1', JSON.stringify({
      story1: { stage: 3, mask: 0 }, story2: { stage: 1, mask: 5 }, active: 'story2'
    }));
    localStorage.setItem('silly-park:parkfeest:v1', JSON.stringify({
      done: ['post','cart','vet','lambs','harvest','tractor','boat','dive','castle','bear','crane','robot','truck','zip','cave','owl'],
      players: [{active:'kite',earned:['post','bear']}]
    }));
  });
  await page.reload();
  await page.waitForFunction(() => !!(window as any).__silly?.useClub);
  const saved = await page.evaluate(() => (window as any).__silly.useClub.getState());
  expect(saved.spots.slice(0, 3)).toEqual(['bear', null, 'story1']);
  expect(saved.theme).toBe(2);
  await page.evaluate(() => (window as any).__silly.useGame.getState().start('kb1', false, -1));
  await page.waitForFunction(() => (window as any).__silly?.scene?.getObjectByName('Samen op avontuur')?.userData.mask === 5);
  const cleared = await page.evaluate(() => {
    const game = (window as any).__silly;
    game.useBook.getState().reset();
    return [game.useClub.getState().cabinet, localStorage.getItem('silly-park:play:club:v1'), localStorage.getItem('silly-park:stories:v1'),
      game.useCampaign.getState().chapter, localStorage.getItem('silly-park:parkfeest:v1')];
  });
  expect(cleared).toEqual([[], null, null, 1, null]);
});

test('a saved colour garden and its grown companion return after reopening the park', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => !!(window as any).__silly?.useGame);
  await page.evaluate(() => {
    localStorage.setItem(
      'silly-park:play:garden:v1:0',
      JSON.stringify({ active: 0, residents: [{ color: '#f099ee', hat: 2, fed: 3 }], plots: [1, 6, 10] })
    );
  });
  await page.reload();
  await page.waitForFunction(() => !!(window as any).__silly?.useGame);
  await page.evaluate(() => (window as any).__silly.useGame.getState().start('kb1', false, -1));
  await page.waitForFunction(() => (window as any).__silly?.scene?.getObjectByName('Babydino')?.userData.fed === 3, null, {
    timeout: 60000
  });
  const h = await page.evaluate(() => (window as any).__silly.runtime.debugInfo.gardens.getState().homes);
  expect(h[0].plots.slice(0, 3)).toEqual([1, 6, 10]);
  expect(h[1].residents).toHaveLength(0);
});
