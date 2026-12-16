'use client';

/**
 * What the public record says about a place through the year: a row of
 * headline figures, the weather chart, the year's turning points, the plants
 * and animals whose sightings bunch at one time of year, and the public
 * holidays. Shown before a calendar is written, and again under a finished
 * calendar as the record it was written from.
 */
import { useState } from 'react';
import { INK, INK_2, LINE, SOFT } from '@/lib/design';
import type { Climate, Holiday, Nature, SpanInfo } from '@/lib/almanac/types';
import { localise, measures, type Units } from '@/lib/almanac/units';
import { YearChart } from './YearChart';
import { ResearchLinks } from './ResearchLinks';
import { label } from './ui';

function Figure({ value, unit, what }: { value: string; unit?: string; what: string }) {
  return (
    <div className="min-w-0" style={{ background: SOFT, borderRadius: 16, padding: '16px 18px' }}>
      <p className="tabular-nums [overflow-wrap:anywhere]" style={{ margin: 0, fontSize: 'clamp(1.5rem, 3.4vw, 2.2rem)', letterSpacing: '-0.03em', lineHeight: 1.1, color: INK }}>
        {value}
        {unit && <span style={{ fontSize: '0.5em', letterSpacing: 0, marginLeft: 4, color: INK_2 }}>{unit}</span>}
      </p>
      <p style={{ ...label, margin: '8px 0 0', color: INK_2 }}>{what}</p>
    </div>
  );
}

const Waiting = ({ children }: { children: React.ReactNode }) => (
  <p role="status" className="ms-wait" style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: INK_2 }}>
    {children}
  </p>
);

const head = { ...label, color: INK_2, margin: '0 0 14px' } as const;

export function PortraitView({
  spans,
  climate,
  nature,
  holidays,
  units = 'metric',
  climateNote,
  natureNote,
  onRetry,
}: {
  spans: SpanInfo[];
  /** The measures this place uses (°F and inches in the United States). */
  units?: Units;
  /** undefined: still loading; null: could not be read. */
  climate: Climate | null | undefined;
  nature: Nature | null | undefined;
  holidays: Holiday[];
  climateNote?: string;
  natureNote?: string;
  /** Ask again for whatever could not be read. */
  onRetry?: () => void;
}) {
  const [all, setAll] = useState(false);
  const m = measures(units);
  const seasonal = nature ? [...nature.seasonal].filter((s) => s.peak).sort((a, b) => a.peak! - b.peak!) : [];
  const light = climate ? [Math.min(...climate.spans.map((s) => s.light)), Math.max(...climate.spans.map((s) => s.light))] : null;

  return (
    <div className="flex min-w-0 flex-col gap-12">
      <div className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4">
        {climate ? (
          <>
            <Figure value={m.temp(climate.yearT).toFixed(1)} unit={m.tempUnit} what="Mean temperature of the year" />
            <Figure value={units === 'us' ? m.rain(climate.yearRain).toFixed(1) : Math.round(climate.yearRain).toLocaleString('en-GB')} unit={m.rainUnit} what="Rain and snow in a year" />
            <Figure value={`${light![0].toFixed(1)} to ${light![1].toFixed(1)}`} unit="h" what="Daylight, shortest to longest day" />
          </>
        ) : (
          <div className="col-span-2 flex items-center lg:col-span-3" style={{ minHeight: 96 }}>
            {climate === undefined ? <Waiting>Reading ten years of weather for this place…</Waiting> : <p style={{ margin: 0, color: INK_2 }}>{climateNote}</p>}
          </div>
        )}
        {nature ? (
          <Figure value={nature.species.toLocaleString('en-GB')} what={`Species recorded within ${m.distance(nature.radiusKm)} ${m.distanceUnit}`} />
        ) : (
          <div className="col-span-2 flex items-center lg:col-span-1" style={{ minHeight: 96 }}>
            {nature === undefined ? (
              <Waiting>Counting what has been seen living here…</Waiting>
            ) : (
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.45, color: INK_2 }}>
                {natureNote ?? 'Sightings could not be read.'}{' '}
                {onRetry && (
                  <button type="button" onClick={onRetry} className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ color: INK, background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit' }}>
                    Try again
                  </button>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {climate && (
        <section className="min-w-0">
          <h3 style={head}>The usual year · {climate.koppen.name}</h3>
          <YearChart spans={spans} climate={climate} units={units} />
        </section>
      )}

      {climate && climate.markers.length > 0 && (
        <section className="min-w-0">
          <h3 style={head}>Turning points of the year</h3>
          <ul className="grid min-w-0 grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {[...climate.markers]
              .sort((a, b) => a.span - b.span)
              .map((mark) => (
                <li key={mark.key} className="min-w-0 py-3" style={{ borderTop: `1px solid ${LINE}` }}>
                  <p style={{ margin: 0, fontSize: 17, color: INK }}>{mark.label}</p>
                  <p className="tabular-nums" style={{ ...label, margin: '4px 0 0', color: INK_2 }}>{spans[mark.span - 1].dates}</p>
                  <p style={{ margin: '4px 0 0', fontSize: 14, lineHeight: 1.45, color: INK_2 }}>{localise(mark.detail, units)}</p>
                </li>
              ))}
          </ul>
          {/* Only where the place has frosts: the note is about growth caught by a late one. */}
          {climate.markers.some((mark) => mark.key === 'last-frost') && (
            <ResearchLinks part="records" lead="These are dates of an average recent year. What happens when growth starts early and a frost still comes late is in the research notes:" />
          )}
        </section>
      )}

      {nature !== null && (
        <section className="min-w-0">
          <h3 style={head}>Seen here at one time of year{seasonal.length ? ` · ${seasonal.length} species` : ''}</h3>
          {nature === undefined ? (
            <Waiting>Looking through sightings of plants and animals, week by week. This takes about ten seconds…</Waiting>
          ) : seasonal.length === 0 ? (
            <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: INK_2 }}>Too few sightings have been recorded near here to say what is seasonal. The calendar will lean on the weather.</p>
          ) : (
            <>
              <ul className="grid min-w-0 grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {(all ? seasonal : seasonal.slice(0, 12)).map((s) => (
                  <li key={s.taxonId} className="flex min-w-0 items-baseline justify-between gap-4 py-2.5" style={{ borderTop: `1px solid ${LINE}` }}>
                    <span className="min-w-0 [overflow-wrap:anywhere]" style={{ fontSize: 16, color: INK }}>
                      {s.local ?? s.english ?? s.name}
                      {s.english && s.local && s.english.toLowerCase() !== s.local.toLowerCase() && <span style={{ color: INK_2 }}> · {s.english}</span>}
                    </span>
                    <span className="shrink-0 tabular-nums" style={{ ...label, color: INK_2 }}>{spans[s.peak! - 1].dates}</span>
                  </li>
                ))}
              </ul>
              {seasonal.length > 12 && (
                <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-2 inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ ...label, color: INK, background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
                  {all ? 'Show fewer' : `Show all ${seasonal.length}`}
                </button>
              )}
            </>
          )}
        </section>
      )}

      {holidays.length > 0 && (
        <section className="min-w-0">
          <h3 style={head}>Public holidays</h3>
          <ul className="flex min-w-0 flex-wrap gap-2" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {holidays.map((h) => (
              <li key={`${h.date}${h.local}`} className="max-w-full [overflow-wrap:anywhere]" style={{ border: `1px solid ${LINE}`, borderRadius: 999, padding: '6px 12px', fontSize: 14, color: INK }}>
                {h.local} <span className="tabular-nums" style={{ color: INK_2 }}>· {new Date(`${h.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: INK_2 }}>
        {climate && <>Weather: {climate.source}, {climate.fromYear} to {climate.toYear}, at {climate.elevation.toLocaleString('en-GB')} m. </>}
        {nature && <>Sightings: {nature.source}. </>}
        {holidays.length > 0 && <>Holidays: Nager.Date.</>}
      </p>
    </div>
  );
}
