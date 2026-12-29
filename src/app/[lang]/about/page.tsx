/**
 * About: who is behind Microseasons, where it stands, who it is for and
 * what comes next; then the proposed school programme, kept together lower
 * down with a link to the classroom page.
 * Microseasons as an open almanac of living ground. A class names its
 * own microseasons, reads living mud cells once per season and shares every
 * reading in an open scientific record. Illustrated with Anna
 * Atkins's cyanotypes (public domain, The Met): sunlight and time drawing
 * living things, which is the idea of the calendar. The page says what is
 * built, what is only drawn, and what is next.
 *
 * Each section shows its heading, a sentence or two and its picture. Lists and
 * supporting detail open on a tap (Fold); the school part keeps a short
 * version here and links to /classroom, where it is written out in full.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { CoreStrip } from '@/components/Commons/CoreStrip';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { MudCell, mudCellParts } from '@/components/Commons/MudCell';
import { Plate } from '@/components/Commons/Plate';
import { Reveal } from '@/components/Commons/Reveal';
import { Container, PrimaryLink, SectionHead, SiteFooter, TextLink } from '@/components/Commons/ui';
import { CONTACT_EMAIL } from '@/components/Navigation/links';
import { REPO_URL } from '@/data/status';
import { microseasons } from '@/data/microseasons';
import { microseasonsDe } from '@/data/microseasons-de';
import { plates } from '@/data/plates';
import { EnglishNote } from '@/i18n/EnglishNote';
import { everyLocale, type Locale } from '@/i18n/config';
import { getDictionary } from '@/i18n/dictionary';
import { fill } from '@/i18n/format';
import { alternatesFor } from '@/i18n/paths';

type Params = { params: { lang: Locale } };

export const generateStaticParams = everyLocale;

export function generateMetadata({ params: { lang } }: Params): Metadata {
  return { ...getDictionary(lang).about.meta, alternates: alternatesFor(lang, '/about') };
}

type LedgerItem = [title: string, what: string, href: string];

const zip = (rows: [string, string][], hrefs: string[]): LedgerItem[] => rows.map(([t, d], i) => [t, d, hrefs[i]]);

/** Where each row of the ledger leads, in the order of the rows in the text files. */
const LIVE = ['/observatory', '/calendar', 'https://github.com/samfrons/microseasons', '/installation#drawings', '/classroom'];
const DRAWN = ['/installation'];
const NEXT = ['/observatory#entry', '/classroom#pilot', '/generate'];
const MORE = ['#with', '/classroom', '/las', '/observatory'];

const tilt = ['-rotate-[1.2deg]', 'rotate-[0.8deg] md:translate-y-10', '-rotate-[0.4deg] md:translate-y-3'];

/** One line of the ledger: what it is, one sentence on it, and where it lives. */
function LedgerRow({ item: [t, d, href] }: { item: LedgerItem }) {
  const cls = 'group grid md:grid-cols-[1fr_1.3fr_auto] gap-x-8 gap-y-1 py-6 lg:py-8 items-baseline';
  const inner = (
    <>
      <span className="serif text-[clamp(1.4rem,2vw,1.75rem)] leading-tight transition-colors duration-300 group-hover:text-[color:var(--ink-2)]">
        {t}
        <EnglishNote href={href} />
      </span>
      <span className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
        {d}
      </span>
      <span className="hidden md:inline transition-transform duration-500 group-hover:translate-x-1">
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </span>
    </>
  );
  return href.startsWith('/') ? (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  ) : (
    <a href={href} className={cls}>
      {inner}
    </a>
  );
}

export default function AboutPage({ params: { lang } }: Params) {
  const { about: t, common } = getDictionary(lang);
  const de = lang === 'de';
  const names = de ? microseasonsDe.map((m) => m.name) : microseasons.map((m) => m.nameEn);
  const ledger: { state: string; color: string; items: LedgerItem[]; more?: { title: string; note: string; items: LedgerItem[] } }[] = [
    { state: t.ledger.live, color: 'var(--cyan)', items: zip(t.ledger.liveItems, LIVE) },
    { state: t.ledger.drawn, color: 'var(--ink-3)', items: zip(t.ledger.drawnItems, DRAWN) },
    {
      state: t.ledger.next,
      color: 'var(--signal)',
      items: zip(t.ledger.nextItems, NEXT),
      more: { title: t.ledger.moreTitle, note: t.ledger.moreNote, items: zip(t.ledger.moreItems, MORE) },
    },
  ];
  return (
    <main className="ms overflow-x-clip">
      {/* HERO: one plate, full bleed */}
      <section className="relative h-[100svh] min-h-[680px] text-[color:var(--bone)]" style={{ background: 'var(--cyan-2)' }}>
        <div className="absolute inset-0 drift">
          <Plate lang={lang} plate={plates.himanthalia} cover priority sizes="100vw" caption={false} />
        </div>
        <div
          className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.25) 48%, rgba(0,0,0,0.45) 100%)' }}
        />
        <div className="relative h-full flex flex-col">
          <Container className="pt-28 lg:pt-32">
            <div className="flex flex-wrap justify-between gap-4 label" style={{ color: 'var(--bone-2)' }}>
              <a href={plates.himanthalia.metUrl} className="link-u">
                {t.hero.plate}
              </a>
              <span>{t.hero.status}</span>
            </div>
          </Container>
          <Container className="mt-auto pb-12 lg:pb-16">
            <h1 className="display text-[clamp(3.6rem,10.4vw,11.5rem)] max-w-[11ch]">{t.hero.title}</h1>
            <div className="mt-10 lg:mt-14 grid grid-cols-12 gap-6 items-end border-t pt-8" style={{ borderColor: 'rgba(255,255,255,0.35)' }}>
              <p className="col-span-12 md:col-span-6 lg:col-span-5 lead text-[clamp(1.2rem,1.7vw,1.5rem)]" style={{ color: '#ececec' }}>
                {t.hero.lead}
              </p>
              <div className="col-span-12 md:col-span-6 lg:col-span-7 flex flex-wrap gap-x-8 gap-y-4 md:justify-end items-center">
                <PrimaryLink href="/calendar" tone="bone">
                  {t.hero.read}
                </PrimaryLink>
                <TextLink href="#who" className="min-h-[44px]">
                  {t.hero.who}
                </TextLink>
              </div>
            </div>
          </Container>
        </div>
      </section>

      {/* WHO: the maker, the first draft, and how to reach them */}
      <section id="who" className="py-28 lg:py-40 scroll-mt-24">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.who.kicker}
              title={t.who.title}
              intro={t.who.intro}
            />
          </Reveal>
          {/* DRAFT from the owner's CV (August 2026), to be checked and reworded by the owner before the site goes out */}
          <p className="mb-8 text-[18px] leading-[1.65] max-w-[62ch]">
            {t.who.madeBy}{' '}
            <a href="https://samfrons.com" className="link-u" target="_blank" rel="noreferrer">
              Sam Frons
            </a>
            {t.who.bio}
          </p>
          <div className="grid md:grid-cols-2 gap-x-10 gap-y-6 text-[16px] leading-[1.75] max-w-[1000px]" style={{ color: 'var(--ink-2)' }}>
            <p>
              {t.who.repo[0]}{' '}
              <a href={REPO_URL} className="link-u">
                {t.who.repo[1]}
              </a>
              {t.who.repo[2]}{' '}
              <Link href="/methodology" className="link-u">
                {t.who.repo[3]}
              </Link>
              <EnglishNote href="/methodology" /> {t.who.repo[4]}
            </p>
            <p>
              {t.who.write[0]}{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="link-u">
                {CONTACT_EMAIL}
              </a>
              {t.who.write[1]}{' '}
              <Link href="/generate" className="link-u">
                {t.who.write[2]}
              </Link>
              <EnglishNote href="/generate" />
              {t.who.write[3]}
            </p>
          </div>
        </Container>
      </section>

      {/* WITH, NOT ABOUT */}
      <section id="with" className="pb-28 lg:pb-40 scroll-mt-24">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.with.kicker}
              title={t.with.title}
              intro={t.with.intro}
            />
          </Reveal>
          <div className="max-w-[62ch] text-[16px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
            <p>
              {t.with.body}
            </p>
            <Fold className="mt-8" title={t.with.foldTitle} note={t.with.foldNote}>
              <p>
                {t.with.rules[0]}{' '}
                <Link href="/methodology#review" className="link-u">
                  {t.with.rules[1]}
                </Link>
                <EnglishNote href="/methodology" />
                {t.with.rules[2]}
              </p>
            </Fold>
          </div>
        </Container>
      </section>

      {/* LEDGER */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <Reveal>
            <SectionHead kicker={t.ledger.kicker} title={t.ledger.title} intro={t.ledger.intro} />
          </Reveal>
          <div className="border-t" style={{ borderColor: 'var(--ink)' }}>
            {ledger.map((g) => (
              <div key={g.state} className="grid grid-cols-12 gap-x-6 border-b" style={{ borderColor: 'var(--rule)' }}>
                <p className="col-span-12 lg:col-span-3 pt-6 lg:pt-9 label" style={{ color: g.color }}>
                  {g.state}
                </p>
                <ul className="col-span-12 lg:col-span-9">
                  {g.items.map((item, i) => (
                    <li key={item[0]} className={i > 0 ? 'border-t' : ''} style={{ borderColor: 'var(--rule)' }}>
                      <LedgerRow item={item} />
                    </li>
                  ))}
                  {g.more && (
                    <li className="border-t" style={{ borderColor: 'var(--rule)' }}>
                      <Fold title={g.more.title} note={g.more.note} className="!border-y-0" bodyClassName="!p-0">
                        <ul>
                          {g.more.items.map((item) => (
                            <li key={item[0]} className="border-t" style={{ borderColor: 'var(--rule)' }}>
                              <LedgerRow item={item} />
                            </li>
                          ))}
                        </ul>
                      </Fold>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* THE YEAR */}
      <section className="pb-28 lg:pb-40">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.year.kicker}
              title={t.year.title}
              intro={t.year.intro}
            />
          </Reveal>
          <Reveal delay={0.1}>
            <CoreStrip text={common.strata} names={names} />
          </Reveal>
        </Container>
        <Container className="mt-14">
          <Fold title={t.year.foldTitle} note={t.year.foldNote}>
            <ol className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
              {microseasons.map((m, i) => (
                <li key={m.id} className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] gap-x-3 border-b py-3" style={{ borderColor: 'var(--rule)' }}>
                  <span className="label pt-1.5" style={{ color: 'var(--ink-3)' }}>
                    {m.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block serif text-[19px] leading-snug" lang="ja">
                      {m.nameJa}
                    </span>
                    <span className="block text-[15px] leading-snug" style={{ color: 'var(--ink-2)' }}>
                      {names[i]}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </Fold>
        </Container>
      </section>

      {/* WHO IT IS FOR */}
      <section className="pt-28 lg:pt-44">
        <Container>
          <Reveal>
            <SectionHead kicker={t.forWhom.kicker} title={t.forWhom.title} intro={t.forWhom.why} />
          </Reveal>
          <Reveal>
            <FoldList>
              {t.forWhom.keepers.map(({ who, what }) => (
                <Fold key={who} title={<span className="serif block py-1 text-[clamp(1.4rem,2.2vw,1.9rem)] leading-tight">{who}</span>}>
                  <p className="max-w-[60ch] text-[16px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                    {what}
                  </p>
                </Fold>
              ))}
            </FoldList>
          </Reveal>
          <Reveal>
            <p className="mt-10 max-w-[60ch] text-[17px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
              {t.forWhom.together}
            </p>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-2">
            <Reveal>
              <article className="h-full p-7 lg:p-9" style={{ background: 'var(--ink)', color: 'var(--bone)' }}>
                <p className="label" style={{ color: 'var(--bone-2)' }}>
                  {t.forWhom.ownedLabel}
                </p>
                <h3 className="serif text-[clamp(1.5rem,2.4vw,2.1rem)] leading-tight mt-4">{t.forWhom.owned.title}</h3>
                <p className="mt-4 text-[16px] leading-[1.7]" style={{ color: '#dcdcdc' }}>
                  {t.forWhom.owned.body}
                </p>
              </article>
            </Reveal>
            <Reveal delay={0.08}>
              <article className="h-full border p-7 lg:p-9" style={{ borderColor: 'var(--ink)' }}>
                <p className="label" style={{ color: 'var(--ink-3)' }}>
                  {t.forWhom.nextLabel}
                </p>
                <p className="mt-4 text-[16px] leading-[1.7]" style={{ color: 'var(--ink-2)' }}>
                  {t.forWhom.nextBody}
                </p>
                <Fold className="mt-6" title={t.forWhom.stepsTitle} note={t.forWhom.stepsNote} bodyClassName="!pb-2">
                  <ol>
                    {t.forWhom.comingUp.map(({ when, what }, i) => (
                      <li
                        key={what}
                        className={`grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-4 py-3 text-[16px] leading-[1.55] ${i > 0 ? 'border-t border-[color:var(--rule)]' : ''}`}
                      >
                        <span className="label pt-1" style={{ color: 'var(--ink-3)' }}>
                          {when}
                        </span>
                        <span>{what}</span>
                      </li>
                    ))}
                  </ol>
                </Fold>
              </article>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* COMMONS: a manifesto */}
      <section className="py-28 lg:py-44">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.commons.kicker}
              title={t.commons.title}
              intro={t.commons.intro}
            />
          </Reveal>
          {/* Each principle is a full sentence; what it means in practice opens on a tap.
              The fourth starts open: it says that nothing here is measured yet. */}
          <Reveal>
            <FoldList>
              {t.commons.principles.map(([title, body], i) => (
                <Fold
                  key={title}
                  open={i === 3}
                  title={
                    <span className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-baseline gap-x-3 py-3 md:grid-cols-[4rem_minmax(0,1fr)]">
                      <span className="label" style={{ color: 'var(--ink-3)' }}>
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="display text-[clamp(1.7rem,3.4vw,3.2rem)] !leading-[1.02]">{title}</span>
                    </span>
                  }
                >
                  <p className="max-w-[60ch] pl-[3rem] text-[16px] leading-[1.7] md:pl-[4.75rem]" style={{ color: 'var(--ink-2)' }}>
                    {body}
                  </p>
                </Fold>
              ))}
            </FoldList>
          </Reveal>
        </Container>
      </section>

      {/* LEDE: where the school programme begins on this page */}
      <section id="school" className="py-28 lg:py-44 scroll-mt-24">
        <Container>
          <div className="mb-16 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t pt-6" style={{ borderColor: 'var(--ink)' }}>
            <p className="label">{t.school.label}</p>
            <Link href="/classroom" className="link-u text-[15px]">
              {t.school.full}
            </Link>
            <EnglishNote href="/classroom" />
          </div>
          <div className="grid grid-cols-12 gap-x-6 gap-y-16">
            <Reveal className="col-span-8 col-start-3 sm:col-span-5 sm:col-start-1 lg:col-span-3">
              <Plate lang={lang} plate={plates.spiraea} no="2" sizes="(min-width: 1024px) 25vw, 60vw" />
            </Reveal>
            <div className="col-span-12 lg:col-span-8 lg:col-start-5">
              <Reveal>
                <p className="lead text-[clamp(1.7rem,3.3vw,3.1rem)]">
                  {t.school.lead}
                </p>
              </Reveal>
              <Reveal delay={0.1}>
                <div className="mt-14 grid md:grid-cols-2 gap-x-10 gap-y-6 text-[16px] leading-[1.75]" style={{ color: 'var(--ink-2)' }}>
                  <p>
                    {t.school.p1}
                  </p>
                  <p>
                    {t.school.p2}
                  </p>
                </div>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      {/* HOW: a spread */}
      <section className="pb-28 lg:pb-44">
        <Container>
          <div className="grid grid-cols-12 gap-x-6 gap-y-16">
            <div className="col-span-12 lg:col-span-5">
              <div className="lg:sticky lg:top-28">
                <Reveal>
                  <div className="relative aspect-[3/4]">
                    <Plate lang={lang} plate={plates.chorda} no="3" cover sizes="(min-width: 1024px) 40vw, 100vw" />
                  </div>
                </Reveal>
              </div>
            </div>
            <div className="col-span-12 lg:col-span-6 lg:col-start-7 pt-4">
              <Reveal>
                <SectionHead kicker={t.how.kicker} title={t.how.title} />
              </Reveal>
              <Reveal>
                <FoldList>
                  {t.how.moves.map((m) => (
                    <Fold
                      key={m.word}
                      title={
                        <span className="grid grid-cols-[3rem_minmax(0,1fr)] items-baseline gap-x-3 py-2">
                          <span className="serif text-[22px] leading-none" style={{ color: 'var(--cyan)' }}>
                            {m.n}
                          </span>
                          <span className="display text-[clamp(2rem,3.2vw,3rem)]">{m.word}</span>
                        </span>
                      }
                    >
                      <p className="text-[16px] leading-[1.75] max-w-[46ch]" style={{ color: 'var(--ink-2)' }}>
                        {m.body}
                      </p>
                    </Fold>
                  ))}
                </FoldList>
                <div className="mt-6">
                  <TextLink href="/classroom#how" className="min-h-[44px]">
                    {t.how.full}
                    <EnglishNote href="/classroom" />
                  </TextLink>
                </div>
              </Reveal>
            </div>
          </div>
        </Container>
      </section>

      {/* LOCAL SEASONS: index cards */}
      <section className="pb-32 lg:pb-48">
        <Container>
          <Reveal>
            <SectionHead
              kicker={t.cards.kicker}
              title={t.cards.title}
              intro={t.cards.intro}
            />
          </Reveal>
          <Fold title={t.cards.foldTitle} note={common.seasonCards.map((e) => e.name).join(' · ')} bodyClassName="!pt-4">
            <div className="grid md:grid-cols-3 gap-6 lg:gap-10">
              {common.seasonCards.map((e, i) => (
                <article key={e.name} className={`index-card min-w-0 ${tilt[i]} px-6 pb-7`}>
                  <div className="h-12 flex items-center justify-between label" style={{ color: 'var(--ink-3)' }}>
                    <span>{fill(common.cardLabels.number, { n: String(i + 1).padStart(2, '0') })}</span>
                    <span>{common.cardLabels.school}</span>
                  </div>
                  <div className="leading-[28px] pt-0">
                    <h3 className="serif italic text-[24px] leading-[28px] min-h-[56px]">{e.name}</h3>
                    <p className="mt-[28px] text-[15px] leading-[28px]">
                      <span className="mono text-[12px]" style={{ color: 'var(--ink-3)' }}>
                        {common.cardLabels.begins}{' '}
                      </span>
                      {e.signal}
                    </p>
                    <p className="text-[15px] leading-[28px]">
                      <span className="mono text-[12px]" style={{ color: 'var(--signal)' }}>
                        {common.cardLabels.predict}{' '}
                      </span>
                      {e.prediction}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </Fold>
        </Container>
      </section>

      {/* THE JAR: a blueprint plate */}
      <section className="ms-dark py-28 lg:py-40">
        <Container>
          <Reveal>
            <SectionHead
              dark
              kicker={t.jar.kicker}
              title={t.jar.title}
              intro={t.jar.intro}
            />
          </Reveal>
          <div className="grid grid-cols-12 gap-x-6 gap-y-12 items-start">
            <Reveal className="col-span-12 lg:col-span-7">
              <MudCell text={common.mudCell} />
              <p className="label mt-4" style={{ color: 'var(--bone-2)' }}>
                {t.jar.blueprint}
              </p>
            </Reveal>
            <Reveal delay={0.1} className="col-span-12 min-w-0 lg:col-span-4 lg:col-start-9">
              <Fold title={t.jar.partsTitle} note={t.jar.partsNote} bodyClassName="!pb-2">
                <ol>
                  {mudCellParts.map((p, i) => (
                    // The number from the drawing; the words in the page's language.
                    <li key={p.n} className={`grid grid-cols-[2rem_minmax(0,1fr)] gap-4 py-4 ${i > 0 ? 'border-t' : ''}`} style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
                      <span className="mono text-[13px]" style={{ color: 'var(--bone-2)' }}>
                        {p.n}
                      </span>
                      <span>
                        <span className="block serif text-[19px]">{common.mudCell.parts[i].part}</span>
                        <span className="block text-[14px] leading-relaxed mt-1" style={{ color: '#cfcfcf' }}>
                          {common.mudCell.parts[i].note}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </Fold>
            </Reveal>
          </div>

          <Fold
            className="mt-8 lg:mt-14"
            title={t.jar.numbersTitle}
            note={t.jar.numbersNote}
            bodyClassName="!pb-2"
          >
            <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
              {t.jar.numbers.map(([n, d], i) => (
                <div key={n} className={`min-w-0 py-6 pr-6 ${i > 0 ? 'lg:border-l lg:pl-6' : ''}`} style={{ borderColor: 'rgba(255,255,255,0.18)' }}>
                  <dt className="display text-[clamp(2.4rem,3.6vw,3.4rem)]">{n}</dt>
                  <dd className="mt-4 text-[14px] leading-relaxed" style={{ color: '#cfcfcf' }}>
                    {d}
                  </dd>
                </div>
              ))}
            </dl>
          </Fold>
          <p className="mt-6 label" style={{ color: 'var(--bone-2)' }}>
            {t.jar.sources}
          </p>
          <div className="mt-6">
            <TextLink href="/classroom#cell" className="min-h-[44px]">
              {t.jar.kit}
              <EnglishNote href="/classroom" />
            </TextLink>
          </div>
        </Container>
      </section>

      {/* DIPTYCH */}
      <section aria-label={t.diptych.aria} className="pb-28 lg:pb-44">
        <Container>
          <div className="grid grid-cols-12 gap-6">
            <Reveal className="col-span-12 md:col-span-7">
              <div className="relative aspect-[4/5] md:aspect-[5/6]">
                <Plate lang={lang} plate={plates.halydrys} no="4" cover sizes="(min-width: 768px) 58vw, 100vw" />
              </div>
            </Reveal>
            <Reveal delay={0.12} className="col-span-12 md:col-span-4 md:col-start-9 md:mt-40">
              <div className="relative aspect-[3/4]">
                <Plate lang={lang} plate={plates.desmarestia} no="5" cover sizes="(min-width: 768px) 33vw, 100vw" />
              </div>
              <p className="lead text-[clamp(1.4rem,2vw,1.8rem)] mt-20">
                {t.diptych.body}
              </p>
            </Reveal>
          </div>
        </Container>
      </section>

      {/* CTA over a plate */}
      <section className="relative min-h-[88svh] flex items-end text-[color:var(--bone)]" style={{ background: 'var(--cyan-2)' }}>
        <div className="absolute inset-0">
          <Plate lang={lang} plate={plates.ptilota} cover sizes="100vw" caption={false} />
        </div>
        <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.9), rgba(0,0,0,0.35) 60%, rgba(0,0,0,0.2))' }} />
        <Container className="relative pb-14 lg:pb-20 pt-40">
          <p className="label mb-8" style={{ color: 'var(--bone-2)' }}>
            {t.cta.who}
          </p>
          <h2 className="display text-[clamp(3rem,8vw,8.5rem)] max-w-[12ch]">{t.cta.title}</h2>
          <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-4">
            <PrimaryLink href="/classroom#pilot" tone="bone">
              {t.cta.pilot}
              <EnglishNote href="/classroom" />
            </PrimaryLink>
            <TextLink href="/classroom#lessons" className="min-h-[44px]">
              {t.cta.lessons}
              <EnglishNote href="/classroom" />
            </TextLink>
          </div>
          <a href={plates.ptilota.metUrl} className="label link-u inline-block mt-16" style={{ color: 'var(--bone-2)' }}>
            {t.cta.plate}
          </a>
        </Container>
      </section>

      <SiteFooter lang={lang} />
    </main>
  );
}
