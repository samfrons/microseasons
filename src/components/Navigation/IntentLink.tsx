'use client';

/**
 * The site's link to one of its own pages. It fetches that page when the
 * reader shows they are about to go there (pointer over it, keyboard focus,
 * finger down), not merely because the link is on screen. The plain Link
 * fetched all nine menu pages in the background on every desktop page view,
 * about 350 kB nobody had asked for, and every page linked from the text as
 * the reader scrolled past: seven pages, 370 kB, on one text-only page.
 * Use it everywhere in place of next/link; `npm run test:load` fails if a page
 * fetches another page without being asked.
 * It also keeps the reader's language: on a German page a link to /calendar goes
 * to /de/calendar. `asWritten` turns that off (the language switcher needs it).
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentProps } from 'react';
import { useLang } from '@/i18n/LanguageProvider';
import { localeHref } from '@/i18n/paths';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch'> & { href: string; asWritten?: boolean };

export function IntentLink({ href: page, asWritten = false, onMouseEnter, onFocus, onTouchStart, ...rest }: Props) {
  const lang = useLang();
  const href = asWritten ? page : localeHref(lang, page);
  const router = useRouter();
  const warm = () => {
    // Only the site's own pages, and not the page the reader is already on (a link to a section of it).
    if (!href.startsWith('/') || href.startsWith('//')) return;
    if (href.split(/[?#]/)[0] === window.location.pathname) return;
    router.prefetch(href);
  };
  return (
    <Link
      href={href}
      prefetch={false}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
      {...rest}
    />
  );
}
