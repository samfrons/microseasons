import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { microseasons } from '@/data/microseasons';
import { slugOf } from '@/lib/seasons';
import { parseDetail } from '@/lib/panelAddress';

const SEASONS = new Set(microseasons.map(slugOf));

/**
 * An opened panel's address (/observatory/<season>/<view>...) is built on first
 * visit, so a wrong one would otherwise answer "OK" with a not-found page.
 * Answer 404 for those here, before the page is built.
 */
function wrongPanelAddress(path: string) {
  const m = path.match(/^\/observatory\/([^/]+)\/(.+?)\/?$/);
  if (!m) return false;
  if (!SEASONS.has(m[1])) return true;
  const d = parseDetail(m[2].split('/'));
  return !d || !d.open;
}

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path.startsWith('/observatory/')) {
    // The Observatory needs no account: turn down a wrong panel address, and pass a right one straight on.
    return wrongPanelAddress(path) ? NextResponse.rewrite(new URL('/not-a-page', request.url), { status: 404 }) : NextResponse.next();
  }
  return await updateSession(request);
}

// Only the pages where the server needs to know the visitor, and the opened-panel
// addresses of the Observatory, which are checked above. Every other page,
// and the open place-search routes under /api/calendar, are served without
// asking the accounts database anything. The API routes that do need the
// visitor call createClient() themselves, which can write a refreshed session
// cookie inside a route handler.
export const config = {
  matcher: ['/account/:path*', '/c/:path*', '/observatory/:season/:detail+'],
};
