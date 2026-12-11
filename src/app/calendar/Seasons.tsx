'use client';

/**
 * The 72 microseasons, read either as Berlin (the default: a reading of
 * Tempelhofer Feld written from one year's records) or as the traditional
 * Japanese entries. The switch only changes the words; each microseason keeps
 * its address and its dates.
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';

export interface CalendarRow {
  id: number;
  slug: string;
  dates: string;
  colour: string;
  nameEn: string;
  nameJa: string;
  description: string;
  local: { name: string; line: string; basis: string };
}
export interface CalendarTerm {
  en: string;
  romaji: string;
  rows: CalendarRow[];
}

type Reading = 'berlin' | 'japan';
const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };
const QUARTERS = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function Seasons({ terms }: { terms: CalendarTerm[] }) {
  const [reading, setReading] = useState<Reading>('berlin');
  // Someone who switched to the Japanese entries keeps them on their next visit.
  useEffect(() => {
    try {
      if (localStorage.getItem('ms-calendar-reading') === 'japan') setReading('japan');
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
  const berlin = reading === 'berlin';

  return (
    <>
      <div className="mx-auto w-full max-w-[1400px] px-5 pb-6 md:px-10 lg:px-14">
        <div role="group" aria-label="Read the calendar as" className="flex flex-wrap items-center gap-2">
          <span style={{ ...mono, color: INK_2, marginRight: 4 }}>Read it as</span>
          {(
            [
              ['berlin', 'Berlin, Tempelhofer Feld'],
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
          {berlin
            ? 'Written for this site from one year at Tempelhofer Feld (February 2025 to February 2026): what people recorded within 3 km in each five days, and the weather a model gives for them. Each line says what it rests on. One year at one place, not a rule.'
            : 'The traditional names, written for Japan centuries ago. They describe Japan’s seasons, not Berlin’s.'}
        </p>
      </div>

      {QUARTERS.map((q, qi) => (
        <section key={q} aria-labelledby={`q-${q}`} className="mx-auto w-full max-w-[1400px] px-5 pb-12 md:px-10 lg:px-14">
          <h2 id={`q-${q}`} className="text-[clamp(1.6rem,3vw,2.4rem)]" style={{ fontWeight: 400, letterSpacing: '-0.03em', margin: 0, padding: '18px 0 12px', borderBottom: `1px solid ${INK}` }}>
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
                  <li
                    key={m.id}
                    id={m.slug}
                    className="cal-row grid scroll-mt-24 grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 gap-y-1 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto] lg:scroll-mt-28"
                    style={{ borderTop: `1px solid ${LINE}` }}
                  >
                    <span className="tabular-nums" style={{ ...mono, color: INK_2, paddingTop: 4 }}>
                      {String(m.id).padStart(2, '0')}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[clamp(1.2rem,2vw,1.6rem)]" style={{ margin: 0, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                        <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ background: m.colour }} aria-hidden />
                        {berlin ? m.local.name : m.nameEn}
                      </p>
                      {berlin ? (
                        <>
                          <p style={{ margin: '6px 0 0', lineHeight: 1.5, maxWidth: '60ch' }}>{m.local.line}</p>
                          <p style={{ ...mono, fontSize: 10, margin: '6px 0 0', color: INK_2, textTransform: 'none', letterSpacing: '0.02em' }}>
                            From the record: {m.local.basis} · Traditional: <span lang="ja">{m.nameJa}</span> {m.nameEn}
                          </p>
                        </>
                      ) : (
                        <p style={{ margin: '6px 0 0', color: INK_2, lineHeight: 1.5 }}>
                          <span lang="ja">{m.nameJa}</span> · {m.description}.
                        </p>
                      )}
                    </div>
                    <div className="col-start-2 flex flex-wrap items-center gap-x-5 sm:col-start-auto sm:flex-col sm:items-end sm:gap-0">
                      <span style={{ ...mono, color: INK_2 }}>{m.dates}</span>
                      <Link href={`/observatory/${m.slug}`} className="inline-flex min-h-[44px] items-center whitespace-nowrap underline underline-offset-4" style={mono}>
                        Open in the Observatory →
                      </Link>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
