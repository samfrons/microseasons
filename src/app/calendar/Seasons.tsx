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

export interface CalendarRow {
  id: number;
  slug: string;
  dates: string;
  colour: string;
  nameEn: string;
  nameJa: string;
  description: string;
  local: { name: string; line: string; basis: string };
  /** The same span read for Wainscott, New York. */
  wainscott: { name: string; line: string; basis: string };
}
export interface CalendarTerm {
  en: string;
  romaji: string;
  rows: CalendarRow[];
}

export type Reading = 'berlin' | 'wainscott' | 'japan';
export const isReading = (v: string | null): v is Reading => v === 'berlin' || v === 'wainscott' || v === 'japan';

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
const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };
const QUARTERS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function Seasons({ terms }: { terms: CalendarTerm[] }) {
  const [reading, setReading] = useState<Reading>('berlin');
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
  const localOf = (m: CalendarRow) => (reading === 'berlin' ? m.local : reading === 'wainscott' ? m.wainscott : null);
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
        <div role="group" aria-label="Read the calendar as" className="flex flex-wrap items-center gap-2">
          <span style={{ ...mono, color: INK_2, marginRight: 4 }}>Read it as</span>
          {(
            [
              ['berlin', 'Berlin, Tempelhofer Feld'],
              ['wainscott', 'Wainscott, Long Island'],
              ['japan', 'Traditional Japanese'],
            ] as [Reading, string][]
          ).map(([r, label]) => (
            <button
              key={r}
              type="button"
              aria-pressed={reading === r}
              onClick={() => choose(r)}
              className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-4"
              style={{ ...mono, border: `1px solid ${INK}`, background: reading === r ? ACID : '#fff', color: INK, cursor: 'pointer' }}
            >
              {label}
            </button>
          ))}
        </div>
        <p style={{ margin: '12px 0 0', color: INK_2, lineHeight: 1.55, maxWidth: '64ch' }}>
          {reading === 'wainscott'
            ? 'Written for this site for a farming hamlet on the Atlantic shore of Long Island, New York: from ten years of weather for each five days (2016 to 2025), the length of the day, the weeks in which people recorded each species nearby, and the holidays. In °F and inches, as Wainscott gives them. Open a season to see what its line rests on; "local knowledge" marks what the records cannot show and nobody there has yet checked.'
            : berlin
            ? 'Written for this site from one year at Tempelhofer Feld (February 2025 to February 2026): what people recorded within 3 km in each five days, and the weather a model gives for them. Open a season to see what its line rests on. One year at one place, not a rule.'
            : 'The traditional names, written for Japan centuries ago. They describe Japan’s seasons, not Berlin’s or Wainscott’s. Open a season for its Berlin and Wainscott names.'}
        </p>
        <nav aria-label="Jump to a part of the year" className="mt-3 flex flex-wrap items-center gap-x-5">
          <span style={{ ...mono, color: INK_2 }}>Jump to</span>
          {QUARTERS.map((q) => (
            <a key={q} href={`#q-${q}`} className="inline-flex min-h-[44px] items-center underline underline-offset-4" style={mono}>
              {q}
            </a>
          ))}
        </nav>
      </div>

      {QUARTERS.map((q, qi) => (
        <section key={q} aria-labelledby={`q-${q}`} className="mx-auto w-full max-w-[1400px] px-5 pb-12 md:px-10 lg:px-14">
          <h2 id={`q-${q}`} className="scroll-mt-24 text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', margin: 0, padding: '18px 0 12px', borderBottom: `1px solid ${INK}` }}>
            {q}
          </h2>
          {terms.slice(qi * 6, qi * 6 + 6).map((t) => (
            <div key={t.romaji} className="grid grid-cols-1 gap-x-4 md:grid-cols-[13rem_minmax(0,1fr)] lg:gap-x-8" style={{ borderBottom: `1px solid ${LINE}` }}>
              <div className="pb-1 pt-5 md:pb-5">
                <p style={{ ...mono, margin: 0 }}>{t.en}</p>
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
                            {!berlin && <SeasonMark id={m.id} size={34} title={`Drawing: ${m.nameEn}`} style={{ display: 'block', marginTop: 8, color: INK }} />}
                          </span>
                          <span className="fold-title col-start-2 min-w-0" style={{ fontSize: 'clamp(1.2rem, 2vw, 1.6rem)', fontWeight: 400, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                            <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: m.colour }} aria-hidden />
                            {localOf(m)?.name ?? m.nameEn}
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
                            <span style={{ color: INK }}>Our reading.</span> From the record: {localOf(m)?.basis} ·{' '}
                            <span className="whitespace-nowrap">
                              Traditional: <SeasonMark id={m.id} size={18} style={{ display: 'inline-block', verticalAlign: '-4px', margin: '0 3px 0 2px' }} />
                              <span lang="ja">{m.nameJa}</span>
                            </span>{' '}
                            {m.nameEn}
                          </p>
                        ) : (
                          <p style={{ ...mono, fontSize: 10, margin: 0, color: INK_2, textTransform: 'none', letterSpacing: '0.02em' }}>
                            <span style={{ color: INK }}>Our reading</span> for Berlin: {m.local.name} · for Wainscott: {m.wainscott.name}
                          </p>
                        )}
                        <Link href={`/observatory/${m.slug}`} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={mono}>
                          Open in the Observatory →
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
            <span style={{ lineHeight: 1.4 }}>What would {q.toLowerCase()} be called where you live?</span>
            <Link href="/generate" className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full px-5" style={{ ...mono, background: ACID, color: '#000', border: `1px solid ${INK}` }}>
              Make a calendar for my town →
            </Link>
          </p>
        </section>
      ))}
    </>
  );
}
