/**
 * The languages the site is published in. The system is Aftermine's
 * (github samfrons/aftermine, src/i18n), adapted to this site: see
 * docs/translation.md. English has no prefix, so every address made before the
 * site had a second language still works; src/middleware.ts keeps it so.
 */
export const LOCALES = ['en', 'de'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** A language is always named in its own language. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', de: 'Deutsch' };

export const isLocale = (v: string): v is Locale => (LOCALES as readonly string[]).includes(v);

/**
 * Pages written in every language, by their English address. A page not listed
 * is English only: links to it from a German page go to the English page and say
 * so, and /de/<page> sends the reader there. Add a page here once all its words
 * come from the dictionaries, and give the page `generateStaticParams = everyLocale`.
 */
export const TRANSLATED_PAGES: readonly string[] = ['/', '/about', '/calendar', '/classroom'];

/** Where the language switch leads from a page that is English only: the German front page. */
export const GERMAN_START = '/';

/** For a translated page: build it once per language. */
export const everyLocale = () => LOCALES.map((lang) => ({ lang }));
