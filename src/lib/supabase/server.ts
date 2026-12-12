import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

/**
 * The server's connection to the accounts database, acting as the visitor whose
 * cookie came with the request. In a route handler it can also refresh and
 * write the session cookie; in a server component it cannot, and the middleware
 * (see src/middleware.ts) has already refreshed it on the pages that need it.
 */
export async function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Accounts are not set up on this server: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are missing.');
  }

  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a server component, which cannot write cookies. The
          // middleware refreshes the session on the pages that read it.
        }
      },
    },
  });
}
