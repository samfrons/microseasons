/**
 * All words of a language, for pages and layouts drawn on the server. A client
 * component gets its strings as props (or, for the menu, from LanguageProvider);
 * importing this file into one would send every page's words in every language.
 */
import type { Locale } from './config';
import { dictionary as en, type Dictionary } from './locales/en';
import { dictionary as de } from './locales/de';

export type { Dictionary };
const all: Record<Locale, Dictionary> = { en, de };
export const getDictionary = (locale: Locale): Dictionary => all[locale];
