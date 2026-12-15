/**
 * Writes a calendar from a place's records by rules alone: no language model,
 * no account, no cost, and done in a few thousandths of a second, so a
 * visitor has all 72 names the moment the records arrive. It runs in the
 * browser as well as on the server.
 *
 * Every span is named after one thing the records show happening in it,
 * chosen in this order:
 *   1. a turning point of the year (last frost, the rains begin, longest day);
 *   2. a plant or animal whose sightings bunch around these days;
 *   3. a threshold the usual weather or the day length crosses here;
 *   4. failing all of those, how these days differ from the ones before.
 * No name is used twice, and nothing is said that the records do not hold: a
 * sighting says "is about", never "arrives" or "flowers", because a count of
 * records cannot tell those apart.
 *
 * The wording is plainer than a person or a model would write. It is a first
 * draft with the record beside every entry.
 */
import { FALLBACK_DESIGN, spanColours } from './colour';
import type { Made } from './make';
import type { Draft, Writers } from './models';
import type { CalendarPlan, Design, Marker, Portrait, Season, Sighting, SpanClimate, SpanInfo, SubjectKind } from './types';
import { localise, measures, unitsFor, type Measures } from './units';

/** A species needs at least this many records near the place before a span is named after it. */
export const MIN_RECORDS = 5;
/**
 * And its share of the records in its best month must be at least this many times its usual share. Lower than that
 * and it is mostly a resident that stands out when little else is being recorded (a town pigeon in December).
 */
export const MIN_LIFT = 3.5;
/** At most this many spans are named after living things, and at most two in any fifteen days, so the year keeps its weather and its light. */
export const MOST_SIGHTINGS = 30;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ANIMALS = new Set(['bird', 'insect', 'mammal', 'amphibian', 'reptile', 'fish', 'spider', 'mollusc']);

interface Pick {
  /** What sort of thing it is named after; two neighbours of one sort are avoided where there is a choice. */
  key: string;
  kind: SubjectKind;
  name: string;
  line: string;
  basis: string;
}

/** Which turning point keeps a span when two fall in the same one. */
const MARKER_RANK = ['longest-day', 'shortest-day', 'warmest', 'coldest', 'last-frost', 'first-frost', 'rains-begin', 'rains-end', 'first-snow', 'last-snow', 'heat', 'wettest', 'driest', 'warm-up', 'cool-down'];

/** What can be said of a sighting from counts alone, two wordings per group so a run of birds does not read the same. */
const SEEN: Record<string, [string, string]> = {
  plant: ['shows', 'is noticed most'],
  // Lichens are counted with the fungi, so nothing is said about coming up.
  fungus: ['is found', 'is seen most'],
  insect: ['is out', 'is seen most'],
  bird: ['is about', 'is seen most'],
};
const SEEN_OTHER: [string, string] = ['is about', 'is seen most'];

const wrap = (i: number) => ((i % 72) + 72) % 72;

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** The month (0 to 11) and day in the middle of a span. */
function middle(span: SpanInfo): { month: number; day: number } {
  const day = span.fromDay + 2;
  const length = MONTH_DAYS[span.fromMonth - 1];
  return day > length ? { month: span.fromMonth % 12, day: day - length } : { month: span.fromMonth - 1, day };
}

/** "early June", "mid-June", "late June", by the middle day of the span. */
function when(span: SpanInfo): string {
  const { month, day } = middle(span);
  return day <= 10 ? `early ${MONTHS[month]}` : day <= 20 ? `mid-${MONTHS[month]}` : `late ${MONTHS[month]}`;
}

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Each value averaged with `reach` neighbours on either side, going round the year. */
function smooth(v: number[], reach: number): number[] {
  return v.map((_, i) => {
    let sum = 0;
    for (let k = -reach; k <= reach; k += 1) sum += v[wrap(i + k)];
    return sum / (2 * reach + 1);
  });
}

/** The spans a sighting may name, nearest its peak first, kept inside the weeks its records reach half their peak. */
function reach(s: Sighting): number[] {
  if (!s.peak) return [];
  const from = s.from ?? s.peak;
  const to = s.to ?? s.peak;
  const width = wrap(to - from);
  const inside = (id: number) => wrap(id - from) <= width;
  const out = [s.peak];
  for (let k = 1; k <= 3; k += 1) {
    for (const id of [wrap(s.peak - 1 + k) + 1, wrap(s.peak - 1 - k) + 1]) if (inside(id) && !out.includes(id)) out.push(id);
  }
  return out;
}

export function writeByRules(p: Portrait): Made {
  const m = measures(unitsFor(p.place.countryCode));
  const spans = p.climate?.spans ?? null;
  const at = (id: number): SpanClimate => spans![wrap(id - 1)];

  const temp = (c: number) => `${Math.round(m.temp(c))} ${m.tempUnit}`;
  const rain = (mm: number) => `${m.units === 'metric' && mm >= 10 ? Math.round(mm) : m.rain(mm)} ${m.rainUnit}`;
  const inTen = (share: number) => Math.round(share * 10);
  const around = (c: SpanClimate) => `Days reach about ${temp(c.hi)} and nights about ${temp(c.lo)}, with about ${rain(c.rain)} of rain.`;
  const usual = (c: SpanClimate) =>
    `the usual of ${p.climate!.fromYear}–${p.climate!.toYear}, high ${temp(c.hi)}, low ${temp(c.lo)}, ${rain(c.rain)} of rain, ${c.light.toFixed(1)} h of daylight`;

  // Wobbles from one five-day span to the next are noise in a ten-year mean, so thresholds and trends are read off
  // curves averaged over fifteen days (highs, lows) and twenty-five days (the trend, the rain).
  const SPAN = 365 / 72;
  const highs = spans ? smooth(spans.map((c) => m.temp(c.hi)), 1) : [];
  const lows = spans ? smooth(spans.map((c) => m.temp(c.lo)), 1) : [];
  const means = spans ? smooth(spans.map((c) => c.t), 2) : [];
  /** °C a day: above zero where the year is warming. */
  const trend = means.map((_, i) => (means[wrap(i + 1)] - means[wrap(i - 1)]) / (2 * SPAN));
  // A round number is only "reached" on the way up from the coldest days to the warmest, and only "fallen below" on
  // the way down. A mild spell in a ten-year mean (Berlin's nights rise for a week in mid-December) is not a season.
  const coldest = means.indexOf(Math.min(...means));
  const toWarmest = (means.indexOf(Math.max(...means)) - coldest + 72) % 72;
  const warmingHalf = (id: number) => (id - 1 - coldest + 72) % 72 < toWarmest;
  const rains = spans ? smooth(spans.map((c) => c.rain), 2) : [];
  const rainMean = rains.reduce((a, b) => a + b, 0) / 72 || 0;

  const picks = new Map<number, Pick>();
  const used = new Set<string>();
  const take = (id: number, pick: Pick) => {
    picks.set(id, pick);
    used.add(pick.name.toLowerCase());
  };

  // 1. Turning points of the year keep their own span.
  const marker = (mark: Marker): Pick => {
    const c = at(mark.span);
    const before = at(mark.span - 1);
    const after = at(mark.span + 1);
    // The usual figures already give the day length; don't say it twice.
    const light = mark.key === 'longest-day' || mark.key === 'shortest-day';
    const basis = `${usual(c)}; ${light ? 'day length worked out from the latitude' : localise(mark.detail, m.units)}`;
    const made = (kind: SubjectKind, name: string, line: string): Pick => ({ key: mark.key, kind, name, line, basis });
    switch (mark.key) {
      case 'warmest':
        return made('weather', 'The warmest days', `Days reach about ${temp(c.hi)} and nights stay near ${temp(c.lo)}: the warmest five days of the usual year.`);
      case 'coldest':
        return made('weather', 'The coldest days', `Days reach about ${temp(c.hi)} and nights fall to about ${temp(c.lo)}: the coldest five days of the usual year.`);
      case 'first-frost':
        return made('weather', 'Frost returns', `Nights fall below freezing on about ${inTen(c.frost)} in 10, for the first time since the warm part of the year.`);
      case 'last-frost':
        return made('weather', 'The last frosts', `Nights still fall below freezing on about ${inTen(c.frost)} in 10. After these days frost is rare.`);
      case 'first-snow':
        return made('weather', 'Snow starts to lie', `The weather model shows snow staying on the ground from about now, with days and nights averaging ${temp(c.t)}.`);
      case 'last-snow':
        return made('weather', 'The snow goes', `The weather model shows the last lying snow around now. After these days the ground is usually clear.`);
      case 'wettest':
        return made('water', 'The wettest days', `About ${rain(c.rain)} falls in these days, with rain on ${inTen(c.wet)} days in 10: more than at any other time of year.`);
      case 'driest':
        return made('water', 'The driest days', `About ${rain(c.rain)} falls in these days: less than at any other time of year.`);
      case 'rains-begin':
        return made('water', 'The rains begin', `About ${rain(c.rain)} falls in these days, after ${rain(before.rain)} in the five before.`);
      case 'rains-end':
        return made('water', 'The rains end', `About ${rain(c.rain)} still falls in these days. The next five bring ${rain(after.rain)}.`);
      case 'longest-day':
        return made('light', 'The longest days', `${c.light.toFixed(1)} hours between sunrise and sunset, the most of the year. ${around(c)}`);
      case 'shortest-day':
        return made('light', 'The shortest days', `${c.light.toFixed(1)} hours between sunrise and sunset, the fewest of the year. ${around(c)}`);
      case 'warm-up':
        return made('weather', 'The fastest warming', `The year warms fastest here, by about ${m.tempStep(Math.abs(trend[mark.span - 1]) * SPAN)} ${m.tempUnit} every five days. Days reach about ${temp(c.hi)}.`);
      case 'cool-down':
        return made('weather', 'The fastest cooling', `The year cools fastest here, by about ${m.tempStep(Math.abs(trend[mark.span - 1]) * SPAN)} ${m.tempUnit} every five days. Days reach about ${temp(c.hi)}.`);
      default:
        return made('weather', 'Heat sets in', `Days reach ${m.hot} on about ${inTen(c.hot)} in 10 from here on. Nights stay near ${temp(c.lo)}.`);
    }
  };
  if (spans) {
    const ranked = [...p.climate!.markers].sort((a, b) => MARKER_RANK.indexOf(a.key) - MARKER_RANK.indexOf(b.key));
    for (const mark of ranked) if (!picks.has(mark.span)) take(mark.span, marker(mark));
  }

  // 2. Plants and animals whose records bunch at one time of year, the strongest first, each in the free span nearest its peak.
  // The most recorded come first: they are the ones a person living there is likeliest to know. One without a common name is left out.
  const told = new Map<string, number>();
  const perTerm = new Map<number, number>();
  const sightings = [...(p.nature?.seasonal ?? [])]
    .filter((s) => s.peak && s.count >= MIN_RECORDS && s.lift >= MIN_LIFT && (s.english || s.local))
    .sort((a, b) => b.count - a.count || b.lift - a.lift);
  let leading: Sighting | null = null;
  let seen = 0;
  for (const s of sightings) {
    if (seen >= MOST_SIGHTINGS) break;
    const id = reach(s).find((span) => !picks.has(span) && (perTerm.get(p.spans[span - 1].term) ?? 0) < 2);
    if (!id) continue;
    const common = capital(s.english ?? s.local!);
    const turn = told.get(s.group) ?? 0;
    const name = `${common} ${(SEEN[s.group] ?? SEEN_OTHER)[turn % 2]}`;
    if (used.has(name.toLowerCase())) continue;
    told.set(s.group, turn + 1);
    perTerm.set(p.spans[id - 1].term, (perTerm.get(p.spans[id - 1].term) ?? 0) + 1);
    seen += 1;
    leading ??= s;
    const local = s.local && s.local.toLowerCase() !== common.toLowerCase() ? ` Its name here: ${s.local}.` : '';
    const distance = `${m.distance(p.nature!.radiusKm)} ${m.distanceUnit}`;
    const records = `${s.count.toLocaleString('en-GB')} records within ${distance}`;
    // Two true things can be said, depending on how the species was placed: its share of all records is highest in
    // its best month, or (placed by its weekly counts in another month) its own records peak about now.
    const fact =
      middle(p.spans[id - 1]).month === s.month - 1
        ? `It takes a larger share of what people record here in ${MONTHS[s.month - 1]} than in any other month (${records}).`
        : `Its records are at their most around these days (${records}).`;
    take(id, {
      key: `seen-${s.group}`,
      kind: s.group === 'plant' || s.group === 'fungus' ? 'plant' : 'animal',
      name,
      line: `${fact}${local}${spans ? ` ${around(at(id))}` : ''}`,
      basis: `${s.name}, ${records}, ${s.lift} times its usual share in ${MONTHS[s.month - 1]}`,
    });
  }

  // 3 and 4. Every span still free is named after what the usual weather or the light does in it.
  const best = (pick: (c: SpanClimate) => number, dir: 1 | -1) => spans!.reduce((b, c) => (dir * pick(c) > dir * pick(b) ? c : b), spans![0]);
  const range = (pick: (c: SpanClimate) => number) => pick(best(pick, 1)) - pick(best(pick, -1));
  const extremes = new Map<number, Pick[]>();
  if (spans) {
    const add = (c: SpanClimate, pick: Pick) => extremes.set(c.id, [...(extremes.get(c.id) ?? []), pick]);
    const basisOf = (c: SpanClimate) => usual(c);
    if (range((c) => c.sun) >= 1) {
      const hi = best((c) => c.sun, 1);
      const lo = best((c) => c.sun, -1);
      add(hi, { key: 'sun', kind: 'sky', name: 'The sunniest days', line: `About ${hi.sun} kWh of sunlight reaches each square metre a day, the most of the year. ${around(hi)}`, basis: basisOf(hi) });
      add(lo, { key: 'sun', kind: 'sky', name: 'The dimmest days', line: `About ${lo.sun} kWh of sunlight reaches each square metre a day, the least of the year. ${around(lo)}`, basis: basisOf(lo) });
    }
    if (range((c) => c.wind) >= 0.8) {
      const hi = best((c) => c.wind, 1);
      const lo = best((c) => c.wind, -1);
      add(hi, { key: 'wind', kind: 'weather', name: 'The windiest days', line: `Wind averages ${m.speed(hi.wind)} ${m.speedUnit}, the most of the year. ${around(hi)}`, basis: basisOf(hi) });
      add(lo, { key: 'wind', kind: 'weather', name: 'The stillest days', line: `Wind averages ${m.speed(lo.wind)} ${m.speedUnit}, the least of the year. ${around(lo)}`, basis: basisOf(lo) });
    }
    if (range((c) => c.humid) >= 10) {
      const hi = best((c) => c.humid, 1);
      const lo = best((c) => c.humid, -1);
      add(hi, { key: 'air', kind: 'weather', name: 'The dampest air', line: `Humidity averages ${hi.humid} %, the highest of the year. ${around(hi)}`, basis: basisOf(hi) });
      add(lo, { key: 'air', kind: 'weather', name: 'The driest air', line: `Humidity averages ${lo.humid} %, the lowest of the year. ${around(lo)}`, basis: basisOf(lo) });
    }
  }

  const step = m.units === 'us' ? 10 : 5;
  const lightRange = spans ? range((c) => c.light) : 0;
  /** A state of the weather names a span only where it marks out part of the year, not where it holds for most of it. */
  const marksOut = (test: (c: SpanClimate) => boolean) => spans!.filter(test).length <= 36;
  const frosty = (c: SpanClimate) => c.frost >= 0.5;
  const hot = (c: SpanClimate) => c.hot >= 0.5;
  const rainy = (c: SpanClimate) => c.wet >= 0.6;
  const dry = (c: SpanClimate) => c.wet <= 0.1;
  const states = spans ? { frosty: marksOut(frosty), hot: marksOut(hot), rainy: marksOut(rainy), dry: marksOut(dry) } : null;
  const candidates = (id: number): { pick: Pick; score: number }[] => {
    const c = at(id);
    const before = at(id - 1);
    const span = p.spans[id - 1];
    const basis = usual(c);
    const out: { pick: Pick; score: number }[] = [];

    // The usual high, then the usual low, crossing a round number.
    const crossing = (now: number, was: number, by: number) => {
      const a = Math.floor(was / by);
      const b = Math.floor(now / by);
      return a === b ? null : { up: b > a, value: Math.max(a, b) * by };
    };
    const rising = trend[id - 1] > 0;
    const inStep = rising === warmingHalf(id);
    const hi = crossing(highs[id - 1], highs[wrap(id - 2)], step);
    if (hi && inStep && hi.up === rising) {
      out.push({
        score: 60,
        pick: {
          key: 'high',
          kind: 'weather',
          name: hi.up ? `Days reach ${hi.value} ${m.tempUnit}` : `Days fall below ${hi.value} ${m.tempUnit}`,
          line: `Taken over fifteen days, the usual high ${hi.up ? 'passes' : 'drops under'} ${hi.value} ${m.tempUnit} about now. These days reach about ${temp(c.hi)}, and nights about ${temp(c.lo)}.`,
          basis,
        },
      });
    }
    const lo = crossing(lows[id - 1], lows[wrap(id - 2)], step);
    if (lo && inStep && lo.up === rising) {
      const freezing = m.units === 'metric' && lo.value === 0;
      out.push({
        score: 55,
        pick: {
          key: 'low',
          kind: 'weather',
          name: freezing ? (lo.up ? 'Nights stay above freezing' : 'Nights fall below freezing') : lo.up ? `Nights stay above ${lo.value} ${m.tempUnit}` : `Nights fall below ${lo.value} ${m.tempUnit}`,
          line: `Taken over fifteen days, the usual night ${lo.up ? 'stops falling below' : 'starts falling below'} ${lo.value} ${m.tempUnit} about now. These nights reach about ${temp(c.lo)}, and days about ${temp(c.hi)}.`,
          basis,
        },
      });
    }
    for (const pick of extremes.get(id) ?? []) out.push({ score: 50, pick });

    // The day length crossing a whole hour, where the days change length enough to notice.
    const hours = lightRange >= 1 ? crossing(c.light, before.light, 1) : null;
    const minutes = Math.round((Math.abs(c.light - before.light) * 60) / (365 / 72));
    // Near the longest and shortest days the day length barely moves, and passing a whole hour there means nothing.
    if (hours && minutes >= 1) {
      const whole = hours.value;
      out.push({
        score: 40,
        pick: {
          key: 'light',
          kind: 'light',
          name: whole === 12 ? (hours.up ? 'Day outlasts night' : 'Night outlasts day') : hours.up ? `Daylight passes ${whole} hours` : `Daylight falls under ${whole} hours`,
          line: `${c.light.toFixed(1)} hours between sunrise and sunset, about ${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ${hours.up ? 'more' : 'fewer'} each day. ${around(c)}`,
          basis: `${basis}; day length worked out from the latitude`,
        },
      });
    }

    // The middle of a spell clearly wetter or drier than the year's average, read off the 25-day curve.
    const r = (k: number) => rains[wrap(id - 1 + k)];
    const share = rainMean ? Math.round((r(0) / rainMean - 1) * 100) : 0;
    if (r(0) > r(-1) && r(0) >= r(1) && r(0) >= r(-2) && r(0) >= r(2) && share >= 20) {
      out.push({ score: 30, pick: { key: 'rain', kind: 'water', name: `A wet spell in ${when(span)}`, line: `About ${rain(c.rain)} falls in these days. Over the 25 days around them the usual rain is ${share} % above the year's average.`, basis } });
    } else if (r(0) < r(-1) && r(0) <= r(1) && r(0) <= r(-2) && r(0) <= r(2) && share <= -20) {
      out.push({ score: 30, pick: { key: 'rain', kind: 'water', name: `A dry spell in ${when(span)}`, line: `About ${rain(c.rain)} falls in these days. Over the 25 days around them the usual rain is ${-share} % below the year's average.`, basis } });
    }

    // Nothing crosses anything here: say what these days are like, and which way the year is going.
    const change = trend[id - 1] * SPAN;
    const at_ = when(span);
    // Warming in the half of the year that cools, or the other way round: a spell, not the direction of the year.
    const against = Math.abs(change) >= 0.12 && change > 0 !== warmingHalf(id);
    const [first, second, key]: [string, string, string] =
      states!.frosty && frosty(c)
        ? [`Frosty nights in ${at_}`, `Frost holds in ${at_}`, 'frost']
        : states!.hot && hot(c)
          ? [`Hot days in ${at_}`, `Heat holds in ${at_}`, 'hot']
          : states!.rainy && rainy(c)
            ? [`Rainy days in ${at_}`, `Rain keeps on in ${at_}`, 'wet']
            : states!.dry && dry(c)
              ? [`Dry days in ${at_}`, `Dry weather holds in ${at_}`, 'dry']
              : change >= 0.12
                ? against
                  ? [`A mild spell in ${at_}`, `Milder again in ${at_}`, 'mild']
                  : [`Warming through ${at_}`, `Still warming in ${at_}`, 'warming']
                : change <= -0.12
                  ? against
                    ? [`A cool spell in ${at_}`, `Cooler again in ${at_}`, 'cool']
                    : [`Cooling through ${at_}`, `Still cooling in ${at_}`, 'cooling']
                  : share >= 15
                    ? [`Heavier rain in ${at_}`, `Rain stays heavy in ${at_}`, 'heavier']
                    : share <= -15
                      ? [`Lighter rain in ${at_}`, `Rain stays light in ${at_}`, 'lighter']
                      : [`Steady days in ${at_}`, `Little change in ${at_}`, 'steady'];
    const steady = `${around(c)} ${Math.abs(change) < 0.12 ? 'The year is hardly warming or cooling here.' : against ? `Against the season, the ten-year record runs about ${m.tempStep(Math.abs(change))} ${m.tempUnit} ${change > 0 ? 'warmer' : 'cooler'} every five days here.` : `The year is ${change > 0 ? 'warming' : 'cooling'} by about ${m.tempStep(Math.abs(change))} ${m.tempUnit} every five days.`}`;
    out.push({ score: 10, pick: { key, kind: 'weather', name: first, line: steady, basis } }, { score: 9, pick: { key, kind: 'weather', name: second, line: steady, basis } });
    return out;
  };

  for (let id = 1; id <= 72; id += 1) {
    if (picks.has(id)) continue;
    const span = p.spans[id - 1];
    if (!spans) {
      take(id, { key: 'none', kind: 'light', name: `Nothing on record for ${span.dates}`, line: 'The weather record could not be read for this place, and no sighting peaks in these days.', basis: 'no record for this span' });
      continue;
    }
    const neighbours = [picks.get(wrap(id - 2) + 1)?.key, picks.get(wrap(id) + 1)?.key];
    const choice = candidates(id)
      .filter((c) => !used.has(c.pick.name.toLowerCase()))
      .map((c) => ({ ...c, score: c.score - (neighbours.includes(c.pick.key) ? 25 : 0) }))
      .sort((a, b) => b.score - a.score)[0];
    const c = at(id);
    take(id, choice?.pick ?? { key: 'plain', kind: 'weather', name: `${span.dates}: about ${temp(c.hi)} by day`, line: around(c), basis: usual(c) });
  }

  // Public holidays are added to the entry whose days hold them.
  for (const h of p.holidays) {
    const pick = picks.get(h.span);
    if (!pick || pick.line.includes('Public holiday')) continue;
    const day = new Date(`${h.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
    const local = h.local && h.local !== h.english ? ` (${h.local})` : '';
    pick.line = `${pick.line} Public holiday: ${h.english || h.local}${local}, ${day}.`;
  }

  // Greens for the quarter that begins in February in the north; turned half a year round south of the equator.
  const q = FALLBACK_DESIGN.quarters;
  const design: Design = {
    ...FALLBACK_DESIGN,
    quarters: p.place.latitude < 0 ? [q[2], q[3], q[0], q[1]] : q,
    motif: leading
      ? `${leading.english ?? leading.local ?? leading.name}, the most telling of the seasonal sightings near ${p.place.name}. The colours are the site's own; a language model, when one writes the calendar, picks them from the place.`
      : `No plant or animal stood out in the records near ${p.place.name}, so no motif was chosen. The colours are the site's own.`,
  };
  const colours = spanColours(design, spans);

  const seasons: Season[] = Array.from({ length: 72 }, (_, i) => {
    const pick = picks.get(i + 1)!;
    return { id: i + 1, name: pick.name, english: pick.name, line: pick.line, basis: pick.basis, kind: pick.kind, colour: colours[i] };
  });

  const named = seasons.filter((s) => s.kind === 'plant' || s.kind === 'animal').length;
  const character: string[] = [];
  if (p.climate) {
    const c = p.climate;
    const warmest = c.markers.find((x) => x.key === 'warmest');
    const coldest = c.markers.find((x) => x.key === 'coldest');
    const light = c.spans.map((s) => s.light);
    const yearRain = m.units === 'us' ? m.rain(c.yearRain).toFixed(1) : Math.round(c.yearRain).toLocaleString('en-GB');
    character.push(`${capital(c.koppen.name)}: ${temp(c.yearT)} on average, with about ${yearRain} ${m.rainUnit} of rain and snow in a year.`);
    if (warmest && coldest) character.push(`The warmest days come around ${p.spans[warmest.span - 1].dates} and the coldest around ${p.spans[coldest.span - 1].dates}; daylight runs from ${Math.min(...light).toFixed(1)} to ${Math.max(...light).toFixed(1)} hours.`);
  }
  if (p.nature) character.push(`${p.nature.species.toLocaleString('en-GB')} species have been recorded within ${m.distance(p.nature.radiusKm)} ${m.distanceUnit}, and ${named} of them name a season here.`);
  character.push('Written by rules straight from these records, not by a person or a language model.');

  const plan: CalendarPlan = {
    language: 'English',
    title: `The year in ${p.place.name}`,
    titleEnglish: `The year in ${p.place.name}`,
    character: character.join(' '),
    terms: Array.from({ length: 24 }, (_, i) => {
      const first = p.spans[i * 3];
      const name = `From ${first.fromDay} ${MONTHS[first.fromMonth - 1]}`;
      return { name, english: name };
    }),
    subjects: seasons.map((s) => ({ id: s.id, kind: s.kind, subject: s.name })),
    design,
  };
  return { plan, seasons };
}

/** The same rules in the shape the saving route expects, so a calendar can be kept without a writing service. */
export function rulesWriters(): Writers {
  const made = new WeakMap<Portrait, Made>();
  const of = (p: Portrait) => made.get(p) ?? made.set(p, writeByRules(p)).get(p)!;
  return {
    async plan(p) {
      return of(p).plan;
    },
    async write(p, _plan, ids, onDraft) {
      const drafts: Draft[] = of(p)
        .seasons.filter((s) => ids.includes(s.id))
        .map(({ id, name, english, line, basis }) => ({ id, name, english, line, basis }));
      drafts.forEach(onDraft);
      return drafts;
    },
    // Rules give one wording for a set of records; other wordings need a writing service.
    async reword() {
      return [];
    },
    async check() {
      return [];
    },
  };
}
