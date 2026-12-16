import { test, expect } from '@playwright/test';
import fs from 'fs';
import { mailTo } from './local-mail';

/**
 * The whole calendar-maker journey against the local test database: name a
 * place, see its 72 seasons at once, open its records, sign in, save the
 * calendar, reword an entry, share it, make it private again, delete it.
 *
 * Needs E2E_AUTH=1 and a server with no writing service switched on (start it
 * with CALENDAR_WRITER= and no ANTHROPIC_API_KEY), so that saving keeps the
 * calendar the rules wrote:
 *
 *   E2E_AUTH=1 E2E_BASE_URL=http://localhost:3100 npx playwright test -c e2e/sign-in.config.ts make-calendar
 */
test.skip(!process.env.E2E_AUTH, 'Needs the local Supabase stack: set E2E_AUTH=1');

const SHOTS = process.env.E2E_SHOTS ?? 'test-results/make-calendar';
test.beforeAll(() => fs.mkdirSync(SHOTS, { recursive: true }));

test('a place becomes a saved calendar its owner can reword, share and delete', async ({ page, browser }) => {
  test.setTimeout(180_000);
  const address = `maker-${Date.now()}@example.test`;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. Name a place: its calendar is on the page without signing in, and the address names the place.
  await page.goto('/generate');
  // Before any place is named, Berlin is on the page as an example, and the address is left alone.
  await expect(page.getByRole('heading', { level: 2, name: 'Berlin' })).toBeVisible();
  await expect(page.getByText('Shown as an example')).toBeVisible();
  await expect(page).toHaveURL(/\/generate$/);
  await page.getByRole('combobox').fill('Oaxaca');
  await page.getByRole('option').first().click();
  await expect(page.getByRole('heading', { level: 2, name: /Oaxaca/ })).toBeVisible();
  await expect(page.getByText('Shown as an example')).toBeHidden();
  await expect(page.locator('#now-name')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByRole('heading', { level: 3, name: 'How far the year has moved here' })).toBeVisible();
  await expect(page.getByText('Modelled, not measured.')).toBeVisible({ timeout: 45_000 });
  await expect(page).toHaveURL(/\/generate\?place=Oaxaca/);
  await page.getByText(/^All 72 seasons of Oaxaca/).click();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
  expect(new Set(await page.locator('li[id^="s-"] h4').allTextContents()).size).toBe(72);

  // The regions its half-year birds are recorded in come when that part of the page is reached.
  await page.getByRole('heading', { level: 3, name: 'How far the year has moved here' }).scrollIntoViewIfNeeded();
  await page.mouse.wheel(0, 600);
  await expect(page.getByRole('heading', { level: 3, name: 'What ties this place to others' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('Recorded, then modelled.')).toBeVisible({ timeout: 90_000 });
  // Each tie is laid out as link, cause, effect, and the list can be searched and narrowed.
  const ties = page.locator('section[aria-labelledby="ties"]');
  await expect(ties.getByText('Link · recorded').first()).toBeVisible();
  const find = ties.getByLabel('Find a region or a bird, or narrow by kind');
  await find.fill('no such bird or place');
  await expect(ties.getByText('No tie fits that.')).toBeVisible();
  await ties.getByRole('button', { name: 'Clear' }).click();
  await expect(ties.getByText('No tie fits that.')).toBeHidden();

  // Its records are one fold away.
  await page.getByText(/^The records for Oaxaca/).click();
  await expect(page.getByText('Mean temperature of the year')).toBeVisible();
  await expect(page.getByText(/Species recorded within \d+ km/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Rains begin', { exact: true })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/place-1280.png`, fullPage: true });

  // 2. Sign in from the page; the place is still there afterwards.
  await page.getByRole('button', { name: 'Sign in to save it' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await page.getByLabel('Six-digit code').fill((await mailTo(address)).code);
  await page.getByRole('button', { name: 'Sign in with the code' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: /Oaxaca/ })).toBeVisible();

  // 3. Save it; the page moves to the saved calendar, which carries the change over thirty years as well.
  await page.getByRole('button', { name: 'Save my calendar' }).click();
  await expect(page).toHaveURL(/\/c\/oaxaca[a-z0-9-]*$/, { timeout: 90_000 });
  await expect(page.getByRole('heading', { level: 1, name: /The year in Oaxaca/ })).toBeVisible();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
  await expect(page.getByText('Then and now ·').first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/calendar-1280.png`, fullPage: true });
  const address1280 = page.url();

  // 4. Reword the first entry; the new words survive a reload.
  await page.getByRole('button', { name: 'Reword by hand' }).first().click();
  await page.getByLabel('Name', { exact: true }).fill('Rain on the tin roof');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Rain on the tin roof' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { level: 3, name: 'Rain on the tin roof' })).toBeVisible();
  await expect(page.getByText('Reworded by its owner.')).toBeVisible();

  // 5. A stranger cannot open it until it is shared, and again not once it is private.
  const stranger = await (await browser.newContext()).newPage();
  const title = stranger.getByRole('heading', { level: 1, name: /The year in Oaxaca/ });
  await stranger.goto(address1280);
  await expect(stranger.getByText('This page could not be found')).toBeVisible();
  await expect(title).toHaveCount(0);
  await page.getByRole('button', { name: 'Share by link' }).click();
  await expect(page.getByText('Anyone with the link can read it.')).toBeVisible();
  await stranger.goto(address1280);
  await expect(title).toBeVisible();
  await expect(stranger.getByRole('button', { name: 'Reword by hand' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Make it private' }).click();
  await expect(page.getByText('Only you can see it.')).toBeVisible();
  await stranger.goto(address1280);
  await expect(stranger.getByText('This page could not be found')).toBeVisible();
  await expect(title).toHaveCount(0);
  await stranger.context().close();

  // 6. Phone width: nothing scrolls sideways.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/calendar-375.png`, fullPage: true });
  await page.goto('/generate');
  await expect(page.locator('#now-name')).toBeVisible({ timeout: 45_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/place-375.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });

  // 7. It is listed in the account, and deleting it removes it.
  await page.goto('/account');
  await expect(page.getByRole('link', { name: /The year in Oaxaca/ })).toBeVisible();
  await page.getByRole('link', { name: /The year in Oaxaca/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('You have not made a calendar yet.')).toBeVisible();

  expect(errors).toEqual([]);
});
