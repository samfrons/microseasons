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
  if (wrongPanelAddress(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL('/not-a-page', request.url), { status: 404 });
  }
  return await updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * Feel free to modify this pattern to include more paths.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
