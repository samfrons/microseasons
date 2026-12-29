/**
 * Small helpers for the 72 microseasons as the site shows them: which one
 * holds a given day, how to write its dates, and the short address each one
 * has on the calendar page.
 */
import { microseasons, type Microseason } from '@/data/microseasons';
import type { Locale } from '@/i18n/config';

/** Days from the middle of one microseason to the middle of the next. */
export const KO_DAYS = 365.2422 / 72;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** English names of the 24 solar terms, each of which holds three microseasons. */
export const SOLAR_TERM_EN: Record<string, string> = {
  Risshun: 'Beginning of spring',
  Usui: 'Rainwater',
  Keichitsu: 'Insects awaken',
  Shunbun: 'Spring equinox',
  Seimei: 'Pure and clear',
  Kokuu: 'Grain rain',
  Rikka: 'Beginning of summer',
  Shōman: 'Lesser ripening',
  Bōshu: 'Grain in ear',
  Geshi: 'Summer solstice',
  Shōsho: 'Lesser heat',
  Taisho: 'Greater heat',
  Risshū: 'Beginning of autumn',
  Shosho: 'Manageable heat',
  Hakuro: 'White dew',
  Shūbun: 'Autumn equinox',
  Kanro: 'Cold dew',
  Sōkō: 'Frost descends',
  Rittō: 'Beginning of winter',
  Shōsetsu: 'Lesser snow',
  Taisetsu: 'Greater snow',
  Tōji: 'Winter solstice',
  Shōkan: 'Lesser cold',
  Daikan: 'Greater cold',
};

/** The microseason (1 to 72) that holds a given day of the year. */
export function koOn(date: Date): number {
  const md = (date.getMonth() + 1) * 100 + date.getDate();
  const hit = microseasons.find((m) => {
    const a = m.startDate.month * 100 + m.startDate.day;
    const b = m.endDate.month * 100 + m.endDate.day;
    return a <= b ? md >= a && md <= b : md >= a || md <= b;
  });
  return hit?.id ?? 1;
}

const MONTHS_DE = ['Jan.', 'Feb.', 'März', 'Apr.', 'Mai', 'Juni', 'Juli', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.'];

/** "7–11 Dec", or "28 Feb – 4 Mar" when it crosses a month; in German "7.–11. Dez." and "28. Feb. – 4. März". */
export function dateRange(m: Microseason, lang: Locale = 'en'): string {
  const { startDate: s, endDate: e } = m;
  const [months, dot] = lang === 'de' ? [MONTHS_DE, '.'] : [MONTHS, ''];
  return s.month === e.month
    ? `${s.day}${dot}–${e.day}${dot} ${months[s.month - 1]}`
    : `${s.day}${dot} ${months[s.month - 1]} – ${e.day}${dot} ${months[e.month - 1]}`;
}

/** The short address of a microseason, e.g. "east-wind-melts-the-ice". */
export function slugOf(m: Microseason): string {
  return m.nameEn
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
