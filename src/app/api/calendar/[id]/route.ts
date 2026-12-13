/**
 * PATCH /api/calendar/<id>    { title?, isPublic?, season?: { id, name, english, line } }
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
  const body = (await request.json().catch(() => null)) as { title?: unknown; isPublic?: unknown; season?: Record<string, unknown> } | null;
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
