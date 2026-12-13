/** Shown for any address the site does not have, including a calendar that is private or deleted. */
import { PrimaryLink, SiteFooter, TextLink, Container } from '@/components/Commons/ui';

export default function NotFound() {
  return (
    <main className="ms overflow-x-clip">
      <section className="pb-24 pt-32 lg:pt-40">
        <Container>
          <p className="label border-b pb-8" style={{ color: 'var(--ink-3)', borderColor: 'var(--rule)' }}>
            404
          </p>
          <h1 className="display pt-10 text-[clamp(2.4rem,6vw,5rem)]">This page could not be found.</h1>
          <p className="mt-6 max-w-[56ch] text-[17px] leading-[1.6]" style={{ color: 'var(--ink-2)' }}>
            The address may be mistyped. If it is a calendar someone made, its owner may have kept it private or deleted it.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <PrimaryLink href="/">Go to the start</PrimaryLink>
            <TextLink href="/generate">Make a calendar for your town</TextLink>
          </div>
        </Container>
      </section>
      <SiteFooter />
    </main>
  );
}
