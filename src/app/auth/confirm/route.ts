import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { nextFromRedirect } from '@/lib/supabase/safeNext';

export const dynamic = 'force-dynamic';

const TYPES: EmailOtpType[] = ['email', 'magiclink', 'signup'];

/**
 * The link in the sign-in email. It carries a one-time token, so it works on
 * any device, not only the browser that asked for it. The server trades the
 * token for a session, then sends the visitor on to the page they were on.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;
  // `next` is the last item in the link and holds a whole address, which may
  // itself contain "?" and "&". Read it from the raw text, not the split-up pairs.
  const marker = request.url.search(/[?&]next=/);
  const raw = marker === -1 ? null : request.url.slice(marker + '&next='.length);
  const next = nextFromRedirect(raw ? safeDecode(raw) : searchParams.get('next'));

  if (tokenHash && type && TYPES.includes(type) && isSupabaseConfigured()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL('/?signin=failed', origin));
}

/** Whole addresses are left alone; an escaped one ("https%3A%2F%2F...") is unescaped once. */
function safeDecode(value: string): string {
  if (value.startsWith('/') || /^https?:\/\//i.test(value)) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
