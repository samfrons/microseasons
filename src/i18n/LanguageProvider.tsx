'use client';

/** The page's language and the menu's words, for client components. Set once, in the layout. */
import { createContext, useContext, type ReactNode } from 'react';
import type { Locale } from './config';
import type { Chrome } from './locales/en/chrome';

const Language = createContext<{ lang: Locale; menu: Chrome['menu'] } | null>(null);

export function LanguageProvider({ lang, menu, children }: { lang: Locale; menu: Chrome['menu']; children: ReactNode }) {
  return <Language.Provider value={{ lang, menu }}>{children}</Language.Provider>;
}

/** The language of the page being read; English outside the provider (tests). */
export const useLang = (): Locale => useContext(Language)?.lang ?? 'en';

export function useMenuText(): Chrome['menu'] {
  const value = useContext(Language);
  if (!value) throw new Error('useMenuText needs LanguageProvider around it');
  return value.menu;
}
