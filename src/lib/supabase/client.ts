import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Whether this build knows where the accounts database is. When it does not,
 * the site shows no sign-in controls and nothing here is called.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

let pending: Promise<SupabaseClient> | null = null;

/**
 * The browser's connection to the accounts database. The Supabase library is
 * fetched on first use (a visitor opening the sign-in sheet, or arriving with a
 * session cookie), so pages that never need it never download it.
 */
export function getBrowserClient(): Promise<SupabaseClient> {
  if (!isSupabaseConfigured()) return Promise.reject(new Error('Accounts are not set up on this site.'));
  if (!pending) {
    pending = import('@supabase/ssr').then(({ createBrowserClient }) =>
      createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!),
    );
    // A failed download can be tried again the next time.
    pending.catch(() => {
      pending = null;
    });
  }
  return pending;
}

/** True when the browser holds a Supabase session cookie, so the visitor is probably signed in. */
export function hasSessionCookie(): boolean {
  return typeof document !== 'undefined' && document.cookie.split(';').some((c) => c.trim().startsWith('sb-'));
}
