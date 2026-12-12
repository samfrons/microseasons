/**
 * POST /api/calendar/portrait   { place, part: 'climate' | 'nature' }
 * What the public record says about a place: its usual weather in each of the
 * 72 spans, or what has been seen living there and when. Open to everyone;
 * reads free services only and keeps each answer for a month. The two parts
 * are asked for separately because the weather arrives in about two seconds
 * and the sightings take closer to ten.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { languageFor } from '@/lib/almanac/language';
import { climateOf, natureOf, readPlace } from '@/lib/almanac/portrait';
import { SPANS } from '@/lib/almanac/spans';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { place?: unknown; part?: string } | null;
  const place = readPlace(body?.place);
  if (!place) return NextResponse.json({ error: 'Pick a place first.' }, { status: 400 });
  try {
    if (body?.part === 'nature') return NextResponse.json({ nature: await natureOf(place) });
    return NextResponse.json({ place, language: languageFor(place.countryCode), spans: SPANS, climate: await climateOf(place) });
  } catch (e) {
    const what = body?.part === 'nature' ? 'Sightings of plants and animals' : 'The weather record';
    return NextResponse.json({ error: `${what} could not be read for this place${e instanceof Error ? ` (${e.message})` : ''}.` }, { status: 502 });
  }
}
