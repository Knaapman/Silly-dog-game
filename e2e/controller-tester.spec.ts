import { expect, test } from '@playwright/test';
import { Game } from './game';

test('controller tester: shows what a HORIPAD sends and what the game makes of it', async ({ page }) => {
  const game = new Game(page);
  await game.withPads();
  await game.open();
  await game.start();
  await page.evaluate(() => (window as any).__addPad(0, '', 'HORIPAD S (Vendor: 0f0d Product: 00c1)'));
  await page.keyboard.press('Escape');
  await page.getByTitle('Test controllers').click();
  const tester = page.getByTestId('controller-tester');
  await expect(tester).toBeVisible();
  const pad = tester.locator('[data-pad="0"]');
  await expect(pad).toContainText('HORI / Switch');
  await expect(pad.locator('[data-button="4"]')).toHaveAttribute('title', /L: Maatje/);
  await expect(pad.locator('[data-button="6"]')).toHaveAttribute('title', /ZL: .*kaart.*vriendje/);

  const press = (b: number, down: boolean) => page.evaluate(([b, down]) => (window as any).__press(0, b, down), [b, down] as const);
  // DirectInput button 1 is the bottom button (B / back)
  await press(1, true);
  await expect(pad.locator('[data-button="0"]')).toHaveAttribute('data-lit', 'true');
  await expect(pad.locator('[data-raw-button="1"]')).toHaveAttribute('data-lit', 'true');
  await press(1, false);
  await expect(pad.locator('[data-button="0"]')).toHaveAttribute('data-lit', 'false');
  // Capture (DirectInput 13) is the camera button (standard 17)
  await press(13, true);
  await expect(pad.locator('[data-button="17"]')).toHaveAttribute('data-lit', 'true');
  await page.screenshot({ path: 'test-results/controller-tester.png' });
  await press(13, false);

  // Esc leaves the tester but keeps the menu open
  await page.keyboard.press('Escape');
  await expect(tester).toBeHidden();
  await expect(page.getByTestId('grown-up-menu')).toBeVisible();

  // so does holding the bottom button (DirectInput 1), which doesn't close the menu
  await page.getByTitle('Test controllers').click();
  await expect(tester).toBeVisible();
  await press(1, true);
  await expect(tester).toBeHidden({ timeout: 5000 });
  await press(1, false);
  await game.seconds(0.2);
  await expect(page.getByTestId('grown-up-menu')).toBeVisible();
  game.expectNoErrors();
});

test('Switch A is on the right in the picker and atlas, Xbox A stays at the bottom', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    (window as any).__addPad(0, '', 'HORIPAD S');
    (window as any).__addPad(1, 'standard', 'Xbox');
  });
  await g.pad(0, 2);
  await g.seconds(1);
  await expect(page.getByTestId('animal-picker-go-0')).toHaveText('A');
  await g.pad(0, 2);
  await g.seconds(0.5);
  await g.pad(0, 6);
  await expect(page.locator('[data-confirm]')).toHaveAttribute('data-confirm', 'A');
  await expect(page.locator('.atlas-close')).toHaveText('B');
  await g.pad(0, 1);
  await g.seconds(0.3);
  await page.keyboard.press('Escape');
  await page.getByTitle('Test controllers').click();
  for (const [i, letters] of ['BAYX', 'ABXY'].entries()) {
    for (const [b, key] of [...letters].entries())
      await expect(page.locator('[data-pad="' + i + '"] [data-button="' + b + '"] [data-letter]')).toHaveText(key);
  }
  await page.getByLabel('Indeling 2').selectOption('switch');
  await expect(page.locator('[data-pad="1"] [data-button="0"] [data-letter]')).toHaveText('B');
  g.expectNoErrors();
});

test('two HORI pads behind the same Xbox adapter learn the physical buttons, including unusual raw indices', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  await g.open();
  await page.evaluate(() => {
    for (const port of [0, 1]) (window as any).__addPad(port, 'standard', 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
  });
  await g.pad(0, 0);
  await g.seconds(1);
  await page.keyboard.press('Escape');
  await page.getByTitle('Test controllers').click();
  const first = page.locator('[data-pad="0"]');
  await first.getByText('HORI instellen', { exact: true }).click();
  const press = (i: number, down: boolean) => page.evaluate(([i, down]) => (window as any).__press(0, i, down), [i, down] as const);
  for (const [letter, raw] of [
    ['A rechts', 2],
    ['B onder', 0],
    ['X boven', 3],
    ['Y links', 1]
  ] as const) {
    await expect(first.getByRole('status')).toContainText('Druk op ' + letter);
    const position = 'BAYX'.indexOf(letter[0]);
    const target = first.locator('[data-button="' + position + '"]');
    await expect(target).toHaveAttribute('data-lit', 'true');
    await expect(target.locator('[data-letter]')).toHaveText(letter[0]);
    await press(raw, true);
    await expect(first.getByRole('status')).toContainText('Laat de knop los');
    await press(raw, false);
  }
  for (const i of [0, 1]) await expect(page.locator('[data-pad="' + i + '"] [data-layout=switch]')).toContainText('A rechts');
  await press(2, true);
  await expect(first.locator('[data-button="1"]')).toHaveAttribute('data-lit', 'true');
  await press(2, false);
  await page.getByText('Klaar', { exact: true }).click();
  await g.pad(0, 0);
  await g.seconds(0.35);
  const picker = page.getByTestId('animal-picker-go-0');
  await expect(picker).toHaveText('A');
  await expect(picker.locator('text')).toHaveAttribute('x', '31');
  await g.pad(0, 2);
  await g.seconds(1.1);
  await expect(picker).toBeHidden();
  const y = (await g.player()).y;
  await g.pad(0, 2, 0.1);
  expect(await g.maxY(0, 0.6)).toBeGreaterThan(y + 1);
  await g.pad(0, 6);
  await expect(page.locator('[data-confirm]')).toHaveAttribute('data-confirm', 'A');
  await g.pad(0, 0);
  await expect(page.getByTestId('atlas')).toBeHidden();
  g.expectNoErrors();
});

test('Stadia learns its physical buttons while the HORI keeps A on the right', async ({ page }) => {
  const g = new Game(page);
  await g.withPads();
  const open = async () => {
    await g.open();
    await page.evaluate(() => {
      (window as any).__addPad(0, 'standard', 'Generic Bluetooth Controller');
      (window as any).__addPad(1, 'standard', 'HORIPAD S');
    });
    await g.pad(0, 0);
    await g.seconds(1);
    await page.keyboard.press('Escape');
    await page.getByTitle('Test controllers').click();
  };
  await open();
  const first = page.locator('[data-pad="0"]');
  await page.getByLabel('Indeling 1').selectOption('stadia');
  await first.getByText('Stadia instellen', { exact: true }).click();
  for (const [pos, raw] of [2, 0, 3, 1].entries()) {
    await expect(first.getByRole('status')).toContainText('Druk op ' + ['A onder','B rechts','X links','Y boven'][pos]);
    await expect(first.locator('[data-button="' + pos + '"]')).toHaveAttribute('data-lit','true');
    await page.evaluate(i => (window as any).__press(0, i, true), raw);
    await expect(first.getByRole('status')).toContainText('Laat de knop los');
    await page.evaluate(i => (window as any).__press(0, i, false), raw);
  }
  await expect(first.getByRole('status')).toBeHidden();
  await expect(page.getByLabel('Indeling 1')).toHaveValue('stadia');
  await expect(first.locator('[data-layout=stadia]')).toContainText('A onder');
  await expect(page.locator('[data-pad="1"] [data-layout=switch]')).toContainText('A rechts');
  await page.getByText('Klaar', { exact: true }).click();
  await g.pad(0, 0);
  await g.seconds(0.4);
  const picker = page.getByTestId('animal-picker-go-0');
  await expect(picker.locator('text')).toHaveAttribute('x', '21');
  await g.pad(0, 2);
  await g.seconds(1);
  await expect(picker).toBeHidden();
  await g.pad(0, 6);
  await expect(page.getByTestId('atlas')).toBeVisible();
  await g.pad(0, 0);
  await expect(page.getByTestId('atlas')).toBeHidden();
  g.expectNoErrors();
});
