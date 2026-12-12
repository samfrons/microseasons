import { nextFromRedirect, safeNext } from '@/lib/supabase/safeNext';

describe('safeNext', () => {
  it('keeps a path on this site, with its query and fragment', () => {
    expect(safeNext('/generate')).toBe('/generate');
    expect(safeNext('/account')).toBe('/account');
    expect(safeNext('/calendar?season=3#top')).toBe('/calendar?season=3#top');
    expect(safeNext('/')).toBe('/');
  });

  it('turns anything that could lead to another site into the home page', () => {
    for (const bad of [
      '//example.com',
      '///example.com',
      '/\\example.com',
      '\\\\example.com',
      'https://example.com',
      'http://localhost:3101/generate',
      'javascript:alert(1)',
      'example.com',
      'generate',
      '',
      '/\t/example.com',
      '/\n/example.com',
      '/\r/example.com',
    ]) {
      expect(safeNext(bad)).toBe('/');
    }
  });

  it('turns a missing or wrong-typed value into the home page', () => {
    expect(safeNext(null)).toBe('/');
    expect(safeNext(undefined)).toBe('/');
    expect(safeNext(42 as unknown as string)).toBe('/');
  });

  it('turns an absurdly long value into the home page', () => {
    expect(safeNext('/' + 'a'.repeat(3000))).toBe('/');
  });
});

describe('nextFromRedirect', () => {
  it('reads the page out of the callback address Supabase hands back', () => {
    expect(nextFromRedirect('http://localhost:3101/auth/callback?next=%2Fgenerate')).toBe('/generate');
    expect(nextFromRedirect('https://microseasons.example/auth/callback?next=/account')).toBe('/account');
    expect(nextFromRedirect('http://localhost:3101/auth/callback?next=%2Fcalendar%3Fa%3D1%26b%3D2')).toBe('/calendar?a=1&b=2');
  });

  it('takes the path of an ordinary address, and a path as it is', () => {
    expect(nextFromRedirect('http://localhost:3101/generate')).toBe('/generate');
    expect(nextFromRedirect('/account')).toBe('/account');
  });

  it('never returns another site', () => {
    expect(nextFromRedirect('http://localhost:3101/auth/callback?next=//evil.example')).toBe('/');
    expect(nextFromRedirect('https://evil.example/auth/callback?next=https://evil.example')).toBe('/');
    expect(nextFromRedirect('//evil.example')).toBe('/');
    expect(nextFromRedirect('javascript:alert(1)')).toBe('/');
    expect(nextFromRedirect('not an address')).toBe('/');
    expect(nextFromRedirect(null)).toBe('/');
  });
});
