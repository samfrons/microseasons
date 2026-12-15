'use client';

/**
 * The 72 entries of a made calendar, three to each of its 24 terms. Each has
 * its own address on the page (#s-12), wears the colour of its days, and
 * shows where those days sit in the place's year.
 *
 * The calendar's owner can also: keep an entry; have one written again (three
 * other wordings, another record from the same days, or steered by a few
 * words of their own); reword one by hand; and have every entry they have not
 * kept written again in another voice. The dates and colours stay as they are.
 */
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import type { Option } from '@/lib/almanac/models';
import type { RewordWay } from '@/lib/almanac/prompts';
import { isKept, type MakeEvent, type Season, type SpanInfo, type SubjectKind } from '@/lib/almanac/types';
import { VOICES, VOICE_LABEL, type Voice } from '@/lib/almanac/voices';
import { TONE } from '@/lib/yearColour';
import { button, field, label, primary } from './ui';

const KIND: Record<SubjectKind, [string, string]> = {
  weather: ['Weather', TONE.periwinkle],
  light: ['Light', TONE.yellow],
  plant: ['Plant', TONE.green],
  animal: ['Animal', TONE.orange],
  water: ['Water', TONE.teal],
  sky: ['Sky', TONE.lilac],
  people: ['People', TONE.red],
};
const VOICE_TINT: Record<Voice, string> = { plain: '#fff', lyrical: '#f3e3f7', notebook: '#e7f3e6', seventeen: '#fdf6dd', children: '#fde6d6' };

const small = { ...button, minHeight: 44, padding: '0 16px' };

/** The year's warmth as a thin line, with these five days marked. */
function Spark({ temps, id, colour }: { temps: number[]; id: number; colour: string }) {
  const lo = Math.min(...temps);
  const hi = Math.max(...temps);
  const x = (i: number) => 2 + (i / 71) * 116;
  const y = (t: number) => 26 - ((t - lo) / (hi - lo || 1)) * 22;
  return (
    <svg viewBox="0 0 120 30" className="block h-[30px] w-[120px] max-w-full" aria-hidden>
      <rect x={x(id - 1) - 2.5} y={0} width={5} height={30} fill={colour} opacity={0.55} />
      <path d={temps.map((t, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(t).toFixed(1)}`).join('')} fill="none" stroke={INK_2} strokeWidth={1} />
      <circle cx={x(id - 1)} cy={y(temps[id - 1])} r={3} fill={colour} stroke={INK} strokeWidth={1} />
    </svg>
  );
}

export function Entries({
  calendarId,
  owner,
  bilingual,
  terms,
  seasons: initial,
  spans,
  temps,
  changes,
  voice: initialVoice = 'plain',
  canWrite = false,
}: {
  calendarId: string;
  owner: boolean;
  /** The names are not in English, so each carries an English rendering. */
  bilingual: boolean;
  terms: { name: string; english: string }[];
  seasons: Season[];
  spans: SpanInfo[];
  /** Mean temperature of each of the 72 spans, when the weather record was read. */
  temps: number[] | null;
  /** For each of the 72, how its days have changed in thirty years, where the calendar was saved with that record. */
  changes?: string[];
  voice?: Voice;
  /** The writing service is set up on this copy of the site. */
  canWrite?: boolean;
}) {
  const router = useRouter();
  const [seasons, setSeasons] = useState(initial);
  const [open, setOpen] = useState<{ id: number; mode: 'hand' | 'again' } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [offer, setOffer] = useState<{ id: number; rewording: string; options: Option[] } | null>(null);
  const [hint, setHint] = useState('');
  const [noteAt, setNoteAt] = useState<number | null>(null);
  const [voice, setVoice] = useState<Voice>(initialVoice);
  const [written, setWritten] = useState<Voice>(initialVoice);
  const [asking, setAsking] = useState(false);
  const [rewriting, setRewriting] = useState<{ done: number; of: number } | null>(null);
  const [topNote, setTopNote] = useState<string | null>(null);

  const keptCount = seasons.filter(isKept).length;
  const openCount = 72 - keptCount;

  const patch = async (body: unknown) => {
    const res = await fetch(`/api/calendar/${calendarId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = (await res.json().catch(() => null)) as { error?: string } | null;
    if (!res.ok) throw new Error(d?.error ?? 'The change could not be saved.');
  };
  const attempt = async (job: () => Promise<void>) => {
    setBusy(true);
    setNote(null);
    try {
      await job();
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'That did not work. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };
  const close = () => {
    setOpen(null);
    setOffer(null);
    setNote(null);
    setHint('');
  };

  const save = (e: FormEvent<HTMLFormElement>, id: number) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const season = { id, name: String(form.get('name') ?? ''), english: String(form.get('english') ?? ''), line: String(form.get('line') ?? '') };
    return attempt(async () => {
      await patch({ season });
      setSeasons((all) => all.map((s) => (s.id === id ? { ...s, name: season.name.trim(), english: season.english.trim() || season.name.trim(), line: season.line.trim(), edited: true } : s)));
      close();
    });
  };

  const keep = (s: Season) => {
    setNoteAt(s.id);
    return attempt(async () => {
      const kept = !isKept(s);
      await patch({ keep: { id: s.id, kept } });
      setSeasons((all) => all.map((x) => (x.id === s.id ? { ...x, kept } : x)));
    });
  };

  const ask = (id: number, way: RewordWay) =>
    attempt(async () => {
      setOffer(null);
      const res = await fetch(`/api/calendar/${calendarId}/reword`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ season: id, way, hint: way === 'steer' ? hint : undefined }) });
      const d = (await res.json().catch(() => null)) as { error?: string; rewording?: string; options?: Option[] } | null;
      if (!res.ok || !d?.rewording || !d.options) throw new Error(d?.error ?? 'The entry could not be written again just now.');
      setOffer({ id, rewording: d.rewording, options: d.options });
    });

  const use = (id: number, index: number) =>
    attempt(async () => {
      if (!offer) return;
      const o = offer.options[index];
      await patch({ use: { rewording: offer.rewording, option: index } });
      setSeasons((all) => all.map((s) => (s.id === id ? { ...s, ...o, english: o.english || o.name, edited: false, kept: true } : s)));
      close();
    });

  async function rewrite() {
    setAsking(false);
    setTopNote(null);
    close();
    setRewriting({ done: 0, of: openCount });
    const fail = (message: string) => {
      setTopNote(message);
      setRewriting(null);
    };
    try {
      const res = await fetch(`/api/calendar/${calendarId}/voice`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ voice }) });
      if (!res.ok || !res.body) {
        const d = (await res.json().catch(() => null)) as { error?: string } | null;
        return fail(d?.error ?? 'The calendar could not be written again. Please try again.');
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      const seen = new Set<number>();
      let rest = '';
      let ended = false;
      for (;;) {
        const { done, value } = await reader.read();
        rest += decoder.decode(value ?? new Uint8Array(), { stream: !done });
        const lines = rest.split('\n');
        rest = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as MakeEvent;
          if (e.type === 'season') {
            const fresh = e.season;
            seen.add(fresh.id);
            setSeasons((all) => all.map((s) => (s.id === fresh.id && !isKept(s) ? fresh : s)));
            setRewriting((r) => r && { ...r, done: seen.size });
          } else if (e.type === 'done') {
            ended = true;
            setWritten(voice);
            setRewriting(null);
            router.refresh();
          } else if (e.type === 'error') {
            ended = true;
            fail(e.message);
          }
        }
        if (done) break;
      }
      if (!ended) fail('The connection dropped while the entries were being written. Reload the page in a few minutes to see them.');
    } catch {
      fail('The connection dropped while the entries were being written. Reload the page in a few minutes to see them.');
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14">
      {/* The whole year in the calendar's own colours. For its owner, a strong square is an entry they have kept and a pale one can still be written again. */}
      <div className="min-w-0 pb-8">
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p style={{ ...label, margin: 0, color: INK_2 }}>The year in its own colours</p>
          {owner && (
            <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>
              {keptCount} kept (strong) · {openCount} can be written again (pale)
            </p>
          )}
        </div>
        <div className="mt-2 flex w-full gap-px sm:gap-0.5" role="img" aria-label={owner ? `The 72 entries in order. ${keptCount} are kept.` : 'The 72 entries in order, each in its colour.'}>
          {seasons.map((s) => (
            <span key={s.id} className="h-6 min-w-0 flex-1 rounded-[2px]" style={{ background: s.colour, opacity: !owner || isKept(s) ? 1 : 0.35 }} />
          ))}
        </div>

        {owner && canWrite && (
          <div className="mt-6 min-w-0 rounded-2xl p-4 md:p-6" style={{ background: SOFT }}>
            <p style={{ ...label, margin: 0, color: INK_2 }}>Voice of the whole calendar</p>
            <div className="mt-2 flex min-w-0 flex-wrap gap-2" role="group" aria-label="Voice of the whole calendar">
              {VOICES.map((v) => (
                <button key={v} type="button" disabled={!!rewriting} aria-pressed={voice === v} onClick={() => { setVoice(v); setAsking(false); setTopNote(null); }} style={{ ...small, textTransform: 'none', letterSpacing: 0, fontFamily: 'inherit', fontSize: 15, background: voice === v ? INK : VOICE_TINT[v], color: voice === v ? '#fff' : INK }}>
                  {VOICE_LABEL[v]}
                  {written === v ? <span style={{ opacity: 0.7 }}> · now</span> : null}
                </button>
              ))}
            </div>
            {rewriting ? (
              <div className="mt-4" role="status">
                <p className="tabular-nums" style={{ ...label, margin: 0 }}>
                  <span className="ms-wait mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: INK }} />
                  Writing again · {rewriting.done} of {rewriting.of}
                </p>
                <div aria-hidden className="mt-2 h-1.5 w-full max-w-[480px] overflow-hidden rounded-full" style={{ background: LINE }}>
                  <div className="h-full" style={{ width: `${Math.max(4, (rewriting.done / Math.max(1, rewriting.of)) * 100)}%`, background: INK, transition: 'width 400ms' }} />
                </div>
              </div>
            ) : asking ? (
              <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, maxWidth: '52ch' }}>
                  This writes {openCount} entries again in the “{VOICE_LABEL[voice]}” voice and leaves your {keptCount} kept ones alone. It takes a couple of minutes and counts as one of your three calendars today.
                </p>
                <button type="button" onClick={rewrite} style={primary}>Write them again</button>
                <button type="button" onClick={() => setAsking(false)} style={button}>Cancel</button>
              </div>
            ) : (
              <div className="mt-4 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
                <button type="button" disabled={openCount === 0} onClick={() => setAsking(true)} style={{ ...primary, whiteSpace: 'normal', textAlign: 'center', padding: '8px 20px', opacity: openCount ? 1 : 0.45 }}>
                  Write the {openCount} unkept {openCount === 1 ? 'entry' : 'entries'} again{voice !== written ? ` in “${VOICE_LABEL[voice]}”` : ''}
                </button>
                <p style={{ margin: 0, fontSize: 14, color: INK_2, maxWidth: '44ch', lineHeight: 1.45 }}>Keep the entries you like first. Kept ones are never touched.</p>
              </div>
            )}
            {topNote && <p role="alert" style={{ margin: '12px 0 0', fontSize: 15, color: INK, borderLeft: `3px solid ${INK}`, paddingLeft: 12 }}>{topNote}</p>}
          </div>
        )}
      </div>

      {terms.map((term, ti) => (
        <section key={ti} className="grid min-w-0 grid-cols-1 gap-x-4 py-8 lg:grid-cols-12 lg:gap-x-8" style={{ borderTop: `1px solid ${INK}` }}>
          <header className="min-w-0 pb-4 lg:col-span-3">
            <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>Term {String(ti + 1).padStart(2, '0')} of 24</p>
            <h2 className="text-[clamp(1.4rem,2.4vw,2rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.1, margin: '6px 0 0' }}>{term.name}</h2>
            {bilingual && term.english !== term.name && <p className="[overflow-wrap:anywhere]" style={{ margin: '4px 0 0', fontSize: 15, color: INK_2 }}>{term.english}</p>}
            <div aria-hidden className="mt-3 flex h-2 w-24 overflow-hidden rounded-full">
              {seasons.slice(ti * 3, ti * 3 + 3).map((s) => (
                <span key={s.id} className="h-full flex-1" style={{ background: s.colour }} />
              ))}
            </div>
          </header>
          <ol className="grid min-w-0 gap-3 lg:col-span-9" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {seasons.slice(ti * 3, ti * 3 + 3).map((s) => {
              const kept = isKept(s);
              const mine = open?.id === s.id ? open.mode : null;
              const [kindName, kindTone] = KIND[s.kind] ?? KIND.weather;
              return (
                <li key={s.id} id={`s-${s.id}`} className="grid min-w-0 scroll-mt-28 grid-cols-1 gap-x-6 gap-y-2 rounded-r-xl py-4 pl-4 pr-3 sm:grid-cols-[130px_minmax(0,1fr)] md:pl-5" style={{ borderLeft: `8px solid ${s.colour}`, background: mine ? SOFT : '#fafaf8' }}>
                  <div className="flex min-w-0 flex-row items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-start">
                    <p className="tabular-nums" style={{ ...label, margin: 0, color: INK_2 }}>
                      {String(s.id).padStart(2, '0')} · {spans[s.id - 1].dates}
                    </p>
                    {temps && (
                      <div className="min-w-0">
                        <Spark temps={temps} id={s.id} colour={s.colour} />
                        <p className="hidden sm:block" style={{ ...label, fontSize: 9, margin: '2px 0 0', color: INK_2 }}>These days in the year’s warmth</p>
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    {mine === 'hand' ? (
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
                          <button type="submit" disabled={busy} style={{ ...primary, opacity: busy ? 0.5 : 1 }}>{busy ? 'Saving…' : 'Save'}</button>
                          <button type="button" style={button} onClick={close}>Cancel</button>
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
                        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1" style={{ margin: '10px 0 0' }}>
                          <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5" style={{ ...label, fontSize: 10, background: '#fff', border: `1px solid ${LINE}` }}>
                            <span aria-hidden className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: kindTone }} />
                            {kindName}
                          </span>
                          {owner && kept && (
                            <span className="inline-flex items-center rounded-full px-2.5 py-0.5" style={{ ...label, fontSize: 10, background: TONE.deepGreen, color: '#fff' }}>✓ Kept</span>
                          )}
                        </p>
                        <p className="[overflow-wrap:anywhere]" style={{ margin: '8px 0 0', maxWidth: '70ch', fontSize: 13, lineHeight: 1.5, color: INK_2 }}>
                          {s.edited ? 'Reworded by its owner. ' : ''}From the record: {s.basis}. Same days in Japan: {spans[s.id - 1].classic}.
                        </p>

                        {owner && !rewriting && (
                          <div className="mt-3 flex min-w-0 flex-wrap gap-2">
                            <button type="button" disabled={busy} aria-pressed={kept} onClick={() => keep(s)} style={{ ...small, borderColor: TONE.deepGreen, background: kept ? TONE.deepGreen : '#fff', color: kept ? '#fff' : INK }}>
                              {kept ? '✓ Kept' : 'Keep this one'}
                            </button>
                            {canWrite && (
                              <button type="button" disabled={busy} aria-expanded={mine === 'again'} onClick={() => (mine === 'again' ? close() : (close(), setOpen({ id: s.id, mode: 'again' })))} style={{ ...small, background: mine === 'again' ? INK : '#fff', color: mine === 'again' ? '#fff' : INK }}>
                                ↻ Write it again
                              </button>
                            )}
                            <button type="button" disabled={busy} onClick={() => { close(); setOpen({ id: s.id, mode: 'hand' }); }} style={{ ...small, background: '#fff' }}>
                              Reword by hand
                            </button>
                          </div>
                        )}

                        {owner && mine === 'again' && (
                          <div className="mt-3 min-w-0 max-w-[720px]">
                            <div className="flex min-w-0 flex-wrap gap-2">
                              <button type="button" disabled={busy} onClick={() => ask(s.id, 'wordings')} style={{ ...small, background: ACID }}>Three other wordings</button>
                              <button type="button" disabled={busy} onClick={() => ask(s.id, 'record')} style={{ ...small, background: '#fff' }}>From a different record</button>
                            </div>
                            <form
                              className="mt-2 flex min-w-0 flex-col gap-2 sm:flex-row"
                              onSubmit={(e) => {
                                e.preventDefault();
                                ask(s.id, 'steer');
                              }}
                            >
                              <input aria-label="Steer it with a few words of your own" placeholder="Or steer it: “mention the fishermen at the pond”" value={hint} onChange={(e) => setHint(e.target.value.slice(0, 160))} minLength={3} required style={{ ...field, minHeight: 44, fontSize: 15 }} className="min-w-0 flex-1" />
                              <button type="submit" disabled={busy} style={{ ...small, background: '#fff' }}>Write with this</button>
                            </form>
                            {busy && !offer && (
                              <p role="status" style={{ ...label, margin: '12px 0 0' }}>
                                <span className="ms-wait mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: INK }} />
                                Writing and checking against the records…
                              </p>
                            )}
                            {offer?.id === s.id && (
                              <ol className="mt-3 grid gap-2" style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
                                {offer.options.map((o, i) => (
                                  <li key={i} className="grid min-w-0 grid-cols-1 items-center gap-x-4 gap-y-2 rounded-xl p-3 sm:grid-cols-[minmax(0,1fr)_auto]" style={{ background: '#fff', border: `1px solid ${LINE}`, borderLeft: `6px solid ${[TONE.teal, TONE.periwinkle, TONE.orange][i % 3]}` }}>
                                    <div className="min-w-0">
                                      <p className="text-[1.15rem] [overflow-wrap:anywhere]" style={{ margin: 0, lineHeight: 1.2, letterSpacing: '-0.015em' }}>{o.name}</p>
                                      {bilingual && o.english !== o.name && <p className="[overflow-wrap:anywhere]" style={{ margin: '2px 0 0', fontSize: 14, color: INK_2 }}>{o.english}</p>}
                                      <p className="[overflow-wrap:anywhere]" style={{ margin: '6px 0 0', fontSize: 15, lineHeight: 1.5 }}>{o.line}</p>
                                      <p className="[overflow-wrap:anywhere]" style={{ margin: '4px 0 0', fontSize: 12.5, lineHeight: 1.45, color: INK_2 }}>From the record: {o.basis}</p>
                                    </div>
                                    <button type="button" disabled={busy} onClick={() => use(s.id, i)} aria-label={`Use “${o.name}”`} style={{ ...small, background: INK, color: '#fff' }}>Use this</button>
                                  </li>
                                ))}
                              </ol>
                            )}
                            {note && <p role="alert" style={{ margin: '12px 0 0', fontSize: 15, color: INK, borderLeft: `3px solid ${INK}`, paddingLeft: 12 }}>{note}</p>}
                          </div>
                        )}
                        {owner && !mine && note && noteAt === s.id && <p role="alert" style={{ margin: '10px 0 0', fontSize: 15, color: INK }}>{note}</p>}
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
