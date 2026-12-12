import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'child_process';
import fs from 'fs';

/**
 * Signs in for real against the local test database (`supabase start`) and its
 * test inbox (Mailpit). Needs E2E_AUTH=1, a site built with the local database's
 * settings, and a server on E2E_BASE_URL (default http://localhost:3101):
 *
 *   E2E_AUTH=1 npx playwright test -c e2e/sign-in.config.ts
 *
 * The email link points at the database's Site URL (port 3000 locally), so the
 * test swaps in the address of the server under test before opening it.
 */
test.skip(!process.env.E2E_AUTH, 'Needs the local Supabase stack: set E2E_AUTH=1');

const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
const DB = process.env.E2E_DB_URL ?? 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const SHOTS = process.env.E2E_SHOTS ?? 'test-results/sign-in';

type Mail = { link: string; code: string; id: string };

const seen = new Set<string>();

async function mailTo(address: string): Promise<Mail> {
  for (let i = 0; i < 40; i++) {
    const list = (await (await fetch(`${MAIL}/api/v1/messages`)).json()) as { messages: { ID: string; To: { Address: string }[] }[] };
    const hit = list.messages.find((m) => !seen.has(m.ID) && m.To.some((t) => t.Address === address));
    if (hit) {
      seen.add(hit.ID);
      const msg = (await (await fetch(`${MAIL}/api/v1/message/${hit.ID}`)).json()) as { Text: string };
      const link = msg.Text.match(/https?:\/\/\S*\/auth\/confirm\S*/)?.[0];
      if (!link) throw new Error(`No sign-in link in the email:\n${msg.Text}`);
      const code = msg.Text.replace(link, '').match(/\b(\d{6})\b/)?.[1];
      if (!code) throw new Error(`No six-digit code in the email:\n${msg.Text}`);
      return { link, code, id: hit.ID };
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`No email arrived for ${address}`);
}

const usersWith = (address: string) =>
  Number(execFileSync('psql', [DB, '-Atc', `select count(*) from auth.users where email = '${address}'`]).toString().trim());

async function openSheet(page: Page) {
  await page.getByRole('button', { name: 'Sign in', exact: true }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

async function askForEmail(page: Page, address: string) {
  await page.getByLabel('Email', { exact: true }).fill(address);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
}

const signedInAs = (page: Page, address: string) => page.getByRole('button', { name: `Account menu for ${address}` });

test.beforeAll(() => fs.mkdirSync(SHOTS, { recursive: true }));

test('a new visitor signs in with the link and lands back on /generate', async ({ page }) => {
  const address = `link-${Date.now()}@example.test`;
  await page.goto('/generate');
  await openSheet(page);
  await page.waitForTimeout(400); // let the sheet finish sliding in
  await page.screenshot({ path: `${SHOTS}/sheet-email.png` });
  await askForEmail(page, address);
  await page.screenshot({ path: `${SHOTS}/sheet-inbox.png` });

  const mail = await mailTo(address);
  await page.goto(new URL(new URL(mail.link).pathname + new URL(mail.link).search, page.url()).toString());
  await expect(page).toHaveURL(/\/generate$/);
  await expect(signedInAs(page, address)).toBeVisible();
  await signedInAs(page, address).click();
  await page.screenshot({ path: `${SHOTS}/menu-open.png` });
});

test('the six-digit code works, then /account, sign out, sign in again, delete', async ({ page }) => {
  const address = `code-${Date.now()}@example.test`;
  await page.goto('/generate');
  await openSheet(page);
  await askForEmail(page, address);
  await page.getByLabel('Six-digit code').fill((await mailTo(address)).code);
  await page.getByRole('button', { name: 'Sign in with the code' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page).toHaveURL(/\/generate$/);
  await expect(signedInAs(page, address)).toBeVisible();
  expect(usersWith(address)).toBe(1);

  await page.goto('/account');
  await expect(page.locator('main').getByText(address, { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Make a calendar' }).first()).toBeVisible();
  await page.screenshot({ path: `${SHOTS}/account.png`, fullPage: true });

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true }).first()).toBeVisible();

  // Signed out, /account sends the visitor home with the sheet open and returns here afterwards.
  await page.goto('/account');
  await expect(page.getByRole('dialog')).toBeVisible();
  await askForEmail(page, address);
  await page.getByLabel('Six-digit code').fill((await mailTo(address)).code);
  await page.getByRole('button', { name: 'Sign in with the code' }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.locator('main').getByText(address, { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Delete my account' }).click();
  await page.screenshot({ path: `${SHOTS}/account-confirm.png`, fullPage: true });
  await page.getByRole('button', { name: 'Yes, delete everything' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true }).first()).toBeVisible();
  expect(usersWith(address)).toBe(0);
});

test('a link that does not work opens the sheet with a plain sentence', async ({ page }) => {
  await page.goto('/auth/confirm?token_hash=nope&type=email&next=/generate');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('did not work');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/sheet-failed.png` });
});

test('an address on another site is never followed', async ({ page }) => {
  await page.goto('/auth/confirm?token_hash=nope&type=email&next=//evil.example');
  await expect(page).toHaveURL(/localhost:3101\/(\?|$)/);
});
