import { type NextRequest } from 'next/server';
import { updateSession } from '@/lib/supabase/middleware';

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

// Only the pages where the server needs to know the visitor. Every other page,
// and the open place-search routes under /api/calendar, are served without
// asking the accounts database anything. The API routes that do need the
// visitor call createClient() themselves, which can write a refreshed session
// cookie inside a route handler.
export const config = {
  matcher: ['/account/:path*', '/c/:path*'],
};
