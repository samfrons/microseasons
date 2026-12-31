'use client';

/**
 * The 72 microseasons, read as Berlin (the default: a reading of
 * Tempelhofer Feld written from one year's records), as Wainscott on Long
 * Island, or as the traditional Japanese entries. The switch only changes the words; each microseason keeps
 * its address and its dates.
 *
 * Each entry shows its number, name, dates and one line. What the line rests
 * on, the name in the other reading and the link to the Observatory open when
 * the entry is tapped; today's entry starts open. An entry is a plain
 * <details> with the site's fold styles (`.fold` in globals.css), and its id
 * is on the <details> so a link to /calendar#slug opens it (see FoldOpener).
 */
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { SeasonMark } from '@/components/Commons/SeasonMark';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';
import { koOn } from '@/lib/seasons';
import { EnglishNote } from '@/i18n/EnglishNote';
import { fill } from '@/i18n/format';
import type { CalendarText } from '@/i18n/locales/en/calendar';

export interface CalendarRow {
  id: number;
  slug: string;
  dates: string;
  colour: string;
  /** The traditional name, in the page's language. */
  name: string;
  nameJa: string;
  description: string;
  local: { name: string; line: string; basis: string };
  /** The same span read for Wainscott, New York; not on the German page. */
  wainscott?: { name: string; line: string; basis: string };
}
export interface CalendarTerm {
  name: string;
  romaji: string;
  rows: CalendarRow[];
}

export type Reading = 'berlin' | 'wainscott' | 'japan';
export const isReading = (v: string | null): v is Reading => v === 'berlin' || v === 'wainscott' || v === 'japan';

/** What a season is called in a reading. */
export const nameIn = (m: CalendarRow, r: Reading) => (r === 'japan' ? m.name : r === 'wainscott' && m.wainscott ? m.wainscott.name : m.local.name);

/** Lets a link choose the reading: /calendar?reading=japan opens on the traditional names. */
function ReadingFromAddress({ onReading }: { onReading: (r: Reading) => void }) {
  const asked = useSearchParams().get('reading');
  useEffect(() => {
    if (isReading(asked)) onReading(asked);
    // Only the address decides when this runs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);
  return null;
}
/** The quarters' ids, the same in every language, so a link to one works on both pages. */
const QUARTER_IDS = ['q-Spring', 'q-Summer', 'q-Autumn', 'q-Winter'];
const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

export function Seasons({ terms, text, quarters }: { terms: CalendarTerm[]; text: CalendarText['seasons']; quarters: string[] }) {
  const [chosen, setReading] = useState<Reading>('berlin');
  // A reading this page does not have (Wainscott, in German) falls back to Berlin.
  const readings = (['berlin', 'wainscott', 'japan'] as const).filter((r) => r !== 'wainscott' || terms[0].rows[0].wainscott);
  const reading = readings.includes(chosen) ? chosen : 'berlin';
  // Someone who switched to another reading keeps it on their next visit.
  useEffect(() => {
    try {
      const kept = localStorage.getItem('ms-calendar-reading');
      if (isReading(kept)) setReading(kept);
    } catch {
      /* no storage: stay on Berlin */
    }
  }, []);
  const choose = (r: Reading) => {
    setReading(r);
    try {
      localStorage.setItem('ms-calendar-reading', r);
    } catch {
      /* fine */
    }
    // The wheel above names microseasons in the same reading.
    window.dispatchEvent(new Event('ms-calendar-reading'));
  };
  // A place's own reading (Berlin or Wainscott), or none on the traditional one.
  const localOf = (m: CalendarRow) => (reading === 'berlin' ? m.local : reading === 'wainscott' ? m.wainscott : undefined);
  const berlin = reading !== 'japan';
  // Today's microseason starts open. Worked out on the reader's device, after the page has loaded.
  const [today, setToday] = useState<number | null>(null);
  useEffect(() => setToday(koOn(new Date())), []);

  return (
    <>
      <Suspense fallback={null}>
        <ReadingFromAddress onReading={choose} />
      </Suspense>
      <div className="mx-auto w-full max-w-[1400px] px-5 pb-6 md:px-10 lg:px-14">
        <div role="group" aria-label={text.readAsLabel} className="flex flex-wrap items-center gap-2">
          <span style={{ ...mono, color: INK_2, marginRight: 4 }}>{text.readAs}</span>
          {readings.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reading === r}
              onClick={() => choose(r)}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4"
              style={{ ...mono, border: `1px solid ${INK}`, background: reading === r ? ACID : '#fff', color: INK, cursor: 'pointer' }}
            >
              {text.readings[r]}
            </button>
          ))}
        </div>
        <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.55, maxWidth: '64ch' }}>
          {text.about[reading]}
        </p>
        <nav aria-label={text.jumpLabel} className="mt-3 flex flex-wrap items-center gap-x-5">
          <span style={{ ...mono, color: INK_2 }}>{text.jump}</span>
          {quarters.map((q, qi) => (
            <a key={q} href={`#${QUARTER_IDS[qi]}`} className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={mono}>
              {q}
            </a>
          ))}
        </nav>
      </div>

      {quarters.map((q, qi) => (
        <section key={q} aria-labelledby={QUARTER_IDS[qi]} className="mx-auto w-full max-w-[1400px] px-5 pb-12 md:px-10 lg:px-14">
          <h2 id={QUARTER_IDS[qi]} className="scroll-mt-24 text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', margin: 0, padding: '18px 0 12px', borderBottom: `1px solid ${INK}` }}>
            {q}
          </h2>
          {terms.slice(qi * 6, qi * 6 + 6).map((t) => (
            <div key={t.romaji} className="grid grid-cols-1 gap-x-4 md:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-8" style={{ borderBottom: `1px solid ${LINE}` }}>
              <div className="pb-1 pt-5 md:pb-5">
                <p style={{ ...mono, margin: 0 }}>{t.name}</p>
                <p style={{ ...mono, margin: 0, color: INK_2, textTransform: 'none' }}>{t.romaji}</p>
              </div>
              <ol className="min-w-0">
                {t.rows.map((m) => (
                  <li key={m.id} style={{ borderTop: `1px solid ${LINE}` }}>
                    <details id={m.slug} open={m.id === today || undefined} className="fold cal-row scroll-mt-24 lg:scroll-mt-28" style={{ border: 0 }}>
                      <summary style={{ alignItems: 'flex-start', padding: '20px 0' }}>
                        <span className="grid min-w-0 flex-1 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 sm:grid-cols-[3rem_minmax(0,1fr)_auto]">
                          <span className="row-span-3 tabular-nums sm:row-span-2" style={{ ...mono, color: INK_2, paddingTop: 4 }}>
                            {String(m.id).padStart(2, '0')}
                            {/* The drawing is of the traditional name, so it leads the entry only on that reading; on the Berlin one it sits beside the traditional name inside */}
                            {!berlin && <SeasonMark id={m.id} size={34} title={fill(text.drawing, { name: m.name })} style={{ display: 'block', marginTop: 8, color: INK }} />}
                          </span>
                          <span className="fold-title col-start-2 min-w-0" style={{ fontSize: 'clamp(1.2rem, 2vw, 1.6rem)', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: m.colour }} aria-hidden />
                            {nameIn(m, reading)}
                          </span>
                          <span className="col-start-2 whitespace-nowrap sm:col-start-3 sm:row-start-1 sm:pt-1 sm:text-right" style={{ ...mono, color: INK_2 }}>
                            {m.dates}
                          </span>
                          {berlin ? (
                            <span className="col-start-2 block min-w-0" style={{ lineHeight: 1.5, maxWidth: '60ch' }}>
                              {localOf(m)?.line}
                            </span>
                          ) : (
                            <span className="col-start-2 block min-w-0" style={{ color: INK_2, lineHeight: 1.5 }}>
                              <span lang="ja">{m.nameJa}</span> · {m.description}.
                            </span>
                          )}
                        </span>
                        <span className="fold-mark" aria-hidden="true" style={{ marginTop: 9 }} />
                      </summary>
                      {/* Inline styles here and on the summary: the .fold rules come after Tailwind's in globals.css, so a utility class would lose to them */}
                      <div className="fold-body" style={{ padding: 0 }}>
                        <div className="pb-3 pl-14 sm:pl-16">
                        {berlin ? (
                          <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2, textTransform: 'none', letterSpacing: '0.02em' }}>
                            <span style={{ color: INK }}>{text.ourReading}</span> {fill(text.fromRecord, { basis: localOf(m)?.basis ?? '' })} ·{' '}
                            <span className="whitespace-nowrap">
                              {text.traditional} <SeasonMark id={m.id} size={18} style={{ display: 'inline-block', verticalAlign: '-4px', margin: '0 3px 0 2px' }} />
                              <span lang="ja">{m.nameJa}</span>
                            </span>{' '}
                            {m.name}
                          </p>
                        ) : (
                          <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2, textTransform: 'none', letterSpacing: '0.02em' }}>
                            <span style={{ color: INK }}>{text.ourReadingFor}</span> {fill(text.forBerlin, { name: m.local.name })}
                            {m.wainscott && <> · {fill(text.forWainscott, { name: m.wainscott.name })}</>}
                          </p>
                        )}
                        <Link href={`/observatory/${m.slug}`} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={mono}>
                          {text.openObservatory}
                          <EnglishNote href="/observatory" />
                          &nbsp;→
                        </Link>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ol>
            </div>
          ))}
          {/* After each quarter: the same question for the reader's own town */}
          <p className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl px-5 py-4" style={{ margin: '20px 0 0', background: '#f4f4f2' }}>
            <span style={{ lineHeight: 1.4 }}>{text.ask[qi]}</span>
            <Link href="/generate" className="inline-flex min-h-[44px] items-center rounded-full px-5 py-2 sm:whitespace-nowrap" style={{ ...mono, background: ACID, color: '#000', border: `1px solid ${INK}` }}>
              {text.make}
              <EnglishNote href="/generate" />
              &nbsp;→
            </Link>
          </p>
        </section>
      ))}
    </>
  );
}
