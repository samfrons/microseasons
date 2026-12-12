/**
 * Public holidays of the place's country (Nager.Date, free, about 100
 * countries), each placed in its span. Holidays that move with the moon or
 * with Easter are given for the current year only.
 */
import { getJson } from './http';
import { spanOfDate } from './spans';
import type { Holiday } from './types';

interface NagerHoliday {
  date: string;
  localName: string;
  name: string;
  global: boolean;
}

export async function fetchHolidays(countryCode: string, year: number): Promise<Holiday[]> {
  if (!/^[A-Z]{2}$/.test(countryCode)) return [];
  const rows = await getJson<NagerHoliday[]>(`https://date.nager.at/api/v3/PublicHolidays/${year}/${countryCode}`, {
    timeoutMs: 8000,
    cacheSeconds: 30 * 86400,
  });
  const seen = new Set<string>();
  return rows
    .filter((h) => h.global && !seen.has(h.date) && seen.add(h.date))
    .map((h) => ({
      date: h.date,
      local: h.localName,
      english: h.name,
      span: spanOfDate(Number(h.date.slice(5, 7)), Number(h.date.slice(8, 10))),
    }));
}
