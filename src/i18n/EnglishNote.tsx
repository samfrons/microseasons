'use client';

/**
 * A small "EN" after a link from a translated page to one that is English
 * only, so nobody meets a page they cannot read unwarned. Prints nothing on
 * English pages, and nothing once the target is in TRANSLATED_PAGES.
 */
import { useLang, useMenuText } from './LanguageProvider';
import { isTranslated } from './paths';

export function EnglishNote({ href }: { href: string }) {
  const lang = useLang();
  const { inEnglish } = useMenuText();
  if (lang === 'en' || !href.startsWith('/') || isTranslated(href.split(/[?#]/)[0])) return null;
  // The space first, so the tag can move to the next line after a long word.
  return (
    <>
      {' '}
      <span className="whitespace-nowrap" title={inEnglish} style={{ marginLeft: '0.2em', fontSize: '0.75em', letterSpacing: '0.06em', opacity: 0.7 }}>
        <span aria-hidden="true">EN</span>
        <span className="sr-only"> ({inEnglish})</span>
      </span>
    </>
  );
}
