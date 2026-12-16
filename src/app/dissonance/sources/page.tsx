/**
 * /dissonance/sources — every published work the records on /dissonance cite,
 * once each, by first author. It has its own page because the list is long:
 * on the overview it doubled the page's weight for a list few readers open.
 */
import type { Metadata } from 'next';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { Container, SiteFooter } from '@/components/Commons/ui';
import { IntentLink } from '@/components/Navigation/IntentLink';
import { allReferences, dissonances, referencesByGroup } from '@/lib/dissonance';

export const metadata: Metadata = {
  title: 'Sources | Out of step | Microseasons',
  description: 'Every published work cited by the research notes on where the living world is falling out of step, with a link to each.',
};

export default function DissonanceSources() {
  const refs = allReferences();
  const unopened = refs.filter((r) => !r.verified).length;
  return (
    <main className="ms overflow-x-clip">
      <section className="pb-24 pt-28 lg:pt-36">
        <Container>
          <p className="label mb-8" style={{ color: 'var(--ink-2)' }}>
            <IntentLink href="/dissonance" className="link-u inline-flex min-h-[44px] items-center" style={{ color: 'var(--ink)' }}>
              All {dissonances.length} records
            </IntentLink>
          </p>
          <h1 className="display max-w-[14ch] text-[clamp(2.4rem,5.6vw,5.2rem)]">{refs.length} sources</h1>
          <p className="lead mt-7 max-w-[44ch] text-[clamp(1.2rem,2vw,1.7rem)]">
            Every work the records cite, once each, grouped by part of the world.
            {unopened > 0 && ` ${unopened} could not be opened when the notes were written; they are marked, and no figure here rests on them alone.`}
          </p>
          <FoldList className="mt-14 max-w-[920px]">
            {referencesByGroup().map((g) => (
              <Fold key={g.name} title={g.name} note={`${g.refs.length} sources`}>
                <ul>
                  {g.refs.map((r) => (
                    <li key={r.doi ?? r.url} className="border-t py-3 text-[14px] leading-[1.55] [overflow-wrap:anywhere]" style={{ borderColor: 'var(--rule)' }}>
                      {r.authors} ({r.year}). {r.title}. <span style={{ color: 'var(--ink-2)' }}>{r.venue}.</span>{' '}
                      <a href={r.doi ? `https://doi.org/${r.doi}` : r.url} className="link-u" rel="noopener noreferrer" target="_blank">
                        {r.doi ? `doi:${r.doi}` : 'Source'}
                      </a>
                      {!r.verified && (
                        <span className="label ml-2" style={{ color: 'var(--ink-2)' }}>
                          Link not opened
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </Fold>
            ))}
          </FoldList>
        </Container>
      </section>
      <SiteFooter />
    </main>
  );
}
