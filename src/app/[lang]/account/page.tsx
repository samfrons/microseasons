/**
 * /account: who is signed in, their saved calendars, sign out, and delete the
 * account. Read on the server so the list is there on first paint; visitors who
 * are not signed in are sent home with the sign-in sheet open.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { redirect } from 'next/navigation';
import { Container, PrimaryLink, SiteFooter } from '@/components/Commons/ui';
import { AccountActions } from '@/components/Auth/AccountActions';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Your account | Microseasons',
  robots: { index: false, follow: false },
};

type CalendarRow = { id: string; slug: string; title: string; place_name: string; created_at: string };

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export default async function AccountPage() {
  if (!isSupabaseConfigured()) redirect('/');

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/?signin=1&next=/account');

  const { data, error } = await supabase
    .from('calendars')
    .select('id, slug, title, place_name, created_at')
    // The database also lets anyone read calendars that were shared by link; this page lists only the person's own.
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });
  const calendars = (data ?? []) as CalendarRow[];

  return (
    <main className="ms overflow-x-clip">
      <section className="pt-32 pb-24 lg:pt-40">
        <Container>
          <p className="label pb-8 border-b" style={{ color: 'var(--ink-3)', borderColor: 'var(--rule)' }}>
            Your account
          </p>
          <h1 className="display pt-10 text-[clamp(2.4rem,6vw,5rem)]">My calendars</h1>
          <p className="mt-6 text-[17px] leading-[1.6] [overflow-wrap:anywhere]" style={{ color: 'var(--ink-2)' }}>
            Signed in as <strong style={{ color: 'var(--ink)' }}>{user.email}</strong>
          </p>

          <div className="mt-12 max-w-[760px]">
            {error ? (
              <p role="alert" className="text-[16px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                We could not load your calendars just now. Reload the page to try again.
              </p>
            ) : calendars.length === 0 ? (
              <div className="border-t pt-8" style={{ borderColor: 'var(--rule)' }}>
                <p className="text-[17px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
                  You have not made a calendar yet. Pick a place and we write its seasons.
                </p>
                <div className="mt-6">
                  <PrimaryLink href="/generate">Make a calendar</PrimaryLink>
                </div>
              </div>
            ) : (
              <ul className="border-t" style={{ borderColor: 'var(--rule)' }}>
                {calendars.map((c) => (
                  <li key={c.id} className="border-b" style={{ borderColor: 'var(--rule)' }}>
                    <Link href={`/c/${c.slug}`} className="flex min-h-[64px] flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-4">
                      <span className="min-w-0 text-[19px] [overflow-wrap:anywhere]">{c.title}</span>
                      <span className="label min-w-0 [overflow-wrap:anywhere]" style={{ color: 'var(--ink-3)' }}>
                        {c.place_name} · {dateFormat.format(new Date(c.created_at))}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {!error && calendars.length > 0 && (
              <div className="mt-8">
                <PrimaryLink href="/generate">Make another calendar</PrimaryLink>
              </div>
            )}
          </div>

          <AccountActions />
        </Container>
      </section>
      <SiteFooter />
    </main>
  );
}
