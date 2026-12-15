/**
 * POST /api/calendar/<id>/voice   { voice }
 * Writes the signed-in person's calendar again in another voice, leaving
 * alone every entry they have kept or reworded by hand. The answer is a
 * stream of JSON lines (MakeEvent), like the first writing.
 *
 * It costs about as much as a new calendar without its plan, so it counts as
 * one of the person's calendars for the day and against the site's daily
 * limit (see ../../make/route.ts).
 */
import { NextResponse, type NextRequest } from 'next/server';
import { BUDGET_MESSAGE, CALENDAR_ESTIMATE_USD } from '@/lib/almanac/budget';
import { rewriteCalendar } from '@/lib/almanac/make';
import { costOf } from '@/lib/almanac/models';
import { isKept, type CalendarPlan, type MakeEvent, type Portrait, type Season, type Usage } from '@/lib/almanac/types';
import { isVoice } from '@/lib/almanac/voices';
import { canWrite, writersWithinBudget } from '@/lib/almanac/writers';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const DAILY_LIMIT = Number(process.env.CALENDAR_DAILY_LIMIT ?? 3);
const SITE_DAILY_LIMIT = Number(process.env.CALENDAR_SITE_DAILY_LIMIT ?? 100);

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const usage: Usage[] = [];
  if (!canWrite()) return NextResponse.json({ error: 'The writing service is not set up on this site yet.' }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { voice?: unknown } | null;
  if (!isVoice(body?.voice)) return NextResponse.json({ error: 'Choose a voice first.' }, { status: 400 });
  const voice = body.voice;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to change this calendar.' }, { status: 401 });

  const { data: row } = await supabase.from('calendars').select('slug, place_name, place, plan, seasons').eq('id', params.id).eq('user_id', user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
  const portrait = row.place as Portrait;
  const plan = row.plan as CalendarPlan;
  const seasons = row.seasons as Season[];
  if (seasons.every(isKept)) return NextResponse.json({ error: 'Every entry is kept, so there is nothing to write again.' }, { status: 400 });

  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count, error: countError } = await supabase.from('generations').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if (countError) return NextResponse.json({ error: 'Your account could not be read. Try again in a moment.' }, { status: 500 });
  if ((count ?? 0) >= DAILY_LIMIT) {
    return NextResponse.json({ error: `Writing a calendar again counts as one of your ${DAILY_LIMIT} calendars a day, and today's are used. Come back tomorrow.` }, { status: 429 });
  }
  const { data: siteCount, error: siteError } = await supabase.rpc('generations_last_day');
  if (siteError || typeof siteCount !== 'number') return NextResponse.json({ error: 'The writing service could not be reached. Try again in a moment.' }, { status: 500 });
  if (siteCount >= SITE_DAILY_LIMIT) return NextResponse.json({ error: 'So many calendars were written today that the writing service is resting. Come back tomorrow.' }, { status: 429 });
  const chosen = await writersWithinBudget(supabase, usage, CALENDAR_ESTIMATE_USD);
  if (chosen === 'none') return NextResponse.json({ error: 'The writing service is not set up on this site yet.' }, { status: 503 });
  if (chosen === 'unknown') return NextResponse.json({ error: 'The writing service could not be reached. Try again in a moment.' }, { status: 500 });
  if (chosen === 'over') return NextResponse.json({ error: BUDGET_MESSAGE }, { status: 429 });
  const { data: run, error: runError } = await supabase.from('generations').insert({ user_id: user.id, place_name: String(row.place_name).slice(0, 200) }).select('id').single();
  if (runError || !run) return NextResponse.json({ error: 'Your account could not be written to. Try again in a moment.' }, { status: 500 });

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
      // If the owner closes the page the writing carries on and is still saved.
      const emit = (e: MakeEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`));
        } catch {
          /* nobody is listening any more */
        }
      };
      try {
        const made = await rewriteCalendar(portrait, plan, seasons, voice, chosen.writers, emit);
        emit({ type: 'stage', stage: 'save' });
        // Entries kept or reworded while this ran are left as the owner now has them.
        const { data: now } = await supabase.from('calendars').select('seasons').eq('id', params.id).eq('user_id', user.id).maybeSingle();
        const latest = (now?.seasons as Season[] | undefined) ?? seasons;
        const merged = made.seasons.map((s, i) => (latest[i] && isKept(latest[i]) ? latest[i] : s));
        const { error } = await supabase.from('calendars').update({ plan: made.plan, seasons: merged }).eq('id', params.id).eq('user_id', user.id);
        if (error) throw new Error('The entries were written but could not be saved. Please try again.');
        await settle(true);
        emit({ type: 'done', slug: row.slug as string });
      } catch (e) {
        console.error('calendar/voice', e);
        await settle(false);
        emit({ type: 'error', message: e instanceof Error ? e.message : 'The calendar could not be written again. Please try again.' });
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed by the owner leaving */
        }
      }
    },
  });

  return new Response(stream, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' },
  });
}
