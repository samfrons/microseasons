/**
 * POST /api/calendar/make   { place, language? }
 * Writes a calendar for a place and saves it to the signed-in person's
 * account. The answer is a stream of JSON lines (MakeEvent), so the page can
 * show the plan and each entry as it is written.
 *
 * Where no writing service is set up, the calendar is written by rules from
 * the records (src/lib/almanac/rules.ts): the same one the page already
 * shows, at no cost. With ANTHROPIC_API_KEY set this is the one route that
 * spends money: about 25 to 35 US cents of
 * Anthropic model use per calendar (prices in src/lib/almanac/models.ts). It
 * therefore runs only for a signed-in person, at most DAILY_LIMIT times per
 * person per day and SITE_DAILY_LIMIT times a day for everyone together; every run is recorded in the `generations` table, which
 * its owner cannot edit or delete.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { makeCalendar } from '@/lib/almanac/make';
import { anthropicWriters, costOf } from '@/lib/almanac/models';
import { ollamaWriters } from '@/lib/almanac/ollamaWriters';
import { rulesWriters } from '@/lib/almanac/rules';
import { sampleWriters } from '@/lib/almanac/sampleWriters';
import { gatherPortrait, readPlace } from '@/lib/almanac/portrait';
import type { MakeEvent, Usage } from '@/lib/almanac/types';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
// Five minutes covers Anthropic's models. A local model takes longer, which is fine where the
// site runs on the owner's own machine (no limit there) but not on Vercel.
export const maxDuration = 300;

const DAILY_LIMIT = Number(process.env.CALENDAR_DAILY_LIMIT ?? 3);
// Everyone together: at about 35 US cents a calendar, 100 a day is at most about 35 US dollars a day.
const SITE_DAILY_LIMIT = Number(process.env.CALENDAR_SITE_DAILY_LIMIT ?? 100);

const slugify = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'calendar';

export async function POST(request: NextRequest) {
  // Who writes: Anthropic's models (needs ANTHROPIC_API_KEY and costs money), a model
  // run under Ollama on the owner's own machine (CALENDAR_WRITER=ollama, free but slow), or, on a
  // developer's machine only, plainly marked sample text (CALENDAR_WRITER=sample).
  const sample = process.env.NODE_ENV !== 'production' && process.env.CALENDAR_WRITER === 'sample';
  const local = process.env.CALENDAR_WRITER === 'ollama';
  // With none of those, the calendar is written by rules from the records: free and immediate.
  const rules = !sample && !local && !process.env.ANTHROPIC_API_KEY;
  const body = (await request.json().catch(() => null)) as { place?: unknown; language?: unknown } | null;
  const place = readPlace(body?.place);
  if (!place) return NextResponse.json({ error: 'Pick a place first.' }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to have a calendar written and saved.' }, { status: 401 });

  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count, error: countError } = await supabase.from('generations').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if (countError) return NextResponse.json({ error: 'Your account could not be read. Try again in a moment.' }, { status: 500 });
  if ((count ?? 0) >= DAILY_LIMIT) {
    return NextResponse.json({ error: `You can have ${DAILY_LIMIT} calendars written a day. Come back tomorrow for another.` }, { status: 429 });
  }
  const { data: siteCount, error: siteError } = await supabase.rpc('generations_last_day');
  // If the count cannot be read, nothing is written: the limit is what keeps the cost bounded.
  if (siteError || typeof siteCount !== 'number') return NextResponse.json({ error: 'The writing service could not be reached. Try again in a moment.' }, { status: 500 });
  if (siteCount >= SITE_DAILY_LIMIT) {
    return NextResponse.json({ error: 'So many calendars were written today that the writing service is resting. Come back tomorrow.' }, { status: 429 });
  }
  const { data: run, error: runError } = await supabase.from('generations').insert({ user_id: user.id, place_name: place.name }).select('id').single();
  if (runError || !run) return NextResponse.json({ error: 'Your account could not be written to. Try again in a moment.' }, { status: 500 });

  const usage: Usage[] = [];
  const settle = (ok: boolean) =>
    supabase.rpc('finish_generation', {
      gen_id: run.id,
      was_ok: ok,
      tokens_in: usage.reduce((a, u) => a + u.input, 0),
      tokens_out: usage.reduce((a, u) => a + u.output, 0),
      cost: costOf(usage),
    });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // If the visitor closes the page the writing carries on and the calendar is still saved to their account.
      const emit = (e: MakeEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          /* nobody is listening any more */
        }
      };
      try {
        // The page says how long to expect: about two minutes with Anthropic's models, a quarter of an hour with a local one.
        emit({ type: 'stage', stage: 'gather', minutes: rules ? undefined : local ? 15 : 2 });
        const portrait = await gatherPortrait(place);
        if (!portrait.climate && !portrait.nature) throw new Error('Neither the weather record nor any sightings could be read for this place, so there is nothing to write from.');
        const language = typeof body?.language === 'string' && body.language.trim() ? body.language.trim().slice(0, 40) : portrait.language.name;

        const made = await makeCalendar(portrait, language, rules ? rulesWriters() : sample ? sampleWriters() : local ? ollamaWriters(usage) : anthropicWriters(usage), emit);

        emit({ type: 'stage', stage: 'save' });
        const slug = `${slugify(place.name)}-${Math.random().toString(36).slice(2, 8)}`;
        const { error } = await supabase.from('calendars').insert({
          user_id: user.id,
          slug,
          title: made.plan.title,
          place_name: [place.name, place.country].filter(Boolean).join(', '),
          country_code: place.countryCode || null,
          latitude: place.latitude,
          longitude: place.longitude,
          place: portrait,
          plan: made.plan,
          seasons: made.seasons,
        });
        if (error) throw new Error('The calendar was written but could not be saved. Please try again.');
        await settle(true);
        emit({ type: 'done', slug });
      } catch (e) {
        console.error('calendar/make', e);
        await settle(false);
        emit({ type: 'error', message: e instanceof Error ? e.message : 'The calendar could not be written. Please try again.' });
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed by the visitor leaving */
        }
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  });
}
