'use client';

/**
 * Takes the reader to the same page in the other language. Adapted from
 * Aftermine's LanguageSwitcher; with two languages it is one link, not a list.
 * On a page that is English only it leads to the start of the German site.
 * Between two versions of one page it keeps the ?query and #section, read when
 * the link is used, since neither is known when the page is drawn.
 */
import { usePathname, useRouter } from 'next/navigation';
import type { CSSProperties } from 'react';
import { GERMAN_START, LOCALES, LOCALE_NAMES } from '@/i18n/config';
import { useLang, useMenuText } from '@/i18n/LanguageProvider';
import { isTranslated, localeHref, stripLocale } from '@/i18n/paths';
import { IntentLink } from './IntentLink';

export function LanguageSwitcher({ className = '', style, full = false, onClick }: { className?: string; style?: CSSProperties; /** The language's whole name instead of two letters. */ full?: boolean; onClick?: () => void }) {
  const lang = useLang();
  const menu = useMenuText();
  const page = stripLocale(usePathname());
  const other = LOCALES.find((l) => l !== lang) ?? 'en';
  const router = useRouter();
  const samePage = isTranslated(page);
  return (
    <IntentLink
      asWritten
      href={localeHref(other, samePage || other === 'en' ? page : GERMAN_START)}
      hrefLang={other}
      lang={other}
      aria-label={full ? undefined : `${menu.language}: ${LOCALE_NAMES[other]}`}
      title={full ? undefined : LOCALE_NAMES[other]}
      className={className}
      style={style}
      onClick={(e) => {
        // Remembered for the front page only; src/middleware.ts reads it there.
        document.cookie = `NEXT_LOCALE=${other};path=/;max-age=31536000;samesite=lax`;
        const tail = window.location.search + window.location.hash;
        // A click that opens a new tab is left to the browser.
        if (samePage && tail && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          router.push(localeHref(other, page) + tail);
        }
        onClick?.();
      }}
    >
      {full ? LOCALE_NAMES[other] : other.toUpperCase()}
    </IntentLink>
  );
}
