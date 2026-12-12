/**
 * The portrait of a place written out as plain text tables, the form in which
 * it is handed to the writing models. Compact on purpose: the whole year for
 * one place is about four thousand tokens, and each of the four writing
 * passes is given only the rows for its own spans.
 */
import { spanRange } from './spans';
import type { Holiday, Portrait, Sighting, SpanClimate, SpanInfo } from './types';
import { localise, measures, unitsFor, type Measures } from './units';

const coord = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(2)}°${v >= 0 ? pos : neg}`;
const pct = (share: number) => (share >= 0.005 ? `${Math.round(share * 100)}%` : '–');

export function placeLine(p: Portrait): string {
  const { place, climate } = p;
  const m = measures(unitsFor(place.countryCode));
  const where = [place.name, place.region, place.country].filter(Boolean).join(', ');
  const parts = [where, `${coord(place.latitude, 'N', 'S')} ${coord(place.longitude, 'E', 'W')}`];
  if (climate) {
    parts.push(`${m.height(climate.elevation)} ${m.heightUnit} above sea level`);
    parts.push(`climate ${climate.koppen.code} (${climate.koppen.name})`);
    parts.push(`year mean ${m.temp(climate.yearT)} ${m.tempUnit}, ${m.rain(climate.yearRain)} ${m.rainUnit} of rain`);
  }
  return parts.join(' · ');
}

const weatherHead = (m: Measures) =>
  `span | dates | mean / night low / day high ${m.tempUnit} | rain ${m.rainUnit} (days with rain) | frost nights | days reaching ${m.hot} | snow lying ${m.depthUnit} | daylight h | sun kWh/m² | wind ${m.speedUnit} | humidity %`;

function weatherRow(s: SpanClimate, info: SpanInfo, m: Measures): string {
  return [
    s.id,
    info.dates,
    `${m.temp(s.t)} / ${m.temp(s.lo)} / ${m.temp(s.hi)}`,
    `${m.rain(s.rain)} (${pct(s.wet)})`,
    pct(s.frost),
    pct(s.hot),
    s.snow >= 0.1 ? m.depth(s.snow) : '–',
    s.light.toFixed(1),
    s.sun,
    m.speed(s.wind),
    s.humid,
  ].join(' | ');
}

function sightingRow(s: Sighting): string {
  const names = [s.local, s.english && s.english !== s.local ? s.english : null, s.name].filter(Boolean).join(' / ');
  const when = s.peak ? `peak span ${s.peak}, at least half the peak in spans ${s.from}–${s.to}` : `most records in month ${s.month}`;
  return `${names} · ${s.group} · ${s.count} records · ${when}`;
}

const holidayRow = (h: Holiday) => `span ${h.span} · ${h.date.slice(5)} · ${h.local}${h.english !== h.local ? ` / ${h.english}` : ''}`;

/** Does a species' window (which may run over the new year) touch any of these spans? */
function touches(s: Sighting, ids: Set<number>, monthsOf: (id: number) => number): boolean {
  if (s.peak && s.from && s.to) return spanRange(s.from, s.to).some((id) => ids.has(id));
  return [...ids].some((id) => monthsOf(id) === s.month);
}

/**
 * The sheet for the whole year, or for a run of spans when `only` is given
 * (with one span of weather either side, so a change can be seen).
 */
export function sheet(p: Portrait, only?: number[]): string {
  const ids = new Set(only ?? p.spans.map((s) => s.id));
  const shown = new Set(only ? [...ids].flatMap((id) => [((id + 70) % 72) + 1, id, (id % 72) + 1]) : ids);
  const units = unitsFor(p.place.countryCode);
  const m = measures(units);
  const out: string[] = ['PLACE', placeLine(p), '', `UNITS: ${m.note}`, ''];

  if (p.climate) {
    const c = p.climate;
    out.push(`USUAL WEATHER, means of ${c.fromYear}–${c.toYear} from a model on a grid of about 50 km (${c.source})`, weatherHead(m));
    for (const s of c.spans) if (shown.has(s.id)) out.push(weatherRow(s, p.spans[s.id - 1], m));
    const marks = c.markers.filter((m) => ids.has(m.span));
    if (marks.length) {
      out.push('', 'TURNING POINTS');
      for (const mark of marks) out.push(`span ${mark.span} · ${mark.label}: ${localise(mark.detail, units)}`);
    }
  } else {
    out.push('USUAL WEATHER: not available for this place. Spans and their dates:');
    for (const s of p.spans) if (ids.has(s.id)) out.push(`${s.id} | ${s.dates}`);
  }

  if (p.nature) {
    const n = p.nature;
    const rows = n.seasonal.filter((s) => touches(s, ids, (id) => p.spans[id - 1].fromMonth));
    out.push(
      '',
      `SIGHTINGS within ${m.distance(n.radiusKm)} ${m.distanceUnit} (${n.source}; ${n.species} species on record). They show what people photographed, so common and showy things are over-counted and much is missing.`,
      `Seasonal species, as ${p.language.name} name / English name / scientific name:`,
      ...rows.map(sightingRow),
    );
    if (!only) out.push(`Recorded all year: ${n.common.map((c) => c.english ?? c.name).join(', ')}.`);
  } else {
    out.push('', 'SIGHTINGS: none available for this place.');
  }

  const holidays = p.holidays.filter((h) => ids.has(h.span));
  if (holidays.length) out.push('', `PUBLIC HOLIDAYS this year`, ...holidays.map(holidayRow));
  return out.join('\n');
}
