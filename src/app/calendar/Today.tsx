'use client';

/** The line at the top of the calendar that points at today's microseason, worked out on the reader's device. */
import { useEffect, useState } from 'react';
import { microseasons } from '@/data/microseasons';
import { ACID, FONT_MONO, INK } from '@/lib/design';
import { dateRange, koOn, slugOf } from '@/lib/seasons';
import { berlinSeasons } from '@/data/berlin';

export function Today() {
  const [ko, setKo] = useState<number | null>(null);
  useEffect(() => setKo(koOn(new Date())), []);
  if (ko === null) return <p aria-hidden style={{ minHeight: 44, margin: 0 }} />;
  const m = microseasons[ko - 1];
  return (
    <p style={{ margin: 0 }}>
      <a
        href={`#${slugOf(m)}`}
        className="inline-flex min-h-[44px] flex-wrap items-center gap-x-2 rounded-full px-4 py-2"
        style={{ fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', background: ACID, color: INK }}
      >
        Today: microseason {m.id}, {berlinSeasons[ko - 1].name} · {dateRange(m)} ↓
      </a>
    </p>
  );
}
