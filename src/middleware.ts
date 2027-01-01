import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';
import { microseasons } from '@/data/microseasons';
import { slugOf } from '@/lib/seasons';
import { parseDetail } from '@/lib/panelAddress';
import { DEFAULT_LOCALE, GERMAN_START, isLocale } from '@/i18n/config';
import { isTranslated, localeHref, stripLocale } from '@/i18n/paths';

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

/** The pages where the server needs to know the visitor. Only these ask the accounts database anything. */
const needsVisitor = (page: string) => /^\/(account|c)(\/|$)/.test(page);

/**
 * Every page lives under app/[lang]. English has no prefix in public, so
 * /calendar is served from /en/calendar without the address changing, and
 * German is /de/calendar. (The same arrangement as Aftermine's src/proxy.ts.)
 */
export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const first = path.split('/')[1] ?? '';
  const page = stripLocale(path);
  const at = (pathname: string) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    return url;
  };

  // /en/calendar is not a public address: one page, one address.
  if (first === DEFAULT_LOCALE) return NextResponse.redirect(at(page), 308);

  if (isLocale(first)) {
    if (isTranslated(page)) return NextResponse.next();
    // Not in German yet: the front page leads to the German calendar, any other page to its English self.
    return NextResponse.redirect(at(page === '/' ? localeHref(first, GERMAN_START) : page), 307);
  }

  // A reader who chose German keeps it on the bare front page. The browser's own language is not consulted.
  if (path === '/' && isTranslated('/')) {
    const chosen = request.cookies.get('NEXT_LOCALE')?.value;
    if (chosen && isLocale(chosen) && chosen !== DEFAULT_LOCALE) return NextResponse.redirect(at(localeHref(chosen, '/')), 307);
  }

  if (wrongPanelAddress(path)) return NextResponse.rewrite(at(`/${DEFAULT_LOCALE}/not-a-page`), { status: 404 });
  const inside = at(`/${DEFAULT_LOCALE}${path === '/' ? '' : path}`);
  return needsVisitor(page) ? await updateSession(request, inside) : NextResponse.rewrite(inside);
}

// Pages only: not Next's own files, the API and sign-in routes (they sit outside
// app/[lang]), Vercel's own addresses, or anything with a file extension.
export const config = {
  matcher: ['/((?!_next/|_vercel/|api/|auth/|.*\\.).*)'],
};
