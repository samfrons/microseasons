/**
 * /c/<slug>: one made calendar. Its wheel and 72 entries in its own colours,
 * its design, and the records it was written from. The database decides who
 * may read it: its owner always, anyone else only once it has been shared.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Entries } from '@/components/Almanac/Entries';
import { OwnerBar } from '@/components/Almanac/OwnerBar';
import { shiftText, shifts } from '@/lib/almanac/shift';
import { measures, unitsFor } from '@/lib/almanac/units';
import { canWrite } from '@/lib/almanac/writers';
import { PortraitView } from '@/components/Almanac/PortraitView';
import { YearWheel } from '@/components/Almanac/YearWheel';
import { SiteFooter } from '@/components/Commons/ui';
import { inkOn, isHex } from '@/lib/almanac/colour';
import type { CalendarPlan, Portrait, Season } from '@/lib/almanac/types';
import { FONT_MONO, FONT_TITLE, INK, INK_2, SOFT } from '@/lib/design';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface Row {
  id: string;
  user_id: string;
  title: string;
  place_name: string;
  is_public: boolean;
  place: Portrait;
  plan: CalendarPlan;
  seasons: Season[];
  created_at: string;
}

async function load(slug: string) {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const [{ data }, { data: auth }] = await Promise.all([
    supabase.from('calendars').select('id, user_id, title, place_name, is_public, place, plan, seasons, created_at').eq('slug', slug).maybeSingle(),
    supabase.auth.getUser(),
  ]);
  return data ? { row: data as Row, owner: auth.user?.id === (data as Row).user_id } : null;
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const found = await load(params.slug);
  if (!found) return { title: 'Calendar not found | Microseasons', robots: { index: false } };
  return {
    title: `${found.row.title} | Microseasons`,
    description: `A calendar of 72 short seasons for ${found.row.place_name}, written from its own weather and sightings.`,
    robots: found.row.is_public ? undefined : { index: false, follow: false },
  };
}

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

export default async function CalendarPage({ params }: { params: { slug: string } }) {
  const found = await load(params.slug);
  if (!found) notFound();
  const { row, owner } = found;
  const { plan, seasons, place: portrait } = row;
  const paper = isHex(plan.design.paper) ? plan.design.paper : SOFT;
  const onPaper = inkOn(paper);
  const bilingual = plan.language.toLowerCase() !== 'english';
  const temps = portrait.climate?.spans.length === 72 ? portrait.climate.spans.map((c) => c.t) : null;
  // Calendars saved since December 2026 carry the same place's temperatures thirty years apart.
  const past = portrait.past ?? null;
  const changes = past ? shifts(past).map((s) => shiftText(s, past, measures(unitsFor(portrait.place.countryCode)))) : undefined;
  const swatches = [...plan.design.quarters, plan.design.accent].filter(isHex);

  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <header style={{ background: paper, color: onPaper }}>
        <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 items-center gap-x-4 gap-y-10 px-5 pb-12 pt-28 md:px-10 lg:grid-cols-2 lg:gap-x-8 lg:px-14 lg:pt-36">
          <div className="min-w-0">
            <p className="[overflow-wrap:anywhere]" style={{ ...mono, margin: 0, opacity: 0.75 }}>72 short seasons · {row.place_name}</p>
            <h1 className="text-[clamp(2.4rem,6.4vw,5.4rem)] [overflow-wrap:anywhere]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '16ch' }}>
              {plan.title}
            </h1>
            {bilingual && plan.titleEnglish !== plan.title && (
              <p className="text-[clamp(1.1rem,2vw,1.5rem)] [overflow-wrap:anywhere]" style={{ margin: '12px 0 0', opacity: 0.75 }}>{plan.titleEnglish}</p>
            )}
            <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '22px 0 0', lineHeight: 1.5, maxWidth: '54ch' }}>{plan.character}</p>
          </div>
          <div className="min-w-0" style={{ color: INK }}>
            <YearWheel spans={portrait.spans} entries={seasons.map((s) => ({ name: s.name, colour: s.colour }))} terms={plan.terms.map((t) => t.name)} accent={plan.design.accent} anchors />
          </div>
        </div>
      </header>

      {owner && <OwnerBar id={row.id} isPublic={row.is_public} />}

      <div className={owner ? 'pt-6' : 'pt-12'}>
        <Entries calendarId={row.id} owner={owner} bilingual={bilingual} terms={plan.terms} seasons={seasons} spans={portrait.spans} temps={temps} changes={changes} voice={plan.voice} canWrite={owner && canWrite()} />
        {past && (
          <p className="mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14" style={{ margin: '24px auto 0', fontSize: 14, lineHeight: 1.5, color: INK_2 }}>
            <span className="block" style={{ maxWidth: '72ch' }}>
              &ldquo;Then and now&rdquo; sets {past.nowYears[0]}&ndash;{past.nowYears[1]} beside {past.thenYears[0]}&ndash;{past.thenYears[1]} in NASA&rsquo;s weather model, on a grid of about 50 km. It is modelled, not measured at a weather station: good to about half a degree, and rougher on coasts and in mountains.
            </span>
          </p>
        )}
      </div>

      <section className="mx-auto w-full max-w-[1400px] px-5 pb-16 pt-16 md:px-10 lg:px-14">
        <p style={{ ...mono, margin: 0, color: INK_2 }}>Its design</p>
        <h2 className="text-[clamp(1.8rem,4vw,3.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '10px 0 0' }}>Colours and a motif from the place itself</h2>
        <div className="mt-8 grid min-w-0 grid-cols-1 gap-x-8 gap-y-8 lg:grid-cols-2">
          <div className="min-w-0">
            <div className="flex h-16 w-full overflow-hidden" style={{ borderRadius: 12, border: `1px solid ${INK}` }} role="img" aria-label="The calendar's 72 colours in order through the year">
              {seasons.map((s) => (
                <span key={s.id} className="h-full flex-1" style={{ background: s.colour }} />
              ))}
            </div>
            <ul className="mt-4 flex min-w-0 flex-wrap gap-2" style={{ listStyle: 'none', margin: '16px 0 0', padding: 0 }}>
              {swatches.map((hex, i) => (
                <li key={`${hex}${i}`} className="inline-flex items-center gap-2" style={{ ...mono, border: '1px solid #e4e4e4', borderRadius: 999, padding: '5px 12px 5px 6px' }}>
                  <span aria-hidden className="inline-block h-5 w-5 rounded-full" style={{ background: hex, border: `1px solid ${INK}` }} />
                  {i < plan.design.quarters.length ? `Quarter ${i + 1}` : 'Accent'} {hex}
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0">
            <p style={{ ...mono, margin: 0, color: INK_2 }}>Motif</p>
            <p className="text-[clamp(1.1rem,1.8vw,1.4rem)] [overflow-wrap:anywhere]" style={{ margin: '8px 0 0', lineHeight: 1.45, maxWidth: '48ch' }}>{plan.design.motif}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1400px] px-5 pb-24 md:px-10 lg:px-14">
        <p style={{ ...mono, margin: 0, color: INK_2 }}>What it was written from</p>
        <h2 className="text-[clamp(1.8rem,4vw,3.2rem)]" style={{ fontWeight: 400, letterSpacing: '-0.035em', lineHeight: 1.05, margin: '10px 0 36px' }}>The records for {portrait.place.name}</h2>
        <PortraitView spans={portrait.spans} climate={portrait.climate} nature={portrait.nature} holidays={portrait.holidays} units={unitsFor(portrait.place.countryCode)} climateNote={portrait.gaps[0]} natureNote={portrait.gaps[portrait.gaps.length - 1]} />
      </section>

      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
