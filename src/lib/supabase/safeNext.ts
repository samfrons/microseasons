/**
 * Where to send a visitor after they sign in. The address comes from a link,
 * so it is not trusted: only a path on this site is accepted. "//example.com"
 * and "/\example.com" are read by browsers as another site, so they are not.
 * Anything else becomes the home page.
 */
export function safeNext(value: string | null | undefined): string {
  if (typeof value !== 'string' || value.length > 2000) return '/';
  if (!value.startsWith('/')) return '/';
  if (value.startsWith('//') || value.startsWith('/\\')) return '/';
  // Tabs and line breaks are dropped by browsers before they read the address,
  // which would turn "/\t/example.com" into "//example.com".
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/';
  return value;
}

/**
 * The email link carries the address Supabase was told to return to, which is
 * a whole address ("https://site/auth/callback?next=/generate"), not a path.
 * Take the page the visitor was on out of it: its own `next`, or else its path.
 * Only the path is ever used, never the host.
 */
export function nextFromRedirect(value: string | null | undefined): string {
  if (typeof value !== 'string' || value === '') return '/';
  if (value.startsWith('/')) return safeNext(value);
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '/';
    const inner = url.searchParams.get('next');
    if (inner) return safeNext(inner);
    return safeNext(url.pathname === '/auth/callback' || url.pathname === '/auth/confirm' ? '/' : url.pathname + url.search);
  } catch {
    return '/';
  }
}
