/**
 * The weather a place usually has in each of the 72 spans: ten years of daily
 * values from NASA POWER (a global model on a grid of roughly 50 km, free and
 * without a key), averaged per span, plus the day length worked out from the
 * latitude. Coarse, so it describes the district, not one street.
 */
import { SPAN_DAYS, dayOfYear, spanOfDate } from './spans';
import type { Climate, Marker, Past, SpanClimate } from './types';

const FIELDS = ['T2M', 'T2M_MAX', 'T2M_MIN', 'PRECTOTCORR', 'RH2M', 'WS2M', 'ALLSKY_SFC_SW_DWN', 'SNODP'] as const;
type Field = (typeof FIELDS)[number];
export type Daily = Record<Field, Record<string, number>>;

/** NASA POWER marks a missing value with -999. */
const ok = (v: number | undefined): v is number => typeof v === 'number' && v > -900;
const round = (v: number, places = 1) => {
  const k = 10 ** places;
  return Math.round(v * k) / k;
};
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

export function powerUrl(latitude: number, longitude: number, fromYear: number, toYear: number): string {
  const q = new URLSearchParams({
    parameters: FIELDS.join(','),
    community: 'AG',
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    start: `${fromYear}0101`,
    end: `${toYear}1231`,
    format: 'JSON',
  });
  return `https://power.larc.nasa.gov/api/temporal/daily/point?${q}`;
}

/** Hours of daylight on a day of the year at a latitude. */
export function dayLength(latitude: number, doy: number): number {
  const decl = 23.44 * Math.sin((2 * Math.PI * (284 + doy + 1)) / 365);
  const rad = Math.PI / 180;
  const x = -Math.tan(latitude * rad) * Math.tan(decl * rad);
  if (x <= -1) return 24;
  if (x >= 1) return 0;
  return round((2 * Math.acos(x)) / rad / 15, 2);
}

const KOPPEN_GROUP: Record<string, string> = {
  A: 'tropical',
  B: 'dry',
  C: 'temperate',
  D: 'continental',
  E: 'polar',
};
const KOPPEN_SECOND: Record<string, string> = {
  f: 'no dry season',
  m: 'monsoon',
  w: 'dry winter',
  s: 'dry summer',
  W: 'desert',
  S: 'steppe',
  T: 'tundra',
  F: 'ice cap',
};
const KOPPEN_THIRD: Record<string, string> = {
  a: 'hot summer',
  b: 'warm summer',
  c: 'cool summer',
  d: 'very cold winter',
  h: 'hot',
  k: 'cold',
};

/** Köppen-Geiger class from twelve monthly means (°C) and totals (mm). */
export function koppen(monthT: number[], monthRain: number[], latitude: number): { code: string; name: string } {
  const tYear = mean(monthT);
  const pYear = monthRain.reduce((a, b) => a + b, 0);
  const tHot = Math.max(...monthT);
  const tCold = Math.min(...monthT);
  const summer = latitude >= 0 ? [3, 4, 5, 6, 7, 8] : [9, 10, 11, 0, 1, 2];
  const winter = latitude >= 0 ? [9, 10, 11, 0, 1, 2] : [3, 4, 5, 6, 7, 8];
  const of = (idx: number[]) => idx.map((i) => monthRain[i]);
  const pSummer = of(summer).reduce((a, b) => a + b, 0);
  const pWinter = of(winter).reduce((a, b) => a + b, 0);
  const threshold = pWinter >= 0.7 * pYear ? 2 * tYear : pSummer >= 0.7 * pYear ? 2 * tYear + 28 : 2 * tYear + 14;

  let code: string;
  if (tHot <= 10) {
    code = tHot > 0 ? 'ET' : 'EF';
  } else if (pYear < 10 * threshold) {
    code = (pYear < 5 * threshold ? 'BW' : 'BS') + (tYear >= 18 ? 'h' : 'k');
  } else if (tCold >= 18) {
    const dry = Math.min(...monthRain);
    code = dry >= 60 ? 'Af' : dry >= 100 - pYear / 25 ? 'Am' : 'Aw';
  } else {
    const group = tCold > 0 ? 'C' : 'D';
    const summerDry = Math.min(...of(summer));
    const winterDry = Math.min(...of(winter));
    const summerWet = Math.max(...of(summer));
    const winterWet = Math.max(...of(winter));
    const drySummer = summerDry < 40 && summerDry < winterWet / 3;
    const dryWinter = winterDry < summerWet / 10;
    // Where both tests pass (a monsoon year with a dry spring), the half of the year with less rain decides.
    const second = drySummer && dryWinter ? (pSummer < pWinter ? 's' : 'w') : drySummer ? 's' : dryWinter ? 'w' : 'f';
    const warmMonths = monthT.filter((t) => t >= 10).length;
    const third = tHot >= 22 ? 'a' : warmMonths >= 4 ? 'b' : group === 'D' && tCold < -38 ? 'd' : 'c';
    code = group + second + third;
  }
  const parts = [KOPPEN_GROUP[code[0]], KOPPEN_SECOND[code[1]], code[2] ? KOPPEN_THIRD[code[2]] : null].filter(Boolean);
  return { code, name: parts.join(', ') };
}

const at = (spans: SpanClimate[], id: number) => spans[(((id - 1) % 72) + 72) % 72];

/** The turning points of the year, read off the span table. */
export function markers(spans: SpanClimate[]): Marker[] {
  const out: Marker[] = [];
  const by = (pick: (s: SpanClimate) => number, dir: 1 | -1) =>
    spans.reduce((best, s) => (dir * pick(s) > dir * pick(best) ? s : best), spans[0]);

  const warmest = by((s) => s.t, 1);
  const coldest = by((s) => s.t, -1);
  out.push({ key: 'warmest', label: 'Warmest days', span: warmest.id, detail: `mean ${warmest.t} °C, highs near ${warmest.hi} °C` });
  out.push({ key: 'coldest', label: 'Coldest days', span: coldest.id, detail: `mean ${coldest.t} °C, lows near ${coldest.lo} °C` });

  // Frost and snow are counted outward from the warmest span, so the same rule
  // works in both hemispheres.
  const forward = Array.from({ length: 72 }, (_, k) => at(spans, warmest.id + k));
  const firstFrost = forward.find((s) => s.frost >= 0.3);
  const lastFrost = [...forward].reverse().find((s) => s.frost >= 0.3);
  if (firstFrost && lastFrost) {
    out.push({ key: 'first-frost', label: 'Frost returns', span: firstFrost.id, detail: `nights below 0 °C on ${Math.round(firstFrost.frost * 10)} days in 10` });
    out.push({ key: 'last-frost', label: 'Last frosts', span: lastFrost.id, detail: `nights below 0 °C on ${Math.round(lastFrost.frost * 10)} days in 10; rarer after this` });
  }
  // The model gives the depth of snow where there is snow, even when most of its 50 km square is bare,
  // so snow counts as lying only in spans that are also cold enough for it to stay (mean at or below freezing).
  const lies = (s: SpanClimate) => s.snow >= 1 && s.t <= 0;
  const firstSnow = forward.find(lies);
  const lastSnow = [...forward].reverse().find(lies);
  if (firstSnow && lastSnow) {
    out.push({ key: 'first-snow', label: 'Snow starts to lie', span: firstSnow.id, detail: `${firstSnow.snow} cm on the ground on average` });
    out.push({ key: 'last-snow', label: 'Snow goes', span: lastSnow.id, detail: `${lastSnow.snow} cm left on average` });
  }

  const wettest = by((s) => s.rain, 1);
  const driest = by((s) => s.rain, -1);
  out.push({ key: 'wettest', label: 'Wettest days', span: wettest.id, detail: `${wettest.rain} mm in the span, rain on ${Math.round(wettest.wet * 10)} days in 10` });
  out.push({ key: 'driest', label: 'Driest days', span: driest.id, detail: `${driest.rain} mm in the span` });

  // A rainy season: one long run of spans well above the year's median, in a
  // year whose dry part is really dry.
  const sorted = spans.map((s) => s.rain).sort((a, b) => a - b);
  const median = sorted[36];
  const isWet = (s: SpanClimate) => s.rain >= Math.max(10, 1.5 * median);
  const wetCount = spans.filter(isWet).length;
  if (wetCount >= 8 && wetCount <= 50 && sorted[18] < 0.25 * sorted[54]) {
    // Longest run of wet spans, allowing one dry span inside it.
    let best = { start: 0, length: 0 };
    for (let i = 0; i < 72; i += 1) {
      if (!isWet(spans[i]) || isWet(at(spans, i))) continue; // start only where the span before is dry
      let length = 0;
      while (length < 72 && (isWet(at(spans, i + 1 + length)) || isWet(at(spans, i + 2 + length)))) length += 1;
      if (length > best.length) best = { start: i, length };
    }
    if (best.length >= 6) {
      const begin = spans[best.start];
      let end = at(spans, begin.id + best.length - 1);
      if (!isWet(end)) end = at(spans, end.id - 1);
      out.push({ key: 'rains-begin', label: 'Rains begin', span: begin.id, detail: `${begin.rain} mm in the span after ${at(spans, begin.id - 1).rain} mm` });
      out.push({ key: 'rains-end', label: 'Rains end', span: end.id, detail: `${end.rain} mm in the span, ${at(spans, end.id + 1).rain} mm in the next` });
    }
  }

  // The solstices fall on 21 June and 21 December wherever you are; which one is the long day depends on the hemisphere.
  const june = at(spans, spanOfDate(6, 21));
  const december = at(spans, spanOfDate(12, 21));
  const [longest, shortest] = june.light >= december.light ? [june, december] : [december, june];
  if (longest.light - shortest.light >= 0.5) {
    out.push({ key: 'longest-day', label: 'Longest days', span: longest.id, detail: `${round(longest.light)} h of daylight` });
    out.push({ key: 'shortest-day', label: 'Shortest days', span: shortest.id, detail: `${round(shortest.light)} h of daylight` });
  }

  // Steps are read off 25-day means: one five-day span over ten years jumps about too much to say where the year turns fastest.
  const around = (id: number) => [-2, -1, 0, 1, 2].reduce((sum, k) => sum + at(spans, id + k).t, 0) / 5;
  const step = (s: SpanClimate) => (around(s.id + 1) - around(s.id - 1)) / 2;
  const warming = by(step, 1);
  const cooling = by(step, -1);
  if (step(warming) >= 0.8) out.push({ key: 'warm-up', label: 'Fastest warming', span: warming.id, detail: `${round(step(warming))} °C warmer than the span before` });
  if (step(cooling) <= -0.8) out.push({ key: 'cool-down', label: 'Fastest cooling', span: cooling.id, detail: `${round(-step(cooling))} °C cooler than the span before` });

  const hot = forward.filter((s) => s.hot >= 0.5);
  if (hot.length && hot.length < 60) {
    const ids = new Set(hot.map((s) => s.id));
    const start = spans.find((s) => ids.has(s.id) && !ids.has(at(spans, s.id - 1).id));
    if (start) out.push({ key: 'heat', label: 'Heat sets in', span: start.id, detail: `highs reach 30 °C on ${Math.round(start.hot * 10)} days in 10` });
  }
  return out.sort((a, b) => a.span - b.span);
}

/** Turn ten years of daily values into the span table and its summaries. */
export function summarise(daily: Daily, latitude: number, elevation: number, fromYear: number, toYear: number): Climate {
  // One bucket of values per day of the year, per field.
  const buckets = Object.fromEntries(FIELDS.map((f) => [f, Array.from({ length: 365 }, () => [] as number[])])) as Record<Field, number[][]>;
  for (const field of FIELDS) {
    for (const [stamp, value] of Object.entries(daily[field] ?? {})) {
      if (!ok(value)) continue;
      buckets[field][dayOfYear(Number(stamp.slice(4, 6)), Number(stamp.slice(6, 8)))].push(value);
    }
  }
  const over = (field: Field, days: number[]) => days.flatMap((d) => buckets[field][d]);
  const share = (xs: number[], test: (x: number) => boolean) => (xs.length ? xs.filter(test).length / xs.length : 0);

  const spans: SpanClimate[] = SPAN_DAYS.map((days, i) => {
    const rainByDay = days.map((d) => mean(buckets.PRECTOTCORR[d]));
    return {
      id: i + 1,
      t: round(mean(over('T2M', days))),
      lo: round(mean(over('T2M_MIN', days))),
      hi: round(mean(over('T2M_MAX', days))),
      rain: round(rainByDay.reduce((a, b) => a + b, 0)),
      wet: round(share(over('PRECTOTCORR', days), (x) => x >= 1), 2),
      frost: round(share(over('T2M_MIN', days), (x) => x < 0), 2),
      hot: round(share(over('T2M_MAX', days), (x) => x >= 30), 2),
      snow: round(mean(over('SNODP', days))),
      humid: Math.round(mean(over('RH2M', days))),
      wind: round(mean(over('WS2M', days))),
      // MJ per m² per day to kWh.
      sun: round(mean(over('ALLSKY_SFC_SW_DWN', days)) / 3.6),
      light: dayLength(latitude, days[Math.floor(days.length / 2)]),
    };
  });

  const monthDays = Array.from({ length: 12 }, () => [] as number[]);
  for (let d = 0; d < 365; d += 1) {
    let m = 11;
    while (dayOfYear(m + 1, 1) > d) m -= 1;
    monthDays[m].push(d);
  }
  const monthT = monthDays.map((days) => round(mean(over('T2M', days))));
  const monthRain = monthDays.map((days) => round(days.reduce((a, d) => a + mean(buckets.PRECTOTCORR[d]), 0)));

  return {
    source: 'NASA POWER daily values',
    fromYear,
    toYear,
    elevation: Math.round(elevation),
    spans,
    monthT,
    monthRain,
    yearT: round(mean(monthT)),
    yearRain: Math.round(monthRain.reduce((a, b) => a + b, 0)),
    koppen: koppen(monthT, monthRain, latitude),
    markers: markers(spans),
  };
}

/** NASA POWER's daily record begins on 1 January 1981. */
export const PAST_FROM = 1981;
/** Years in each of the two periods that are compared. */
export const PAST_YEARS = 15;

/** Daily mean temperature only: a small answer (about 90 kB for fifteen years). */
export function pastUrl(latitude: number, longitude: number, fromYear: number, toYear: number): string {
  const q = new URLSearchParams({
    parameters: 'T2M',
    community: 'AG',
    latitude: latitude.toFixed(2),
    longitude: longitude.toFixed(2),
    start: `${fromYear}0101`,
    end: `${toYear}1231`,
    format: 'JSON',
  });
  return `https://power.larc.nasa.gov/api/temporal/daily/point?${q}`;
}

/** Mean temperature of each of the 72 spans over some years of daily values. Fails if a span has no values at all. */
export function spanMeans(t2m: Record<string, number>): number[] {
  const byDay = Array.from({ length: 365 }, () => [] as number[]);
  for (const [stamp, value] of Object.entries(t2m)) {
    if (ok(value)) byDay[dayOfYear(Number(stamp.slice(4, 6)), Number(stamp.slice(6, 8)))].push(value);
  }
  return SPAN_DAYS.map((days) => {
    const values = days.flatMap((d) => byDay[d]);
    if (!values.length) throw new Error('the earlier weather record has gaps');
    return round(mean(values), 2);
  });
}

export function summarisePast(then: Record<string, number>, now: Record<string, number>, thenYears: [number, number], nowYears: [number, number]): Past {
  return { source: 'NASA POWER daily values', thenYears, nowYears, then: spanMeans(then), now: spanMeans(now) };
}
