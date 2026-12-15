import { test, expect } from '@playwright/test';
import fs from 'fs';
import { mailTo } from './local-mail';

/**
 * The whole calendar-maker journey against the local test database: name a
 * place, see its records, sign in, have the calendar written, reword an
 * entry, keep one, have one written again, change the voice, share it, make it private again, delete it.
 *
 * Needs E2E_AUTH=1 and a development server (`next dev`) started with
 * CALENDAR_WRITER=sample, which fills the calendar with marked sample text
 * instead of calling the paid writing service:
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

  // 1. Name a place and read its records.
  await page.goto('/generate');
  await page.getByRole('combobox').fill('Oaxaca');
  await page.getByRole('option').first().click();
  await expect(page.getByRole('heading', { level: 2, name: /Oaxaca/ })).toBeVisible();
  await expect(page.getByText('Mean temperature of the year')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText(/Species recorded within \d+ km/)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText('Rains begin')).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/place-1280.png`, fullPage: true });

  // 2. Sign in from the page; the place is still there afterwards.
  await page.getByRole('button', { name: 'Sign in to write and save it' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await page.getByLabel('Six-digit code').fill((await mailTo(address)).code);
  await page.getByRole('button', { name: 'Sign in with the code' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByRole('heading', { level: 2, name: /Oaxaca/ })).toBeVisible();

  // 3. Have it written; the page moves to the finished calendar.
  await page.getByRole('button', { name: 'Write my calendar' }).click();
  await expect(page.getByText(/of 72 written/)).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/writing-1280.png` });
  await expect(page).toHaveURL(/\/c\/oaxaca[a-z0-9-]*$/, { timeout: 90_000 });
  await expect(page.getByRole('heading', { level: 1, name: /Sample calendar for Oaxaca/ })).toBeVisible();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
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

  // 4b. Keep the second entry. Ask for three other wordings of the third and take the middle one.
  const second = page.locator('#s-2');
  await second.getByRole('button', { name: 'Keep this one' }).click();
  await expect(second.getByRole('button', { name: '✓ Kept' })).toBeVisible();
  const third = page.locator('#s-3');
  await third.getByRole('button', { name: /Write it again/ }).click();
  await third.getByRole('button', { name: 'Three other wordings' }).click();
  await expect(third.getByRole('button', { name: /^Use / })).toHaveCount(3);
  await page.screenshot({ path: `${SHOTS}/wordings-1280.png` });
  await third.getByRole('button', { name: /^Use / }).nth(1).click();
  await expect(third.getByRole('heading', { level: 3, name: /\(sample 2\)$/ })).toBeVisible();
  await expect(third.getByRole('button', { name: '✓ Kept' })).toBeVisible();

  // 4c. Steer the fourth with a few words, and leave the offer untaken.
  const fourth = page.locator('#s-4');
  await fourth.getByRole('button', { name: /Write it again/ }).click();
  await fourth.getByLabel('Steer it with a few words of your own').fill('the tin roofs');
  await fourth.getByRole('button', { name: 'Write with this' }).click();
  await expect(fourth.getByText('with "the tin roofs" in mind').first()).toBeVisible();
  await fourth.getByRole('button', { name: /Write it again/ }).click();

  // 4d. Another voice: the 69 entries not kept are written again, the three kept ones stay.
  await page.getByRole('button', { name: /^Lyrical/ }).click();
  await page.getByRole('button', { name: /Write the 69 unkept entries again/ }).click();
  await page.getByRole('button', { name: 'Write them again' }).click();
  await expect(page.locator('#s-72').getByText(/lyrical voice/)).toBeVisible({ timeout: 90_000 });
  await expect(page.getByRole('button', { name: /^Lyrical · now/ })).toBeVisible({ timeout: 30_000 });
  await page.reload();
  await expect(page.locator('#s-10').getByText(/lyrical voice/)).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Rain on the tin roof' })).toBeVisible();
  await expect(second.getByText(/lyrical voice/)).toHaveCount(0);
  await expect(third.getByRole('heading', { level: 3, name: /\(sample 2\)$/ })).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/calendar-voice-1280.png`, fullPage: true });

  // 5. A stranger cannot open it until it is shared, and again not once it is private.
  const stranger = await (await browser.newContext()).newPage();
  const title = stranger.getByRole('heading', { level: 1, name: /Sample calendar for Oaxaca/ });
  await stranger.goto(address1280);
  await expect(stranger.getByText('This page could not be found')).toBeVisible();
  await expect(title).toHaveCount(0);
  await page.getByRole('button', { name: 'Share by link' }).click();
  await expect(page.getByText('Anyone with the link can read it.')).toBeVisible();
  await stranger.goto(address1280);
  await expect(title).toBeVisible();
  await expect(stranger.getByRole('button', { name: 'Reword by hand' })).toHaveCount(0);
  await expect(stranger.getByRole('button', { name: 'Keep this one' })).toHaveCount(0);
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
  await expect(page.getByText('Mean temperature of the year')).toBeVisible({ timeout: 45_000 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/place-375.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });

  // 7. It is listed in the account, and deleting it removes it.
  await page.goto('/account');
  await expect(page.getByRole('link', { name: /Sample calendar for Oaxaca/ })).toBeVisible();
  await page.getByRole('link', { name: /Sample calendar for Oaxaca/ }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByText('You have not made a calendar yet.')).toBeVisible();

  expect(errors).toEqual([]);
});
