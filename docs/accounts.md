# Accounts

## What an account does

Visitors can use the whole site without one. An account lets a person keep the calendars they make: they sign in, make a calendar at `/generate`, and find it again later at `/account` on any device.

There are no passwords. One sheet serves both new and returning people: they type an email address and get an email with a link and a six-digit code. The link signs them in on the device where they open it; the code works when they read the email on a different device. A new address becomes a new account on the spot. Google sign-in is built but off until switched on (step 6 below).

An account is a row in Supabase's own `auth.users` table and nothing else. There is no profile and no subscription. "Delete my account" on `/account` removes that row, and with it every calendar and generation record the person had.

If the two Supabase settings are missing, the site shows no sign-in controls at all and nothing breaks.

## Where things are

| What | File |
| --- | --- |
| Sign-in sheet (loaded only when first opened) | `src/components/Auth/AuthSheet.tsx` |
| Looks for a session cookie, opens the sheet from `/?signin=1&next=/path` | `src/components/Auth/AuthProvider.tsx` |
| Follows who is signed in; sign out | `src/components/Auth/session.ts` |
| "Sign in" or account menu in the nav | `src/components/Auth/UserMenu.tsx`, and the same in `src/components/Navigation/MobileMenu.tsx` |
| `/account` page | `src/app/account/page.tsx`, `src/components/Auth/AccountActions.tsx` |
| Email link lands here and is exchanged for a session | `src/app/auth/confirm/route.ts` |
| Google (and a link opened in the same browser) lands here | `src/app/auth/callback/route.ts` |
| Only ever return to a page on this site | `src/lib/supabase/safeNext.ts` (tested in `src/lib/__tests__/safeNext.test.ts`) |
| Supabase in the browser (loaded on demand), on the server, in the middleware | `src/lib/supabase/client.ts`, `server.ts`, `middleware.ts` |
| Who is signed in, for any component | `src/store/useAuthStore.ts` (`user`, `isInitialized`, `openAuthModal(next?)`, `closeAuthModal()`) |
| The two email texts | `supabase/templates/magic_link.html`, `confirmation.html` |
| Tables and the delete function | `supabase/migrations/` |

The middleware runs only on `/account` and `/c`, where the server must know the visitor. Every other page is served without asking Supabase anything, and the Supabase library is not part of any page's first download: it is fetched when the sheet is opened, or at once when the browser holds a session cookie (a cookie whose name starts with `sb-`).

## Trying it on this computer

1. `supabase start -x realtime,storage-api,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta,studio` from the repository folder. It reads `supabase/config.toml`, including the two email templates.
2. Put the local address and key in `.env.local` (`supabase status` prints them; see `.env.local.example`).
3. Run the site, sign in, and read the email in the test inbox at http://127.0.0.1:54324.
4. `E2E_AUTH=1 npx playwright test -c e2e/sign-in.config.ts` runs the whole journey against a site already running at `E2E_BASE_URL` (default http://localhost:3101). Locally the email link points at port 3000 (the Site URL in `config.toml`), so the test swaps in the address of the site under test.

## What only the owner can do for the live site

1. **Create the Supabase project** at supabase.com and apply the five migrations in `supabase/migrations/` in date order (SQL editor, or `supabase db push` after `supabase link`). All five are needed: without the fifth (`..._weekly_budget.sql`) nothing can be written with the paid service; without the fourth (`..._rewordings.sql`) an owner cannot have a single entry written again; without the second (`..._table_privileges.sql`) signed-in people cannot read their own calendars, and without the third (`..._site_daily_limit.sql`) no calendar can be written.
2. **Paste the project's address and its publishable key into Vercel**, as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the second name is old; it holds the publishable key). Redeploy. The sign-in controls appear once these are set.
3. **Set the Site URL and redirect URLs** in Supabase, Authentication, URL Configuration. Site URL: the live address with no slash at the end. Redirect URLs: the live address followed by `/**`, plus `http://localhost:3000/**` if wanted for local work. The email link is built from the Site URL, so a wrong one sends people to the wrong site.
4. **Paste the two email templates** in Supabase, Authentication, Emails: "Magic link" and "Confirm sign up" both get the text of `supabase/templates/magic_link.html` (the two files are identical) and the subject "Your Microseasons sign-in link". The link in them must stay exactly as written, or the link stops working on other devices.
5. **Set up email sending through Resend.** Supabase's own sender is limited to a few emails an hour. Copy what was done for Baby Gear Fit (`babybestbuy/docs/accounts.md`, entry of Dec 4, 2026): verify the sending domain in Resend, make an API key, then in Supabase, Authentication, Emails, SMTP settings: host `smtp.resend.com`, port 465, username `resend`, the key as the password, and the sender address on the verified domain. Send yourself a test and check it did not land in spam.
6. **Optional: Google.** Create a Google Cloud OAuth client whose redirect address is `https://<project>.supabase.co/auth/v1/callback`, paste its client ID and secret in Supabase, Authentication, Providers, Google, then set `NEXT_PUBLIC_AUTH_GOOGLE=1` in Vercel and redeploy. The button shows only when that is set.

## Writing calendars (the one thing that costs money)

Looking up a place at `/generate` is free and open to everyone. Having the calendar written calls Anthropic's cheapest model (Haiku) for every step and should cost about 1 to 2 US cents each (estimated from the published prices; measure it on the first real run, the `generations` table records the cost of each). `CALENDAR_PLAN_MODEL=claude-sonnet-5-5` gives the planning of the year to a stronger model for a few cents more; raise `CALENDAR_ESTIMATE_USD` to about 0.10 with it so the weekly budget still holds. To switch it on, add `ANTHROPIC_API_KEY` in Vercel and redeploy. **Spending is capped at one US dollar a week for the whole site** (`WRITING_WEEKLY_BUDGET_USD`; roughly 50 calendars with the cheapest model): before any writing starts the site adds up the recorded cost of the last seven days and refuses if the next piece would pass the budget. For a ceiling that holds even if the site is wrong, buy a small amount of prepaid credit at Anthropic and leave automatic top-up switched off. It only runs for someone signed in, three times a day per person and 100 times a day for everyone together (`CALENDAR_DAILY_LIMIT`, `CALENDAR_SITE_DAILY_LIMIT`). **A free service for when the budget is spent.** Set `CALENDAR_FREE_URL`, `CALENDAR_FREE_KEY` and `CALENDAR_FREE_MODEL` (Google Gemini, Groq or OpenRouter's `:free` models all work; the addresses are in `src/lib/almanac/freeWriters.ts`) and the site writes with that service once the week's budget has no room left, or always if there is no Anthropic key. It costs nothing, but a calendar is about 15 requests, free allowances are small and change without notice, and some services use what they are sent to improve their models; check the service's current limits and terms when you create the key. Without a key there are two other writers, chosen with `CALENDAR_WRITER` in `.env.local`. `ollama` uses a model run by Ollama on your own machine (`qwen2.5:14b` unless `CALENDAR_OLLAMA_MODEL` names another): free and real, but slower and plainer than Claude, and only for a copy of the site running on that machine, because Vercel stops a request after five minutes. `sample` fills calendars with marked sample text at once; A calendar's owner can also have one entry written again (well under one US cent a time, 40 a day per person and 2,000 a day for everyone together: `REWORD_DAILY_LIMIT`, `REWORD_SITE_DAILY_LIMIT`; each request is recorded in the `rewordings` table), and have every entry they have not kept written again in another voice, which costs about as much as a new calendar and counts as one of the three a day. `E2E_AUTH=1 E2E_BASE_URL=http://localhost:3100 npx playwright test -c e2e/sign-in.config.ts make-calendar` then runs the whole journey against `npm run dev`.

## Good to know

- An email link works once. Some mail programs open links in the background to scan them, which uses it up; the six-digit code in the same email is the way round that, and the sheet says so.
- The code and the link expire after an hour (`otp_expiry` in `config.toml`; the live setting is in Supabase, Authentication, Providers, Email).
- A link that fails sends the visitor to `/?signin=failed`, and the sheet opens with a sentence saying the link did not work or has expired.
