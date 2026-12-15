/**
 * POST /api/calendar/<id>/reword   { season, way: 'wordings' | 'record' | 'steer', hint? }
 * Offers three other wordings for one entry of the signed-in person's own
 * calendar. Each is checked against the records for its days, and those that
 * claim what the records do not show are dropped. Nothing in the calendar
 * changes here: the owner picks one, and PATCH /api/calendar/<id> saves it.
 *
 * Costs well under one US cent a time (see src/lib/almanac/models.ts), so it
 * is limited to REWORD_DAILY_LIMIT a person a day (40 unless set) and
 * REWORD_SITE_DAILY_LIMIT a day for everyone together (2,000 unless set).
 */
import { NextResponse, type NextRequest } from 'next/server';
import { BUDGET_MESSAGE, REWORD_ESTIMATE_USD } from '@/lib/almanac/budget';
import { costOf, type Option } from '@/lib/almanac/models';
import type { RewordWay } from '@/lib/almanac/prompts';
import type { CalendarPlan, Portrait, Season, Usage } from '@/lib/almanac/types';
import { otherUnits, unitsFor } from '@/lib/almanac/units';
import { canWrite, writersWithinBudget } from '@/lib/almanac/writers';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const DAILY_LIMIT = Number(process.env.REWORD_DAILY_LIMIT ?? 40);
const SITE_DAILY_LIMIT = Number(process.env.REWORD_SITE_DAILY_LIMIT ?? 2000);
const WAYS: RewordWay[] = ['wordings', 'record', 'steer'];

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const usage: Usage[] = [];
  if (!canWrite()) return NextResponse.json({ error: 'The writing service is not set up on this site yet.' }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { season?: unknown; way?: unknown; hint?: unknown } | null;
  const id = Number(body?.season);
  const way = WAYS.find((w) => w === body?.way);
  const hint = typeof body?.hint === 'string' ? body.hint.replace(/["\n\r]/g, ' ').trim().slice(0, 160) : '';
  if (!(Number.isInteger(id) && id >= 1 && id <= 72) || !way) return NextResponse.json({ error: 'Say which entry to write again.' }, { status: 400 });
  if (way === 'steer' && hint.length < 3) return NextResponse.json({ error: 'Add a few words to steer it by.' }, { status: 400 });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to change this calendar.' }, { status: 401 });

  const { data: row } = await supabase.from('calendars').select('place, plan, seasons').eq('id', params.id).eq('user_id', user.id).maybeSingle();
  if (!row) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
  const portrait = row.place as Portrait;
  const plan = row.plan as CalendarPlan;
  const season = (row.seasons as Season[]).find((s) => s.id === id);
  if (!season) return NextResponse.json({ error: 'That entry was not found.' }, { status: 404 });

  const since = new Date(Date.now() - 86400_000).toISOString();
  const { count, error: countError } = await supabase.from('rewordings').select('id', { count: 'exact', head: true }).gte('created_at', since);
  if (countError) return NextResponse.json({ error: 'Your account could not be read. Try again in a moment.' }, { status: 500 });
  if ((count ?? 0) >= DAILY_LIMIT) return NextResponse.json({ error: `You can have ${DAILY_LIMIT} entries written again a day. Come back tomorrow, or reword this one by hand.` }, { status: 429 });
  const { data: siteCount, error: siteError } = await supabase.rpc('rewordings_last_day');
  // If the count cannot be read, nothing is written: the limit is what keeps the cost bounded.
  if (siteError || typeof siteCount !== 'number') return NextResponse.json({ error: 'The writing service could not be reached. Try again in a moment.' }, { status: 500 });
  if (siteCount >= SITE_DAILY_LIMIT) return NextResponse.json({ error: 'The writing service is resting for today. Come back tomorrow, or reword this one by hand.' }, { status: 429 });

  const chosen = await writersWithinBudget(supabase, usage, REWORD_ESTIMATE_USD);
  if (chosen === 'none') return NextResponse.json({ error: 'The writing service is not set up on this site yet.' }, { status: 503 });
  if (chosen === 'unknown') return NextResponse.json({ error: 'The writing service could not be reached. Try again in a moment.' }, { status: 500 });
  if (chosen === 'over') return NextResponse.json({ error: BUDGET_MESSAGE }, { status: 429 });
  const { data: run, error: runError } = await supabase.from('rewordings').insert({ user_id: user.id, calendar_id: params.id, season_id: id }).select('id').single();
  if (runError || !run) return NextResponse.json({ error: 'Your account could not be written to. Try again in a moment.' }, { status: 500 });

  let options: Option[] = [];
  let failed = false;
  try {
    const drafts = await chosen.writers.reword(portrait, plan, season, way, hint, plan.voice);
    const units = unitsFor(portrait.place.countryCode);
    const tidy = drafts
      .map((o) => ({ name: o.name.trim().slice(0, 120), english: (o.english || o.name).trim().slice(0, 120), line: o.line.trim().slice(0, 400), basis: o.basis.trim().slice(0, 300) }))
      .filter((o) => o.name && o.line && !otherUnits(`${o.name} ${o.line} ${o.basis}`, units));
    // Each wording is read against the records on its own. If the check itself fails, the wording stands, as when a calendar is first written.
    const verdicts = await Promise.all(tidy.map((o) => chosen.writers.check(portrait, [id], [{ ...season, ...o }]).catch(() => [])));
    options = tidy.filter((_, i) => verdicts[i].length === 0);
  } catch (e) {
    console.error('calendar/reword', e);
    failed = true;
  }
  await supabase.rpc('finish_rewording', {
    rew_id: run.id,
    opts: options,
    tokens_in: usage.reduce((a, u) => a + u.input, 0),
    tokens_out: usage.reduce((a, u) => a + u.output, 0),
    cost: costOf(usage),
  });

  if (failed) return NextResponse.json({ error: 'The entry could not be written again just now. Try again in a moment.' }, { status: 502 });
  if (!options.length) return NextResponse.json({ error: 'None of the new wordings held up against the records. Try again, or try another way.' }, { status: 422 });
  return NextResponse.json({ rewording: run.id, options, left: Math.max(0, DAILY_LIMIT - (count ?? 0) - 1) });
}
