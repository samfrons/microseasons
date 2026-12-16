'use client';

/**
 * A place's 72 seasons, shown the moment its records arrive: the season it is
 * in now, the whole year as a wheel, how far the year has moved in thirty
 * years, the next few seasons, and all 72 behind one fold. The names are
 * written in the browser by rules (src/lib/almanac/rules.ts), so nothing here
 * waits on a writing service or an account.
 */
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { Fold } from '@/components/Commons/Fold';
import { NearView } from '@/components/Commons/NearView';
import { inkOn } from '@/lib/almanac/colour';
import type { Made } from '@/lib/almanac/make';
import { SPAN_LENGTH, daysText, shiftText, shifts, smooth, yearShift, type Shift } from '@/lib/almanac/shift';
import type { Past, Season, SpanInfo } from '@/lib/almanac/types';
import { measures, type Measures, type Units } from '@/lib/almanac/units';
import { ACID, INK, INK_2, INK_3, LINE, SOFT } from '@/lib/design';
import { YearWheel } from './YearWheel';
import { ResearchLinks } from './ResearchLinks';
import { MONTHS, fromFeb4, label, spanOn } from './ui';

// Its code is fetched with its records, when the reader comes near it.
// While its code is on the way the section's place and its id are held, so the page does not jump and a link to #ties still lands.
const Ties = dynamic(() => import('./Ties').then((m) => m.Ties), { ssr: false, loading: () => <div id="ties" aria-busy="true" style={{ minHeight: 320, scrollMarginTop: 90 }} /> });

const years = (y: [number, number]) => `${y[0]}–${y[1]}`;

/** One season in full: its days, its name, what happens, how it has moved, and the record it rests on. */
function Entry({ season, span, shift, past, m, anchor }: { season: Season; span: SpanInfo; shift: Shift | null; past: Past | null; m: Measures; anchor?: boolean }) {
  return (
    <li id={anchor ? `s-${season.id}` : undefined} className="grid min-w-0 scroll-mt-28 grid-cols-[auto_minmax(0,1fr)] gap-x-3 py-5" style={{ borderTop: `1px solid ${LINE}` }}>
      <span aria-hidden className="mt-1 inline-block h-4 w-4 shrink-0 rounded-full" style={{ background: season.colour, border: `1px solid ${INK}` }} />
      <div className="min-w-0">
        <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>
          {String(season.id).padStart(2, '0')} · {span.dates}
        </p>
        <h4 className="text-[clamp(1.2rem,2.2vw,1.6rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.025em', lineHeight: 1.15, margin: '4px 0 0' }}>
          {season.name}
        </h4>
        <p className="[overflow-wrap:anywhere]" style={{ margin: '8px 0 0', maxWidth: '64ch', fontSize: 16, lineHeight: 1.55 }}>{season.line}</p>
        {shift && past && (
          <p className="[overflow-wrap:anywhere]" style={{ margin: '8px 0 0', maxWidth: '64ch', fontSize: 15, lineHeight: 1.5 }}>
            <span style={{ ...label, color: INK_2 }}>Then and now · </span>
            {shiftText(shift, past, m)}
          </p>
        )}
        <p className="[overflow-wrap:anywhere]" style={{ margin: '8px 0 0', maxWidth: '70ch', fontSize: 13, lineHeight: 1.5, color: INK_2 }}>
          From the record: {season.basis}. Same days in Japan: {span.classic}.
        </p>
      </div>
    </li>
  );
}

function Figure({ value, what }: { value: string; what: string }) {
  return (
    <div className="min-w-0" style={{ background: SOFT, borderRadius: 16, padding: '16px 18px' }}>
      <p className="tabular-nums [overflow-wrap:anywhere]" style={{ margin: 0, fontSize: 'clamp(1.4rem, 3.2vw, 2.1rem)', letterSpacing: '-0.03em', lineHeight: 1.1, color: INK }}>{value}</p>
      <p style={{ ...label, margin: '8px 0 0', color: INK_2 }}>{what}</p>
    </div>
  );
}

/** One bar per season: how much warmer (above the line) or colder (below) the 25 days around it are now. */
function MovedBars({ all, today, m, past }: { all: Shift[]; today: number; m: Measures; past: Past }) {
  const top = Math.max(0.5, ...all.map((s) => s.warming));
  const bottom = Math.min(0, ...all.map((s) => s.warming));
  const H = 120;
  const y = (v: number) => 4 + ((top - v) / (top - bottom)) * (H - 8);
  const most = all.reduce((a, s) => (s.warming > a.warming ? s : a), all[0]);
  return (
    <figure className="m-0 min-w-0">
      <svg viewBox={`0 0 720 ${H}`} className="block h-auto w-full" role="img" aria-label={`How much warmer or colder each of the 72 seasons is now than in ${years(past.thenYears)}. The largest change is ${m.tempStep(most.warming)} ${m.tempUnit}.`} preserveAspectRatio="none" style={{ height: 'clamp(96px, 16vw, 140px)' }}>
        {all.map((s, i) => {
          const a = y(Math.max(0, s.warming));
          const b = y(Math.min(0, s.warming));
          return <rect key={i} x={i * 10 + 1} y={a} width={8} height={Math.max(1, b - a)} fill={i + 1 === today ? ACID : s.warming >= 0 ? INK : INK_3} stroke={i + 1 === today ? INK : 'none'} strokeWidth={1} vectorEffect="non-scaling-stroke" />;
        })}
        <line x1={0} x2={720} y1={y(0)} y2={y(0)} stroke={INK} strokeWidth={1} vectorEffect="non-scaling-stroke" />
      </svg>
      <div aria-hidden className="relative mt-1 h-4 w-full">
        {MONTHS.map((mo, i) => {
          const at = fromFeb4(i + 1, 1) / 365;
          // 1 February falls three days before the end of the strip: no room for its label there.
          if (at > 0.96) return null;
          return (
            <span key={mo} className={i % 2 ? '' : 'hidden sm:inline'} style={{ ...label, fontSize: 9, position: 'absolute', left: `${at * 100}%`, color: INK_2 }}>
              {mo}
            </span>
          );
        })}
      </div>
      <figcaption style={{ margin: '10px 0 0', fontSize: 13, lineHeight: 1.5, color: INK_2, maxWidth: '78ch' }}>
        One bar for each of the 72 seasons, from 4 February. Above the line: warmer now ({years(past.nowYears)}) than then ({years(past.thenYears)}); the tallest bar is {m.tempStep(most.warming)} {m.tempUnit}. The lit bar is today.
      </figcaption>
    </figure>
  );
}

export function InstantCalendar({
  placeName,
  spans,
  made,
  past,
  units,
  stillReading,
}: {
  placeName: string;
  spans: SpanInfo[];
  made: Made;
  /** undefined: still being read; null: could not be read. */
  past: Past | null | undefined;
  units: Units;
  /** Sightings have not arrived yet, so some names will still change. */
  stillReading: boolean;
}) {
  // This is drawn only in the browser, after the visitor's place is known, so the date can be read straight away.
  const [today] = useState(() => spanOn(spans, new Date()));
  const m = measures(units);
  const all = past ? shifts(past) : null;
  const whole = past ? yearShift(past) : null;
  const now = made.seasons[today - 1];
  const next = Array.from({ length: 5 }, (_, k) => made.seasons[(today + k) % 72]);
  const onColour = inkOn(now.colour);
  const signed = (c: number) => {
    const shown = Math.abs(m.tempStep(c));
    return `${shown === 0 ? '' : c > 0 ? '+' : '−'}${shown.toFixed(1)} ${m.tempUnit}`;
  };
  const moved = (days: number | null) => daysText(days)?.replace('about ', '') ?? 'no clear change';
  // In the calendar's own unit: how many of the 72 seasons a move of that many days is.
  const inSeasons = (days: number | null) => (days !== null && Math.abs(days) >= SPAN_LENGTH ? ` · ${(Math.abs(days) / SPAN_LENGTH).toFixed(1)} of the 72 seasons` : '');
  const flat = past ? Math.max(...smooth(past.then)) - Math.min(...smooth(past.then)) < 4 : false;

  return (
    <div className="flex min-w-0 flex-col gap-14">
      <div className="grid min-w-0 grid-cols-1 items-center gap-x-8 gap-y-8 lg:grid-cols-2">
        <article className="min-w-0" aria-labelledby="now-name" style={{ background: now.colour, color: onColour, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)' }}>
          <p className="tabular-nums" style={{ ...label, margin: 0, opacity: 0.8 }}>
            Now in {placeName} · {spans[today - 1].dates} · season {today} of 72
          </p>
          <h3 id="now-name" className="text-[clamp(2rem,5.4vw,4rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1, margin: '14px 0 0' }}>
            {now.name}
          </h3>
          <p className="text-[clamp(1.02rem,1.5vw,1.2rem)] [overflow-wrap:anywhere]" style={{ margin: '18px 0 0', lineHeight: 1.5, maxWidth: '52ch' }}>{now.line}</p>
          {all && past && (
            <p className="[overflow-wrap:anywhere]" style={{ margin: '14px 0 0', fontSize: 16, lineHeight: 1.5, maxWidth: '52ch' }}>
              <span style={{ ...label, opacity: 0.8 }}>Then and now · </span>
              {shiftText(all[today - 1], past, m)}
            </p>
          )}
          <p className="[overflow-wrap:anywhere]" style={{ margin: '14px 0 0', fontSize: 13, lineHeight: 1.5, opacity: 0.8, maxWidth: '60ch' }}>
            From the record: {now.basis}. Same days in Japan: {spans[today - 1].classic}.
          </p>
        </article>
        <div className="min-w-0">
          <YearWheel spans={spans} entries={made.seasons.map((s) => ({ name: s.name, colour: s.colour }))} terms={made.plan.terms.map((t) => t.name)} accent={made.plan.design.accent} anchors />
        </div>
      </div>

      {stillReading && (
        <p role="status" className="ms-wait" style={{ margin: '-24px 0 0', fontSize: 15, lineHeight: 1.5, color: INK_2 }}>
          Written from the weather and the light so far. Sightings of plants and animals are still being read (about ten seconds); some names will change when they arrive.
        </p>
      )}

      <section className="min-w-0" aria-labelledby="moved">
        <p style={{ ...label, margin: 0, color: INK_2 }}>Then and now</p>
        <h3 id="moved" className="scroll-mt-28 text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '8px 0 0', maxWidth: '22ch' }}>
          How far the year has moved here
        </h3>
        {past === undefined && (
          <p role="status" className="ms-wait" style={{ margin: '16px 0 0', fontSize: 16, color: INK_2 }}>Setting the last fifteen years beside 1981–1995…</p>
        )}
        {past === null && <p style={{ margin: '16px 0 0', fontSize: 16, lineHeight: 1.5, color: INK_2, maxWidth: '60ch' }}>The earlier weather record could not be read for this place just now, so nothing is said here about change.</p>}
        {past && all && whole && (
          <>
            <div className="mt-6 grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3">
              <Figure value={signed(whole.warming)} what={`The year, against ${years(past.thenYears)}`} />
              {flat || (whole.warmUp === null && whole.coolDown === null) ? (
                <div className="col-span-1 flex min-w-0 items-center sm:col-span-2" style={{ background: SOFT, borderRadius: 16, padding: '16px 18px' }}>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_2 }}>The year here is too even in temperature to say that its seasons come earlier or later; they are warmer or colder where they stand.</p>
                </div>
              ) : (
                <>
                  <Figure value={moved(whole.warmUp)} what={`Spring warmth arrives${inSeasons(whole.warmUp)}`} />
                  <Figure value={moved(whole.coolDown)} what={`Autumn cool arrives${inSeasons(whole.coolDown)}`} />
                </>
              )}
            </div>
            <div className="mt-6 min-w-0">
              <MovedBars all={all} today={today} m={m} past={past} />
            </div>
            <p style={{ margin: '14px 0 0', fontSize: 15, lineHeight: 1.55, maxWidth: '72ch' }}>
              <strong style={{ fontWeight: 500 }}>Modelled, not measured.</strong> This is worked out from NASA&rsquo;s weather model on a grid of about 50 km, not from a weather station: good to about half a degree, and rougher on coasts and in mountains. It shows that the seasons here have moved. It cannot show what that does to the plants, insects and birds that depend on each other&rsquo;s timing; no public record holds that for every place.{' '}
              <Link href="/observatory" className="underline underline-offset-4" style={{ color: INK }}>
                The Observatory follows four places further back
              </Link>
              .
            </p>
            <ResearchLinks part="moved" lead="What an earlier spring and a later autumn do to living things is not in this model. What published studies have found, and how firm each finding is, is in the research notes:" />
          </>
        )}
      </section>

      {/* About ninety requests to free services, so it is only asked for when the reader comes near. */}
      <NearView anchor="ties" minHeight={320} margin="1600px 0px" label="What ties this place to others">
        <Ties placeName={placeName} units={units} />
      </NearView>

      <section className="min-w-0" aria-labelledby="next">
        <p style={{ ...label, margin: 0, color: INK_2 }}>The year from here</p>
        <h3 id="next" className="text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '8px 0 16px' }}>
          The next five seasons
        </h3>
        <ol className="min-w-0" style={{ listStyle: 'none', margin: 0, padding: 0, borderBottom: `1px solid ${LINE}` }}>
          {next.map((s) => (
            <Entry key={s.id} season={s} span={spans[s.id - 1]} shift={all?.[s.id - 1] ?? null} past={past ?? null} m={m} />
          ))}
        </ol>
        <Fold className="mt-6" title={`All 72 seasons of ${placeName}`} note="Each with the record it rests on, how it has changed, and the same days in Japan's calendar.">
          <ol className="min-w-0" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {made.seasons.map((s) => (
              <Entry key={s.id} season={s} span={spans[s.id - 1]} shift={all?.[s.id - 1] ?? null} past={past ?? null} m={m} anchor />
            ))}
          </ol>
        </Fold>
      </section>
    </div>
  );
}
