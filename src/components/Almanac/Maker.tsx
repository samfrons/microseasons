'use client';

/**
 * "Make your own calendar". The visitor names a place and its 72 seasons are
 * on the page as soon as the records arrive: written by rules in the browser,
 * with no account and no writing service. Below it, for anyone who wants
 * more: the records it was written from, and a way to keep it (and, where a
 * writing service is switched on, to have it rewritten in fuller words).
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Fold } from '@/components/Commons/Fold';
import { ACID, INK, INK_2, LINE, SOFT } from '@/lib/design';
import { writeByRules } from '@/lib/almanac/rules';
import type { MakeEvent, Place, Portrait } from '@/lib/almanac/types';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';
import { useMakerStore } from '@/store/useMakerStore';
import { EXAMPLE_PLACES } from './examples';
import { InstantCalendar } from './InstantCalendar';
import { PlaceSearch } from './PlaceSearch';
import { unitsFor } from '@/lib/almanac/units';
import { PortraitView } from './PortraitView';
import { YearWheel } from './YearWheel';
import { button, field, label, primary } from './ui';

/** True while this tab is receiving a calendar; outlives a redraw of the page. */
let receiving = false;

/** A place carried in the page's address, so a calendar can be linked to: /generate?place=Oaxaca&lat=17.061&lon=-96.725&cc=MX */
function placeFromAddress(search: string): Place | null {
  const q = new URLSearchParams(search);
  const latitude = Number(q.get('lat'));
  const longitude = Number(q.get('lon'));
  const name = (q.get('place') ?? '').trim().slice(0, 80);
  if (!q.has('lat') || !q.has('lon') || !name || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const countryCode = (q.get('cc') ?? '').toUpperCase();
  return {
    name,
    region: (q.get('region') ?? '').trim().slice(0, 80),
    country: (q.get('country') ?? '').trim().slice(0, 60),
    countryCode: /^[A-Z]{2}$/.test(countryCode) ? countryCode : '',
    latitude: Math.round(latitude * 1000) / 1000,
    longitude: Math.round(longitude * 1000) / 1000,
  };
}

function addressFor(p: Place): string {
  const q = new URLSearchParams({ place: p.name, lat: String(p.latitude), lon: String(p.longitude) });
  if (p.countryCode) q.set('cc', p.countryCode);
  if (p.region) q.set('region', p.region);
  if (p.country) q.set('country', p.country);
  return `/generate?${q}`;
}

export function Maker({
  writer,
  intro,
  aside,
}: {
  /** What saving does on this copy of the site: keep the rule-written calendar, or have a language model rewrite it first. */
  writer: 'rules' | 'model';
  /** The page's heading and opening sentence, shown above the search box. */
  intro: ReactNode;
  /** Shown beside the search box on a wide screen and under it on a phone. */
  aside: ReactNode;
}) {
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
  useEffect(() => {
    // A place in the address wins over the one remembered on this device.
    const linked = placeFromAddress(window.location.search);
    const kept = useMakerStore.getState().place;
    if (linked && (!kept || kept.latitude !== linked.latitude || kept.longitude !== linked.longitude)) setPlace(linked);
    setMounted(true);
  }, [setPlace]);

  const basics = useMakerStore((s) => s.basics);
  const nature = useMakerStore((s) => s.nature);
  const natureNote = useMakerStore((s) => s.natureNote);
  const past = useMakerStore((s) => s.past);
  const run = useMakerStore((s) => s.run);
  const setRun = useMakerStore((s) => s.setRun);
  const loadRecords = useMakerStore((s) => s.loadRecords);
  const progress = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLElement>(null);
  const justPicked = useRef(false);
  const [copied, setCopied] = useState(false);

  const placeKey = place ? `${place.latitude},${place.longitude}` : '';
  useEffect(() => {
    if (!mounted || !place) return;
    loadRecords();
    // The address always names the place on show, so it can be copied or bookmarked.
    window.history.replaceState(null, '', addressFor(place) + window.location.hash);
    setCopied(false);
    if (justPicked.current) {
      justPicked.current = false;
      result.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, placeKey, loadRecords]);
  // Coming back to this page after a calendar was finished: start clean.
  useEffect(() => {
    if (!receiving) setRun((r) => (r.status === 'running' ? { status: 'idle' } : r));
  }, [setRun]);

  const pick = (p: Place) => {
    justPicked.current = true;
    setPlace(p);
  };

  // The calendar is written here, from whatever has arrived: the weather first, the sightings a few seconds later.
  const portrait = useMemo<Portrait | null>(
    () => (place && basics ? { place, language: basics.language, spans: basics.spans, climate: basics.climate, nature: nature ?? null, holidays: basics.holidays, gaps: [], past: past ?? null } : null),
    [place, basics, nature, past],
  );
  const made = useMemo(() => (portrait && (portrait.climate || portrait.nature) ? writeByRules(portrait) : null), [portrait]);

  const accounts = isSupabaseConfigured();
  const nothing = !!basics && basics.climate === null && nature === null;
  const local = basics?.language.name ?? 'English';
  const choices = local === 'English' ? ['English'] : [local, 'English'];
  const chosen = language || local;
  const units = unitsFor(place?.countryCode);

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  async function write() {
    if (!place || !made) return;
    if (!user) {
      openAuthModal('/generate');
      return;
    }
    receiving = true;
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
        setRun({ status: 'error', message: d?.error ?? 'The calendar could not be saved. Please try again.' });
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
            if (e.type === 'stage') return { ...r, stage: e.stage, minutes: e.minutes ?? r.minutes };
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
      if (!finished) setRun({ status: 'error', message: 'The connection dropped while the calendar was being saved. It may still appear in your account in a few minutes.' });
    } catch {
      setRun({ status: 'error', message: 'The connection dropped while the calendar was being saved. It may still appear in your account in a few minutes.' });
    } finally {
      receiving = false;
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
      <div className="grid min-w-0 grid-cols-1 items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0">
          {intro}
          {/* While a calendar is being saved the place stays as it is. */}
          {run.status !== 'running' && (
            <div className="mt-7">
              <PlaceSearch onPick={pick} examples={EXAMPLE_PLACES} />
            </div>
          )}
        </div>
        {aside}
      </div>

      {mounted && place && (
        <section ref={result} className="mt-14 min-w-0 scroll-mt-24 lg:mt-20" aria-labelledby="place-name">
          <p style={{ ...label, margin: 0, color: INK_2 }}>
            {[place.region, place.country].filter(Boolean).join(', ')} · {Math.abs(place.latitude).toFixed(2)}° {place.latitude >= 0 ? 'N' : 'S'}, {Math.abs(place.longitude).toFixed(2)}° {place.longitude >= 0 ? 'E' : 'W'}
          </p>
          <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3" style={{ margin: '10px 0 32px' }}>
            <h2 id="place-name" className="min-w-0 text-[clamp(2.2rem,6vw,4.5rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1, margin: 0 }}>
              {place.name}
            </h2>
            <div className="flex items-center gap-3">
              <button type="button" onClick={copy} style={button}>
                Copy the link to this calendar
              </button>
              <span role="status" style={{ ...label, color: INK_2, minWidth: '6ch' }}>{copied ? 'Copied' : ''}</span>
            </div>
          </div>

          {basics === undefined && (
            <p role="status" className="ms-wait" style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: INK_2, minHeight: 240 }}>
              Reading ten years of weather for this place. Its 72 seasons appear in a second or two…
            </p>
          )}
          {basics === null && (
            <div>
              <p role="alert" style={{ margin: '0 0 16px', fontSize: 17, color: INK_2 }}>The records for this place could not be read just now.</p>
              <button type="button" style={button} onClick={() => loadRecords(true)}>Try again</button>
            </div>
          )}
          {basics && !made && (
            <p role={nothing ? 'alert' : 'status'} className={nothing ? '' : 'ms-wait'} style={{ margin: 0, fontSize: 17, lineHeight: 1.5, color: INK_2, maxWidth: '60ch' }}>
              {nothing ? 'There is too little on record for this place to write from. Try the nearest larger town.' : `${basics.error ?? 'The weather record could not be read.'} Looking at what has been seen living here instead…`}
            </p>
          )}

          {basics && made && run.status !== 'running' && (
            <InstantCalendar key={placeKey} placeName={place.name} spans={basics.spans} made={made} past={basics.climate ? past : null} units={units} stillReading={nature === undefined} />
          )}

          {basics && made && run.status !== 'running' && (
            <div className="mt-14 min-w-0" style={{ background: SOFT, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)' }}>
              <h3 className="text-[clamp(1.6rem,3.6vw,2.6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: 0 }}>
                {!accounts ? 'Keep it' : writer === 'model' ? 'Have it rewritten in fuller words' : 'Keep it and make it yours'}
              </h3>
              <p style={{ margin: '14px 0 0', maxWidth: '62ch', fontSize: 17, lineHeight: 1.55, color: INK_2 }}>
                {!accounts
                  ? 'The link above always opens this place’s calendar, written fresh from the latest records. Copy it, bookmark it or send it to someone.'
                  : writer === 'model'
                    ? 'A language model plans the whole year and rewrites all 72 from the same records, checked against them, with colours taken from this place’s own year. It takes a few minutes and is saved to your account, where you can reword any entry.'
                    : 'Save it to your account to reword any of the 72 names in your own words and share it at its own address. Saving takes a second.'}
              </p>

              {accounts && writer === 'model' && (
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
              )}

              {accounts && (
                <div className="mt-7 flex min-w-0 flex-wrap items-center gap-x-5 gap-y-3">
                  <button type="button" onClick={write} disabled={!isInitialized} style={{ ...primary, minHeight: 52, padding: '0 28px', opacity: isInitialized ? 1 : 0.45 }}>
                    {writer === 'model' ? (user ? 'Write my calendar' : 'Sign in to write and save it') : user ? 'Save my calendar' : 'Sign in to save it'}
                  </button>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: INK_2 }}>{user ? 'Up to three calendars a day.' : 'We email you a sign-in link. No password.'}</p>
                </div>
              )}
              {run.status === 'error' && (
                <p role="alert" style={{ margin: '18px 0 0', fontSize: 16, lineHeight: 1.5, color: INK, borderLeft: `3px solid ${INK}`, paddingLeft: 12 }}>
                  {run.message}
                </p>
              )}
            </div>
          )}

          {basics && run.status === 'running' && (
            <div ref={progress} className="grid min-w-0 scroll-mt-28 grid-cols-1 items-center gap-x-8 gap-y-8 lg:grid-cols-2" style={{ background: run.plan?.design.paper ?? SOFT, borderRadius: 16, padding: 'clamp(20px, 4vw, 40px)', transition: 'background 600ms' }}>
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
                  {run.minutes ? `This takes about ${run.minutes} minutes. ` : ''}You can leave this page. The calendar is saved to your account when it is finished.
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

          {basics && (
            <Fold
              className="mt-10"
              id="records"
              title={`The records for ${place.name}`}
              note="Ten years of weather in a chart, the turning points of its year, what has been seen living there, and its public holidays."
            >
              <div className="pt-4">
                <PortraitView
                  spans={basics.spans}
                  climate={basics.climate}
                  nature={nature}
                  holidays={basics.holidays}
                  units={units}
                  climateNote={basics.error}
                  natureNote={natureNote}
                  onRetry={() => loadRecords(true)}
                />
              </div>
            </Fold>
          )}
        </section>
      )}
    </>
  );
}
