'use client';

/**
 * The 72 entries of a made calendar, three to each of its 24 terms. Each has
 * its own address on the page (#s-12). The calendar's owner can reword any
 * entry; the dates, the colour and the record it rests on stay as they are.
 */
import { useState, type FormEvent } from 'react';
import { INK, INK_2, LINE } from '@/lib/design';
import type { Season, SpanInfo } from '@/lib/almanac/types';
import { button, field, label, primary } from './ui';

export function Entries({
  calendarId,
  owner,
  bilingual,
  terms,
  seasons: initial,
  spans,
  changes,
}: {
  calendarId: string;
  owner: boolean;
  /** The names are not in English, so each carries an English rendering. */
  bilingual: boolean;
  terms: { name: string; english: string }[];
  seasons: Season[];
  spans: SpanInfo[];
  /** For each of the 72, how its days have changed in thirty years, where the calendar was saved with that record. */
  changes?: string[];
}) {
  const [seasons, setSeasons] = useState(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function save(e: FormEvent<HTMLFormElement>, id: number) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const season = { id, name: String(form.get('name') ?? ''), english: String(form.get('english') ?? ''), line: String(form.get('line') ?? '') };
    setSaving(true);
    setNote(null);
    try {
      const res = await fetch(`/api/calendar/${calendarId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ season }) });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(d?.error ?? 'The change could not be saved.');
      setSeasons((all) => all.map((s) => (s.id === id ? { ...s, name: season.name.trim(), english: season.english.trim() || season.name.trim(), line: season.line.trim(), edited: true } : s)));
      setEditing(null);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'The change could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14">
      {terms.map((term, ti) => (
        <section key={ti} className="grid min-w-0 grid-cols-1 gap-x-4 py-8 lg:grid-cols-12 lg:gap-x-8" style={{ borderTop: `1px solid ${INK}` }}>
          <header className="min-w-0 pb-4 lg:col-span-3">
            <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>Term {String(ti + 1).padStart(2, '0')} of 24</p>
            <h2 className="text-[clamp(1.4rem,2.4vw,2rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.1, margin: '6px 0 0' }}>{term.name}</h2>
            {bilingual && term.english !== term.name && <p className="[overflow-wrap:anywhere]" style={{ margin: '4px 0 0', fontSize: 15, color: INK_2 }}>{term.english}</p>}
          </header>
          <ol className="min-w-0 lg:col-span-9" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {seasons.slice(ti * 3, ti * 3 + 3).map((s) => (
              <li key={s.id} id={`s-${s.id}`} className="grid min-w-0 scroll-mt-28 grid-cols-[auto_minmax(0,1fr)] gap-x-4 py-5 sm:grid-cols-[150px_minmax(0,1fr)]" style={{ borderTop: `1px solid ${LINE}` }}>
                <div className="flex min-w-0 items-start gap-3">
                  <span aria-hidden className="mt-1 inline-block h-4 w-4 shrink-0 rounded-full" style={{ background: s.colour, border: `1px solid ${INK}` }} />
                  <p className="hidden tabular-nums sm:block" style={{ ...label, margin: 0, color: INK_2 }}>
                    {String(s.id).padStart(2, '0')} · {spans[s.id - 1].dates}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="tabular-nums sm:hidden" style={{ ...label, margin: '0 0 6px', color: INK_2 }}>
                    {String(s.id).padStart(2, '0')} · {spans[s.id - 1].dates}
                  </p>
                  {editing === s.id ? (
                    <form onSubmit={(e) => save(e, s.id)} className="flex min-w-0 max-w-[640px] flex-col gap-3">
                      <label style={{ ...label, color: INK_2 }}>
                        Name
                        <input name="name" defaultValue={s.name} required maxLength={120} style={{ ...field, marginTop: 4 }} />
                      </label>
                      {bilingual && (
                        <label style={{ ...label, color: INK_2 }}>
                          In English
                          <input name="english" defaultValue={s.english} maxLength={120} style={{ ...field, marginTop: 4 }} />
                        </label>
                      )}
                      <label style={{ ...label, color: INK_2 }}>
                        Line
                        <textarea name="line" defaultValue={s.line} required maxLength={400} rows={3} style={{ ...field, marginTop: 4, padding: '12px 16px', lineHeight: 1.5, resize: 'vertical' }} />
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="submit" disabled={saving} style={{ ...primary, opacity: saving ? 0.5 : 1 }}>{saving ? 'Saving…' : 'Save'}</button>
                        <button type="button" style={button} onClick={() => { setEditing(null); setNote(null); }}>Cancel</button>
                      </div>
                      {note && <p role="alert" style={{ margin: 0, fontSize: 15, color: INK }}>{note}</p>}
                    </form>
                  ) : (
                    <>
                      <h3 className="text-[clamp(1.25rem,2.2vw,1.7rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.025em', lineHeight: 1.15, margin: 0 }}>{s.name}</h3>
                      {bilingual && s.english !== s.name && <p className="[overflow-wrap:anywhere]" style={{ margin: '4px 0 0', fontSize: 15, color: INK_2 }}>{s.english}</p>}
                      <p className="[overflow-wrap:anywhere]" style={{ margin: '10px 0 0', maxWidth: '62ch', fontSize: 17, lineHeight: 1.55 }}>{s.line}</p>
                      {changes?.[s.id - 1] && (
                        <p className="[overflow-wrap:anywhere]" style={{ margin: '8px 0 0', maxWidth: '62ch', fontSize: 15, lineHeight: 1.5 }}>
                          <span style={{ ...label, color: INK_2 }}>Then and now · </span>
                          {changes[s.id - 1]}
                        </p>
                      )}
                      <p className="[overflow-wrap:anywhere]" style={{ margin: '10px 0 0', maxWidth: '70ch', fontSize: 13, lineHeight: 1.5, color: INK_2 }}>
                        {s.edited ? 'Reworded by its owner. ' : ''}From the record: {s.basis}. Same days in Japan: {spans[s.id - 1].classic}.
                      </p>
                      {owner && (
                        <button type="button" onClick={() => { setEditing(s.id); setNote(null); }} className="mt-1 inline-flex min-h-[44px] items-center underline underline-offset-4" style={{ ...label, color: INK, background: 'none', border: 0, padding: 0, cursor: 'pointer' }}>
                          Reword
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
