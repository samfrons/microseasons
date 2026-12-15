import { test, expect } from '@playwright/test';
import fs from 'fs';
import { mailTo } from './local-mail';

/**
 * The owner's writing tools on a saved calendar, against the local test
 * database: have the calendar written, keep an entry, have one written
 * again, steer one with a few words, change the voice of the rest.
 *
 * Needs E2E_AUTH=1, E2E_WRITER=sample, and a development server (`next dev`)
 * started with CALENDAR_WRITER=sample, which fills the calendar with marked
 * sample text instead of calling a writing service:
 *
 *   E2E_AUTH=1 E2E_WRITER=sample E2E_BASE_URL=http://localhost:3100 npx playwright test -c e2e/sign-in.config.ts rewrite-calendar
 */
test.skip(!process.env.E2E_AUTH || process.env.E2E_WRITER !== 'sample', 'Needs the local Supabase stack and the sample writer: set E2E_AUTH=1 E2E_WRITER=sample');

const SHOTS = process.env.E2E_SHOTS ?? 'test-results/rewrite-calendar';
test.beforeAll(() => fs.mkdirSync(SHOTS, { recursive: true }));

test('the owner keeps entries, has others written again, and changes the voice', async ({ page, browser }) => {
  test.setTimeout(240_000);
  const address = `rewriter-${Date.now()}@example.test`;
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  // 1. Name a place with the button beside the box, then sign in.
  await page.goto('/generate');
  await page.getByRole('combobox').fill('Oaxaca');
  await page.getByRole('button', { name: /Show my place/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: /Oaxaca/ })).toBeVisible();
  await expect(page.locator('#now-name')).toBeVisible({ timeout: 45_000 });
  await page.getByRole('button', { name: 'Sign in to write and save it' }).click();
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await page.getByLabel('Six-digit code').fill((await mailTo(address)).code);
  await page.getByRole('button', { name: 'Sign in with the code' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();

  // 2. Have it written: the entries are listed as they arrive, then the page moves to the finished calendar.
  await page.getByRole('button', { name: 'Write my calendar' }).click();
  await expect(page.getByText(/of 72 written/).first()).toBeVisible();
  await expect(page.getByText('Just written')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: `${SHOTS}/writing-1280.png` });
  await expect(page).toHaveURL(/\/c\/oaxaca[a-z0-9-]*$/, { timeout: 90_000 });
  await expect(page.getByRole('heading', { level: 1, name: /Sample calendar for Oaxaca/ })).toBeVisible();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
  await expect(page.getByText('Then and now ·').first()).toBeVisible();
  const saved = page.url();

  // 3. Reword the first by hand. Keep the second. Ask for three other wordings of the third and take the middle one.
  await page.getByRole('button', { name: 'Reword by hand' }).first().click();
  await page.getByLabel('Name', { exact: true }).fill('Rain on the tin roof');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('heading', { level: 3, name: 'Rain on the tin roof' })).toBeVisible();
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

  // 4. Steer the fourth with a few words, and leave the offer untaken.
  const fourth = page.locator('#s-4');
  await fourth.getByRole('button', { name: /Write it again/ }).click();
  await fourth.getByLabel('Steer it with a few words of your own').fill('the tin roofs');
  await fourth.getByRole('button', { name: 'Write with this' }).click();
  await expect(fourth.getByText('with "the tin roofs" in mind').first()).toBeVisible();
  await fourth.getByRole('button', { name: /Write it again/ }).click();

  // 5. Another voice: the 69 entries not kept are written again, the three kept ones stay.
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

  // 6. A reader it is shared with sees none of the owner's tools.
  await page.getByRole('button', { name: 'Share by link' }).click();
  await expect(page.getByText('Anyone with the link can read it.')).toBeVisible();
  const stranger = await (await browser.newContext()).newPage();
  await stranger.goto(saved);
  await expect(stranger.getByRole('heading', { level: 1, name: /Sample calendar for Oaxaca/ })).toBeVisible();
  await expect(stranger.getByRole('button', { name: 'Keep this one' })).toHaveCount(0);
  await expect(stranger.getByRole('button', { name: /Write it again/ })).toHaveCount(0);
  await stranger.context().close();

  // 7. Phone width: nothing scrolls sideways.
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await expect(page.locator('li[id^="s-"]')).toHaveCount(72);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: `${SHOTS}/calendar-375.png`, fullPage: true });
  await page.setViewportSize({ width: 1280, height: 800 });

  // 8. Tidy up.
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Yes, delete it' }).click();
  await expect(page).toHaveURL(/\/account$/);

  expect(errors).toEqual([]);
});
