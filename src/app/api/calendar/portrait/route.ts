/**
 * POST /api/calendar/portrait   { place, part: 'climate' | 'nature' | 'past' | 'ties' }
 * What the public record says about a place: its usual weather in each of the
 * 72 spans, or what has been seen living there and when. Open to everyone;
 * reads free services only and keeps each answer for a month. The two parts
 * are asked for separately because the weather arrives in about two seconds
 * and the sightings take closer to ten. A third part, 'past', is the same
 * place's temperatures thirty years apart, for "how far has it moved". A
 * fourth, 'ties', is asked for only when a visitor reaches that part of the
 * page: the regions its half-year birds are recorded in the rest of the year.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { languageFor } from '@/lib/almanac/language';
import { climateOf, holidaysOf, natureOf, pastOf, readPlace, tiesOf } from '@/lib/almanac/portrait';
import { SPANS } from '@/lib/almanac/spans';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { place?: unknown; part?: string } | null;
  const place = readPlace(body?.place);
  if (!place) return NextResponse.json({ error: 'Pick a place first.' }, { status: 400 });
  const why = (e: unknown) => (e instanceof Error ? ` (${e.message})` : '');
  if (body?.part === 'past') {
    try {
      return NextResponse.json({ past: await pastOf(place) });
    } catch (e) {
      return NextResponse.json({ past: null, error: `The earlier weather record could not be read for this place${why(e)}.` });
    }
  }
  if (body?.part === 'ties') {
    try {
      return NextResponse.json({ ties: await tiesOf(place) });
    } catch (e) {
      return NextResponse.json({ ties: null, error: `The records that tie this place to others could not be read${why(e)}.` });
    }
  }
  if (body?.part === 'nature') {
    try {
      return NextResponse.json({ nature: await natureOf(place) });
    } catch (e) {
      return NextResponse.json({ nature: null, error: `Sightings of plants and animals could not be read for this place${why(e)}.` });
    }
  }
  const [climate, holidays] = await Promise.allSettled([climateOf(place), holidaysOf(place)]);
  return NextResponse.json({
    place,
    language: languageFor(place.countryCode),
    spans: SPANS,
    climate: climate.status === 'fulfilled' ? climate.value : null,
    holidays: holidays.status === 'fulfilled' ? holidays.value : [],
    error: climate.status === 'rejected' ? `The weather record could not be read for this place${why(climate.reason)}.` : undefined,
  });
}
