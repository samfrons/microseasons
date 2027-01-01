'use client';

/**
 * The line at the top of the calendar that points at today's microseason,
 * worked out on the reader's device and named in the reading chosen below
 * (Berlin, Wainscott or the traditional names).
 */
import { useEffect, useState } from 'react';
import { ACID, FONT_MONO, INK } from '@/lib/design';
import { koOn } from '@/lib/seasons';
import { fill } from '@/i18n/format';
import { isReading, nameIn, type CalendarTerm, type Reading } from './Seasons';

export function Today({ terms, text }: { terms: CalendarTerm[]; text: string }) {
  const [ko, setKo] = useState<number | null>(null);
  const [reading, setReading] = useState<Reading>('berlin');
  useEffect(() => {
    setKo(koOn(new Date()));
    const read = () => {
      try {
        const kept = localStorage.getItem('ms-calendar-reading');
        setReading(isReading(kept) ? kept : 'berlin');
      } catch {
        /* no storage: stay on Berlin */
      }
    };
    read();
    // The switch further down the page says when the reading changes.
    window.addEventListener('ms-calendar-reading', read);
    return () => window.removeEventListener('ms-calendar-reading', read);
  }, []);
  if (ko === null) return <p aria-hidden style={{ minHeight: 44, margin: 0 }} />;
  const m = terms[Math.floor((ko - 1) / 3)].rows[(ko - 1) % 3];
  return (
    <p style={{ margin: 0 }}>
      <a
        href={`#${m.slug}`}
        className="inline-flex min-h-[44px] flex-wrap items-center gap-x-2 rounded-full px-4 py-2"
        style={{ fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', background: ACID, color: INK }}
      >
        {fill(text, { id: m.id, name: nameIn(m, reading), dates: m.dates })} ↓
      </a>
    </p>
  );
}
