'use client';

/**
 * "Make your own calendar". The visitor names a place; the page shows what
 * the public record says about its year; then, for someone signed in, the
 * calendar is written and each entry appears on the wheel as it arrives.
 */
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import type { CalendarPlan, Climate, Holiday, Language, MakeEvent, Nature, Season, SpanInfo } from '@/lib/almanac/types';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';
import { useMakerStore } from '@/store/useMakerStore';
import { PlaceSearch } from './PlaceSearch';
import { PortraitView } from './PortraitView';
import { YearWheel } from './YearWheel';
import { button, field, label, primary } from './ui';

interface Basics {
  language: Language;
  spans: SpanInfo[];
  climate: Climate | null;
  holidays: Holiday[];
  error?: string;
}

type Run =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'running'; stage: MakeEvent extends infer E ? (E extends { type: 'stage'; stage: infer S } ? S : never) : never; plan: CalendarPlan | null; seasons: (Season | undefined)[] };

const post = (body: unknown, signal?: AbortSignal) =>
  fetch('/api/calendar/portrait', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });

export function Maker() {
  const router = useRouter();
  const place = useMakerStore((s) => s.place);
  const setPlace = useMakerStore((s) => s.setPlace);
  const language = useMakerStore((s) => s.language);
  const setLanguage = useMakerStore((s) => s.setLanguage);
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  // The saved place is read from the device after the first paint, so the server and the browser draw the same thing first.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const [basics, setBasics] = useState<Basics | null | undefined>(undefined);
  const [nature, setNature] = useState<Nature | null | undefined>(undefined);
  const [natureNote, setNatureNote] = useState<string | undefined>();
  const [attempt, setAttempt] = useState(0);
  const [run, setRun] = useState<Run>({ status: 'idle' });
  const progress = useRef<HTMLDivElement>(null);

  const placeKey = place ? `${place.latitude},${place.longitude}` : '';
  useEffect(() => {
    if (!place) return;
    const ctl = new AbortController();
    setBasics(undefined);
    setNature(undefined);
    setNatureNote(undefined);
    setRun({ status: 'idle' });
    post({ place, part: 'climate' }, ctl.signal)
      .then((r) => r.json())
      .then((d: Basics) => setBasics(d.spans ? d : null))
      .catch((e) => e.name !== 'AbortError' && setBasics(null));
    post({ place, part: 'nature' }, ctl.signal)
      .then((r) => r.json())
      .then((d: { nature: Nature | null; error?: string }) => {
        setNature(d.nature ?? null);
        setNatureNote(d.error);
      })
      .catch((e) => {
        if (e.name === 'AbortError') return;
        setNature(null);
        setNatureNote('Sightings of plants and animals could not be read just now.');
      });
    return () => ctl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeKey, attempt]);

  const accounts = isSupabaseConfigured();
  const ready = !!basics && (basics.climate !== null || !!nature);
  const nothing = !!basics && basics.climate === null && nature === null;
  const local = basics?.language.name ?? 'English';
  const choices = local === 'English' ? ['English'] : [local, 'English'];
  const chosen = language || local;

  async function write() {
    if (!place || !ready) return;
    if (!user) {
      openAuthModal('/generate');
      return;
    }
    setRun({ status: 'running', stage: 'gather', plan: null, seasons: [] });
    requestAnimationFrame(() => progress.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    try {
      const res = await fetch('/api/calendar/make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ place, language: chosen }) });
      if (res.status === 401) {
        setRun({ status: 'idle' });
        openAuthModal('/generate');
        return;
      }
      if (!res.ok || !res.body) {
        const d = (await res.json().catch(() => null)) as { error?: string } | null;
        setRun({ status: 'error', message: d?.error ?? 'The calendar could not be written. Please try again.' });
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let rest = '';
      let finished = false;
      const take = (e: MakeEvent) => {
        if (e.type === 'done') {
          finished = true;
          router.push(`/c/${e.slug}`);
        } else if (e.type === 'error') {
          finished = true;
          setRun({ status: 'error', message: e.message });
        } else {
          setRun((r) => {
            if (r.status !== 'running') return r;
            if (e.type === 'stage') return { ...r, stage: e.stage };
            if (e.type === 'plan') return { ...r, plan: e.plan };
            const seasons = [...r.seasons];
            seasons[e.season.id - 1] = e.season;
            return { ...r, seasons };
          });
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        rest += decoder.decode(value ?? new Uint8Array(), { stream: !done });
        const lines = rest.split('\n');
        rest = lines.pop() ?? '';
        for (const line of lines) if (line.trim()) take(JSON.parse(line) as MakeEvent);
        if (done) break;
      }
      if (!finished) setRun({ status: 'error', message: 'The connection dropped while the calendar was being written. It may still appear in your account in a few minutes.' });
    } catch {
      setRun({ status: 'error', message: 'The connection dropped while the calendar was being written. It may still appear in your account in a few minutes.' });
    }
  }

  const written = run.status === 'running' ? run.seasons.filter(Boolean).length : 0;
  const stageText =
    run.status !== 'running'
      ? ''
      : run.stage === 'gather'
        ? 'Reading the records for this place'
        : run.stage === 'plan'
          ? 'Planning the whole year'
          : run.stage === 'save'
            ? 'Saving your calendar'
            : written < 72
              ? 'Writing the 72 entries'
              : 'Checking each entry against the records';

  return (
    <>
      <PlaceSearch onPick={setPlace} />

      {mounted && place && (
        <section className="mt-14 min-w-0 lg:mt-20" aria-labelledby="place-name">
          <p style={{ ...label, margin: 0, color: INK_2 }}>
            {[place.region, place.country].filter(Boolean).join(', ')} · {Math.abs(place.latitude).toFixed(2)}° {place.latitude >= 0 ? 'N' : 'S'}, {Math.abs(place.longitude).toFixed(2)}° {place.longitude >= 0 ? 'E' : 'W'}
          </p>
          <h2 id="place-name" className="text-[clamp(2.2rem,6vw,4.5rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1, margin: '10px 0 36px' }}>
            {place.name}
          </h2>

          {basics === null ? (
            <div>
              <p role="alert" style={{ margin: '0 0 16px', fontSize: 17, color: INK_2 }}>The records for this place could not be read just now.</p>
              <button type="button" style={button} onClick={() => setAttempt((n) => n + 1)}>Try again</button>
            </div>
          ) : (
            <PortraitView
              spans={basics?.spans ?? []}
              climate={basics === undefined ? undefined : basics.climate}
              // Sightings are placed by date, so they wait for the list of dates that comes with the weather.
              nature={basics ? nature : undefined}
              holidays={basics?.holidays ?? []}
              climateNote={basics?.error}
              natureNote={natureNote}
              onRetry={() => setAttempt((n) => n + 1)}
            />
          )}

          {basics && run.status !== 'running' && (
            <div className="mt-14 min-w-0" style={{ background: SOFT, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)' }}>
              <h3 className="text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: 0 }}>
                Have its calendar written
              </h3>
              <p style={{ margin: '14px 0 0', maxWidth: '60ch', fontSize: 17, lineHeight: 1.55, color: INK_2 }}>
                {nothing
                  ? 'There is too little on record for this place to write from. Try the nearest larger town.'
                  : 'Seventy-two names, one for every five days of the year, each resting on the records above, with colours taken from this place’s own year. It takes about two minutes and is saved to your account.'}
              </p>

              {!nothing && (
                <>
                  <fieldset className="mt-6 min-w-0" style={{ border: 0, margin: '24px 0 0', padding: 0 }}>
                    <legend style={{ ...label, color: INK_2, padding: 0, marginBottom: 10 }}>Language of the names</legend>
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {choices.map((c) => (
                        <button key={c} type="button" aria-pressed={chosen === c} onClick={() => setLanguage(c === local ? '' : c)} style={{ ...button, background: chosen === c ? INK : '#fff', color: chosen === c ? '#fff' : INK }}>
                          {c}
                        </button>
                      ))}
                      <input
                        aria-label="Another language"
                        placeholder="or another language"
                        value={choices.includes(chosen) ? '' : chosen}
                        onChange={(e) => setLanguage(e.target.value.slice(0, 40))}
                        style={{ ...field, width: 'auto', minHeight: 44, fontSize: 15, borderRadius: 999 }}
                        className="min-w-0 max-w-full flex-1 sm:max-w-[240px]"
                      />
                    </div>
                  </fieldset>

                  <div className="mt-7 flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
                    {accounts ? (
                      <button type="button" onClick={write} disabled={!ready || !isInitialized} style={{ ...primary, minHeight: 52, padding: '0 28px', opacity: ready && isInitialized ? 1 : 0.45 }}>
                        {user ? 'Write my calendar' : 'Sign in to write and save it'}
                      </button>
                    ) : (
                      <p style={{ margin: 0, fontSize: 16, color: INK }}>Accounts are not set up on this copy of the site yet, so a calendar cannot be written and saved here.</p>
                    )}
                    {accounts && (
                      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: INK_2 }}>
                        {user ? 'Up to three calendars a day.' : 'We email you a sign-in link. No password.'}
                      </p>
                    )}
                  </div>
                </>
              )}
              {run.status === 'error' && (
                <p role="alert" style={{ margin: '18px 0 0', fontSize: 16, lineHeight: 1.5, color: INK, borderLeft: `3px solid ${INK}`, paddingLeft: 12 }}>
                  {run.message}
                </p>
              )}
            </div>
          )}

          {basics && run.status === 'running' && (
            <div ref={progress} className="mt-14 grid min-w-0 scroll-mt-28 grid-cols-1 items-center gap-x-8 gap-y-8 lg:grid-cols-2" style={{ background: run.plan?.design.paper ?? SOFT, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)', transition: 'background 600ms' }}>
              <div className="min-w-0">
                <p role="status" className="tabular-nums" style={{ ...label, margin: 0, color: INK }}>
                  <span className="ms-wait mr-2 inline-block h-2 w-2 rounded-full align-middle" style={{ background: INK }} />
                  {stageText}
                  {run.stage !== 'gather' && run.stage !== 'plan' ? ` · ${written} of 72` : ''}
                </p>
                <h3 className="text-[clamp(1.8rem,4vw,3rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '16px 0 0' }}>
                  {run.plan?.title ?? `A calendar for ${place.name}`}
                </h3>
                {run.plan && <p style={{ margin: '14px 0 0', maxWidth: '56ch', fontSize: 17, lineHeight: 1.55, color: INK }}>{run.plan.character}</p>}
                <div aria-hidden className="mt-6 h-1 w-full overflow-hidden rounded-full" style={{ background: LINE }}>
                  <div className="h-full" style={{ width: `${Math.max(4, (written / 72) * 100)}%`, background: INK, transition: 'width 400ms' }} />
                </div>
                <p style={{ margin: '14px 0 0', fontSize: 14, lineHeight: 1.5, color: INK_2 }}>
                  You can leave this page. The calendar is saved to your account when it is finished.
                </p>
              </div>
              <div className="min-w-0">
                <YearWheel
                  spans={basics.spans}
                  entries={Array.from({ length: 72 }, (_, i) => run.seasons[i])}
                  accent={run.plan?.design.accent ?? ACID}
                  centre={
                    <>
                      <p className="text-[clamp(2rem,8vw,3.6rem)] tabular-nums" style={{ margin: 0, lineHeight: 1, letterSpacing: '-0.04em' }}>{written}</p>
                      <p style={{ ...label, margin: '6px 0 0', color: INK_2 }}>of 72 written</p>
                      <p className="text-[clamp(0.8rem,2.4vw,1.05rem)] [overflow-wrap:anywhere]" style={{ margin: '8px 0 0', lineHeight: 1.25, minHeight: '2.5em' }}>
                        {[...run.seasons].reverse().find(Boolean)?.name ?? ''}
                      </p>
                    </>
                  }
                />
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
}
