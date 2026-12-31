import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Keeps a signed-in visitor's session fresh on the pages where the server has
 * to know who is asking. An access token lasts an hour; this swaps it for a new
 * one and writes the new cookie to both the request and the response.
 */
export async function updateSession(request: NextRequest, /** Where the page is served from (see src/middleware.ts). */ inside: URL) {
  const pass = () => NextResponse.rewrite(inside, { request });
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) return pass();

  // No session cookie, nobody to refresh: skip the round trip to the database.
  if (!request.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return pass();

  let response = pass();

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Nothing may sit between creating the client and this call, or sessions
  // get dropped at random.
  await supabase.auth.getUser();

  return response;
}
