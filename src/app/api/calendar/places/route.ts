/**
 * GET /api/calendar/places?q=oaxaca        places matching what was typed
 * GET /api/calendar/places?lat=..&lon=..   the place at a point
 * Open to everyone; reads a free search service and nothing else.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { placeAt, searchPlaces } from '@/lib/almanac/geocode';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const q = (params.get('q') ?? '').trim().slice(0, 80);
  try {
    if (q.length >= 2) return NextResponse.json({ places: await searchPlaces(q) });
    const lat = Number(params.get('lat'));
    const lon = Number(params.get('lon'));
    if (params.has('lat') && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
      const place = await placeAt(lat, lon);
      return NextResponse.json({ places: place ? [place] : [] });
    }
    return NextResponse.json({ places: [] });
  } catch {
    return NextResponse.json({ places: [], error: 'The place search did not answer. Try again in a moment.' }, { status: 502 });
  }
}
