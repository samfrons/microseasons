import { DEFAULT_LOCALE, LOCALES, TRANSLATED_PAGES, isLocale, type Locale } from './config';

/** "/de/calendar" -> "/calendar", "/calendar" -> "/calendar", "/de" -> "/". Paths only, no ? or #. */
export function stripLocale(pathname: string): string {
  const clean = pathname.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
  const [, first, ...rest] = clean.split('/');
  return first && isLocale(first) ? `/${rest.join('/')}` : clean;
}

export const isTranslated = (pathname: string) => TRANSLATED_PAGES.includes(stripLocale(pathname));

/**
 * The public address of one of the site's pages in `locale`, whatever language
 * `href` arrives in. Keeps ?query and #section. A page with no translation keeps
 * its English address.
 */
export function localeHref(locale: Locale, href: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const cut = href.search(/[?#]/);
  const path = cut < 0 ? href : href.slice(0, cut);
  const tail = cut < 0 ? '' : href.slice(cut);
  const bare = stripLocale(path);
  if (locale === DEFAULT_LOCALE || !isTranslated(bare)) return bare + tail;
  return (bare === '/' ? `/${locale}` : `/${locale}${bare}`) + tail;
}

/** The hreflang map for a translated page, plus its own canonical address. */
export function alternatesFor(locale: Locale, path: string) {
  const languages: Record<string, string> = {};
  for (const code of LOCALES) languages[code] = localeHref(code, path);
  languages['x-default'] = localeHref(DEFAULT_LOCALE, path);
  return { canonical: localeHref(locale, path), languages };
}
