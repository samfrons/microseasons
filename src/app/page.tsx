/**
 * Home: Microseasons as an open calendar of living ground. A class names
 * its own microseasons, reads living mud cells once per season and shares
 * every reading in an open scientific record (MESSAI). The page says what
 * is built, what is only drawn, and what is next; the earlier product-led
 * sections still live in src/components and can be mounted again.
 */
import type { Metadata } from 'next';
import { YearWheel } from '@/components/Commons/YearWheel';
import { MudCell, mudCellParts } from '@/components/Commons/MudCell';
import { Container, Icon, KoMarquee, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { localSeasonExamples } from '@/data/classroom';
import { microseasons } from '@/data/microseasons';

export const metadata: Metadata = {
  title: 'Microseasons | An open calendar of living ground',
  description:
    'An open blueprint for a calendar a community writes about its own ground: local microseasons, living mud cells read once per season, and every reading shared in an open scientific record.',
};

const verbs = [
  {
    n: '01',
    word: 'Notice',
    icon: Icon.notice,
    body: 'A class walks its own ground and names the seasons it finds there: first frost on the field, the oak by the gate in leaf. Japan’s 72 kō are the model, not the template.',
  },
  {
    n: '02',
    word: 'Measure',
    icon: Icon.measure,
    body: 'Each panel is a jar of local mud where bacteria make a small current. Once per microseason the class reads every cell and writes down the same eight facts.',
  },
  {
    n: '03',
    word: 'Share',
    icon: Icon.share,
    body: 'Readings go into an open record with MESSAI, beside the published research. Another school, or a scientist, can set your ground beside theirs.',
  },
];

const principles = [
  {
    title: 'Written by the people who live there',
    body: 'No central list of seasons. Each class writes its own, in its own words, and owns them.',
  },
  {
    title: 'An open record, not a dashboard',
    body: 'Readings join MESSAI’s open record of microbial electrochemistry, each with the conditions that make it comparable.',
  },
  {
    title: 'A blueprint anyone can build',
    body: 'Parts list, drawings, lessons and the reading record, published together so a school can start without us.',
  },
  {
    title: 'Honest about every number',
    body: 'Each value is marked as design, literature, assumed or measured. Today nothing on this site is measured; the pilot changes that.',
  },
];

const ledger = [
  {
    state: 'Live',
    items: [
      ['MESSAI open record', '19,415 papers and 214,682 extracted measurements, each traced to its source (Nov 2026).', 'https://messai.io'],
      ['Digital twin and drawing set', 'The full 72-panel calendar, drawn as an engineering twin: elevations, P&ID sheets, a parameters table.', '/twin'],
      ['Classroom blueprint', 'Kit, reading record, term plan, lessons and safety, on one page.', '/classroom'],
    ],
  },
  {
    state: 'Drawn, not built',
    items: [['The 72-panel installation', 'Marked concept, not for construction. Every number on the sheets carries its basis.', '/schematics']],
  },
  {
    state: 'Next',
    items: [
      ['Classroom pilot, 2027–28', 'A few schools build cells from their own mud and send the first measured readings.', 'https://messai.io/collaborate'],
      ['Open blueprint, version 1', 'Revised with the teachers who used it, then published for anyone to build.', '/classroom'],
    ],
  },
];

export default function Home() {
  const japan = [microseasons[0], microseasons[16], microseasons[29]];
  return (
    <main className="ms overflow-x-clip">
      {/* HERO */}
      <section className="grain pt-28 lg:pt-36 pb-16 lg:pb-24">
        <Container>
          <div className="flex flex-wrap items-center justify-between gap-4 pb-10 lg:pb-14 border-b" style={{ borderColor: 'var(--rule)' }}>
            <p className="label" style={{ color: 'var(--ink-3)' }}>
              Microseasons · 七十二候 · an open calendar of living ground
            </p>
            <p className="label inline-flex items-center gap-2" style={{ color: 'var(--ink-2)' }}>
              <span className="pulse inline-block w-2 h-2" style={{ background: 'var(--signal)' }} />
              Concept · classroom pilot 2027–28 · nothing measured yet
            </p>
          </div>

          <div className="grid grid-cols-12 gap-x-6 gap-y-14 pt-12 lg:pt-16 items-center">
            <div className="col-span-12 lg:col-span-7 rise">
              <h1 className="display text-[clamp(3.4rem,8.4vw,8.6rem)]">
                Every place
                <br />
                keeps its own
                <br />
                <em className="italic" style={{ color: 'var(--signal)' }}>
                  time.
                </em>
              </h1>
              <p className="mt-10 max-w-[34ch] font-serif text-[clamp(1.3rem,2vw,1.7rem)] leading-[1.35]" style={{ color: 'var(--ink-2)' }}>
                A calendar a community writes about its own ground, read from living mud, and shared in the open.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
                <PrimaryLink href="/classroom">Read the classroom blueprint</PrimaryLink>
                <TextLink href="/twin">See the full calendar, drawn</TextLink>
              </div>
            </div>
            <div className="col-span-12 lg:col-span-5 rise" style={{ animationDelay: '0.15s' }}>
              <YearWheel />
            </div>
          </div>
        </Container>
      </section>

      {/* FACT STRIP */}
      <section aria-label="In numbers">
        <Container>
          <dl className="grid grid-cols-2 md:grid-cols-4 border-t" style={{ borderColor: 'var(--ink)' }}>
            {[
              ['72', 'kō in the Japanese year, about five days each'],
              ['1', 'jar of local mud per panel'],
              ['8', 'facts recorded with every reading'],
              ['1', 'open record, shared with researchers'],
            ].map(([n, t], i) => (
              <div key={i} className={`py-8 pr-6 ${i % 2 === 1 ? 'border-l pl-6' : ''} ${i === 2 ? 'md:border-l md:pl-6' : ''}`} style={{ borderColor: 'var(--rule)' }}>
                <dt className="display text-[clamp(2.6rem,4vw,3.6rem)]">{n}</dt>
                <dd className="mt-2 text-[14px] leading-snug max-w-[22ch]" style={{ color: 'var(--ink-2)' }}>
                  {t}
                </dd>
              </div>
            ))}
          </dl>
        </Container>
      </section>

      {/* THREE VERBS */}
      <section className="py-28 lg:py-40">
        <Container>
          <SectionHead
            index="01"
            label="How it works"
            title={
              <>
                Notice. Measure. <em className="italic">Share.</em>
              </>
            }
            intro="Microseasons turns a school year into a field study of one small place. The calendar on the wall is the record the class keeps."
          />
          <ol className="grid md:grid-cols-3 border-t" style={{ borderColor: 'var(--ink)' }}>
            {verbs.map((v, i) => (
              <li
                key={v.n}
                className={`group pt-10 pb-12 md:pr-10 ${i > 0 ? 'md:border-l md:pl-10 border-t md:border-t-0' : ''}`}
                style={{ borderColor: 'var(--rule)' }}
              >
                <div className="flex items-start justify-between mb-14">
                  <span className="label" style={{ color: 'var(--ink-3)' }}>
                    {v.n}
                  </span>
                  <span className="transition-colors duration-300 group-hover:text-[color:var(--signal)]">{v.icon}</span>
                </div>
                <h3 className="display text-[clamp(2.6rem,4.2vw,3.8rem)] mb-5">{v.word}</h3>
                <p className="text-[16px] leading-[1.65] max-w-[38ch]" style={{ color: 'var(--ink-2)' }}>
                  {v.body}
                </p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* LOCAL SEASONS */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <SectionHead
            index="02"
            label="Local seasons"
            title={
              <>
                The same idea, <em className="italic">rewritten</em> for every schoolyard.
              </>
            }
            intro="Japan divides the year into 72 kō, each named for something you can notice. A class keeps the idea and writes its own: a name, the sign that it has begun, and a prediction for the mud."
          />
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-12 md:col-span-5">
              <p className="label mb-6" style={{ color: 'var(--ink-3)' }}>
                Japan · 72 kō
              </p>
              <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
                {japan.map((k) => (
                  <li key={k.id} className="py-6 border-b" style={{ borderColor: 'var(--rule)' }}>
                    <p className="label mb-2" style={{ color: 'var(--ink-3)' }}>
                      Kō {k.id}
                    </p>
                    <p className="font-serif text-[28px] leading-tight" lang="ja">
                      {k.nameJa}
                    </p>
                    <p className="font-serif italic text-[20px]" style={{ color: 'var(--ink-2)' }}>
                      {k.nameEn}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="hidden md:flex col-span-2 items-center justify-center" aria-hidden="true">
              <svg viewBox="0 0 80 24" className="w-20" fill="none" stroke="var(--signal)" strokeWidth="1.5">
                <path d="M0 12h74M66 4l8 8-8 8" />
              </svg>
            </div>
            <div className="col-span-12 md:col-span-5">
              <p className="label mb-6" style={{ color: 'var(--signal)' }}>
                Your school · written by the class
              </p>
              <ul className="border-t" style={{ borderColor: 'var(--ink)' }}>
                {localSeasonExamples.map((e) => (
                  <li key={e.name} className="py-6 border-b" style={{ borderColor: 'var(--rule)' }}>
                    <p className="label mb-2" style={{ color: 'var(--ink-3)' }}>
                      Begins when: {e.signal}
                    </p>
                    <p className="font-serif text-[28px] leading-tight">{e.name}</p>
                    <p className="font-serif italic text-[20px]" style={{ color: 'var(--ink-2)' }}>
                      Prediction: {e.prediction}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
        <div className="mt-24">
          <KoMarquee />
        </div>
      </section>

      {/* THE CELL */}
      <section className="ms-dark grain py-28 lg:py-40">
        <Container>
          <SectionHead
            dark
            index="03"
            label="The living part"
            title={
              <>
                What&rsquo;s in the <em className="italic" style={{ color: 'var(--signal)' }}>jar.</em>
              </>
            }
            intro="Bacteria in the mud break down their food and pass electrons to a buried electrode. The electrons travel through a wire and a resistor to an electrode in the water, where oxygen takes them up. The class measures that current; the energy comes from the food in the mud."
          />
          <div className="grid grid-cols-12 gap-x-6 gap-y-12 items-start">
            <div className="col-span-12 lg:col-span-7">
              <MudCell />
            </div>
            <ol className="col-span-12 lg:col-span-5 border-t" style={{ borderColor: '#efe8dc' }}>
              {mudCellParts.map((p) => (
                <li key={p.n} className="grid grid-cols-[2rem_1fr] gap-4 py-4 border-b" style={{ borderColor: '#3a3229' }}>
                  <span className="mono text-[13px]" style={{ color: 'var(--signal)' }}>
                    {String(p.n).padStart(2, '0')}
                  </span>
                  <span>
                    <span className="block text-[16px]">{p.part}</span>
                    <span className="block text-[14px] leading-relaxed" style={{ color: '#a89c8c' }}>
                      {p.note}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <dl className="mt-24 grid sm:grid-cols-2 lg:grid-cols-4 border-t" style={{ borderColor: '#efe8dc' }}>
            {[
              ['≤ 1.1 V', 'per cell, ever. Chemistry sets the ceiling; a healthy cell reads about 0.6–0.8 V with no load.'],
              ['µW–mW', 'of power. Enough to measure, not to light the calendar: the panel lights run from a battery or the mains.'],
              ['Days–weeks', 'for the bacteria to settle on the electrode, so classes build before the first season they want to read.'],
              ['30–37 °C', 'is where these bacteria work fastest. School mud is colder, so a frost is a fair test.'],
            ].map(([n, t], i) => (
              <div key={n} className={`py-8 pr-6 ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`} style={{ borderColor: '#3a3229' }}>
                <dt className="display text-[clamp(2.2rem,3.4vw,3rem)]" style={{ color: i === 0 ? 'var(--signal)' : undefined }}>
                  {n}
                </dt>
                <dd className="mt-3 text-[14px] leading-relaxed" style={{ color: '#a89c8c' }}>
                  {t}
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 label" style={{ color: '#8f8476' }}>
            From published sediment-cell studies (Reimers 2001, Bond 2002, Logan 2006, Tender 2008). Not yet measured by us.
          </p>
        </Container>
      </section>

      {/* OPEN BY DESIGN */}
      <section className="grain py-28 lg:py-40">
        <Container>
          <SectionHead
            index="04"
            label="Open by design"
            title={
              <>
                A commons, <em className="italic">not a product.</em>
              </>
            }
            intro="The calendar is only worth building if the readings belong to the places that made them and can be checked by anyone."
          />
          <div className="grid sm:grid-cols-2 gap-px" style={{ background: 'var(--rule)' }}>
            {principles.map((p, i) => (
              <div key={p.title} className="p-8 lg:p-12 transition-colors duration-300 hover:bg-[color:var(--paper-2)]" style={{ background: 'var(--paper)' }}>
                <p className="label mb-10" style={{ color: 'var(--signal)' }}>
                  {String(i + 1).padStart(2, '0')}
                </p>
                <h3 className="font-serif text-[clamp(1.7rem,2.4vw,2.2rem)] leading-tight mb-4">{p.title}</h3>
                <p className="text-[16px] leading-[1.65] max-w-[44ch]" style={{ color: 'var(--ink-2)' }}>
                  {p.body}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* LEDGER */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <SectionHead
            index="05"
            label="Where it stands"
            title={
              <>
                Built, drawn, <em className="italic">next.</em>
              </>
            }
            intro="What exists today, what is only on paper, and what the next school year is for."
          />
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {ledger.map((g) => (
              <div key={g.state} className="grid grid-cols-12 gap-x-6 border-b" style={{ borderColor: 'var(--rule)' }}>
                <p
                  className="col-span-12 lg:col-span-3 pt-6 lg:pt-8 label"
                  style={{ color: g.state === 'Live' ? 'var(--algae)' : g.state === 'Next' ? 'var(--signal)' : 'var(--ink-3)' }}
                >
                  {g.state}
                </p>
                <ul className="col-span-12 lg:col-span-9">
                  {g.items.map(([t, d, href], i) => (
                    <li key={t} className={i > 0 ? 'border-t' : ''} style={{ borderColor: 'var(--rule)' }}>
                      <a href={href} className="group grid md:grid-cols-[1fr_1.4fr_auto] gap-x-8 gap-y-1 py-6 lg:py-8 items-baseline">
                        <span className="font-serif text-[24px] leading-tight">
                          <span className="link-u">{t}</span>
                        </span>
                        <span className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
                          {d}
                        </span>
                        <span className="hidden md:inline transition-transform duration-300 group-hover:translate-x-1" style={{ color: 'var(--signal)' }}>
                          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                            <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                          </svg>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* CTA */}
      <section className="pb-20 lg:pb-28">
        <Container>
          <div className="grid grid-cols-12 gap-6 items-end p-8 md:p-14 lg:p-20" style={{ background: 'var(--signal)', color: 'var(--paper)' }}>
            <div className="col-span-12 lg:col-span-8">
              <p className="label mb-8" style={{ opacity: 0.85 }}>
                Teachers, schools, field centres
              </p>
              <h2 className="display text-[clamp(2.6rem,6vw,5.6rem)]">Build the first calendar with us.</h2>
            </div>
            <div className="col-span-12 lg:col-span-4 flex flex-col gap-5 lg:items-end">
              <a
                href="https://messai.io/collaborate"
                className="group inline-flex items-center gap-3 px-6 py-4 text-[15px]"
                style={{ background: 'var(--ink)', color: 'var(--paper)' }}
              >
                Pilot it with your class
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
                  <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
                </svg>
              </a>
              <a href="https://messai.io/learn/lessons" className="link-u text-[15px]">
                Start with the free lessons
              </a>
            </div>
          </div>
        </Container>
      </section>

      <SiteFooter />
    </main>
  );
}
