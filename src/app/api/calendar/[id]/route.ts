/**
 * PATCH /api/calendar/<id>    { title?, isPublic?, season?: { id, name, english, line },
 *                               keep?: { id, kept }, use?: { rewording, option } }
 *   season  rewords an entry by hand
 *   keep    marks an entry as kept (left alone when the rest is written again), or lets it go
 *   use     takes one of the wordings the writing service offered (see ./reword)
 * DELETE /api/calendar/<id>
 * Changes or removes one of the signed-in person's own calendars. The
 * database only lets a person touch their own rows.
 */
import { NextResponse, type NextRequest } from 'next/server';
import type { Season } from '@/lib/almanac/types';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to change this calendar.' }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { title?: unknown; isPublic?: unknown; season?: Record<string, unknown>; keep?: Record<string, unknown>; use?: Record<string, unknown> } | null;
  if (!body) return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

  const change: { title?: string; is_public?: boolean; seasons?: Season[] } = {};
  if (text(body.title, 120)) change.title = text(body.title, 120);
  if (typeof body.isPublic === 'boolean') change.is_public = body.isPublic;

  if (body.season) {
    const id = Number(body.season.id);
    const name = text(body.season.name, 120);
    const line = text(body.season.line, 400);
    if (!(id >= 1 && id <= 72) || !name || !line) return NextResponse.json({ error: 'An entry needs a name and a line.' }, { status: 400 });
    const { data: row } = await supabase.from('calendars').select('seasons').eq('id', params.id).eq('user_id', user.id).single();
    if (!row) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
    change.seasons = (row.seasons as Season[]).map((s) =>
      s.id === id ? { ...s, name, english: text(body.season!.english, 120) || name, line, edited: true } : s,
    );
  }
  const own = async () => {
    const { data } = await supabase.from('calendars').select('seasons').eq('id', params.id).eq('user_id', user.id).single();
    return (data?.seasons as Season[] | undefined) ?? null;
  };

  if (body.keep) {
    const id = Number(body.keep.id);
    if (!(id >= 1 && id <= 72) || typeof body.keep.kept !== 'boolean') return NextResponse.json({ error: 'Say which entry to keep.' }, { status: 400 });
    const seasons = change.seasons ?? (await own());
    if (!seasons) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
    const kept = body.keep.kept;
    change.seasons = seasons.map((s) => (s.id === id ? { ...s, kept } : s));
  }

  if (body.use) {
    // The wording is read from what the writing service offered, never from the page, so the record it cites is the one that was checked.
    const { data: offered } = await supabase.from('rewordings').select('season_id, options').eq('id', String(body.use.rewording)).eq('calendar_id', params.id).maybeSingle();
    const option = (offered?.options as Pick<Season, 'name' | 'english' | 'line' | 'basis'>[] | undefined)?.[Number(body.use.option)];
    if (!offered || !option) return NextResponse.json({ error: 'That wording is no longer on offer. Ask for new ones.' }, { status: 404 });
    const seasons = change.seasons ?? (await own());
    if (!seasons) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
    change.seasons = seasons.map((s) => (s.id === offered.season_id ? { ...s, name: option.name, english: option.english || option.name, line: option.line, basis: option.basis, edited: false, kept: true } : s));
  }

  if (!Object.keys(change).length) return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

  const { data, error } = await supabase.from('calendars').update(change).eq('id', params.id).eq('user_id', user.id).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'The change could not be saved. Try again in a moment.' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Sign in to delete this calendar.' }, { status: 401 });
  const { data, error } = await supabase.from('calendars').delete().eq('id', params.id).eq('user_id', user.id).select('id').maybeSingle();
  if (error) return NextResponse.json({ error: 'The calendar could not be deleted. Try again in a moment.' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'That calendar was not found in your account.' }, { status: 404 });
  return NextResponse.json({ ok: true });
}
