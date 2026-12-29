/**
 * Shared layout pieces for the almanac pages (home, /classroom). Server
 * components; all colour comes from the .ms tokens in globals.css.
 */
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { microseasons } from '@/data/microseasons';
import { plateCredit, plates } from '@/data/plates';
import { REPO_URL } from '@/data/status';
import { EnglishNote } from '@/i18n/EnglishNote';
import type { Locale } from '@/i18n/config';
import { chrome as de } from '@/i18n/locales/de/chrome';
import { chrome as en } from '@/i18n/locales/en/chrome';
import { fill } from '@/i18n/format';

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14 ${className}`}>{children}</div>;
}

/** Section opening: a short running head, a large grotesk title, an optional standfirst. */
export function SectionHead({
  kicker,
  title,
  intro,
  dark = false,
  wide = false,
}: {
  kicker: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  dark?: boolean;
  wide?: boolean;
}) {
  return (
    <header className={`mb-14 lg:mb-20 ${wide ? '' : 'max-w-[1080px]'}`}>
      <p className="label mb-6 flex items-center gap-3" style={{ color: dark ? 'var(--bone-2)' : 'var(--ink-3)' }}>
        <span className="inline-block w-8 h-px" style={{ background: 'currentColor' }} />
        {kicker}
      </p>
      <h2 className="display text-[clamp(2.6rem,6vw,5.8rem)]">{title}</h2>
      {intro && (
        <p className="mt-8 max-w-[60ch] text-[17px] leading-[1.7]" style={{ color: dark ? '#d4d4d4' : 'var(--ink-2)' }}>
          {intro}
        </p>
      )}
    </header>
  );
}

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" className={className} aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

const buttonTones = {
  ink: 'bg-[color:var(--ink)] text-white hover:bg-[color:var(--acid)] hover:text-black',
  bone: 'bg-white text-black hover:bg-[color:var(--acid)]',
};

export function PrimaryLink({ href, children, tone = 'ink' }: { href: string; children: React.ReactNode; tone?: 'ink' | 'bone' }) {
  const cls = `group label inline-flex items-center gap-4 rounded-full pl-6 pr-5 py-3.5 transition-colors duration-300 ${buttonTones[tone]}`;
  const inner = (
    <>
      {children}
      <Arrow className="transition-transform duration-500 group-hover:translate-x-1" />
    </>
  );
  return /^(https?:|mailto:)/.test(href) ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

export function TextLink({ href, children, className = '' }: { href: string; children: React.ReactNode; className?: string }) {
  const cls = `group label inline-flex items-center gap-2 ${className}`;
  const inner = (
    <>
      <span className="link-u pb-0.5">{children}</span>
      <Arrow className="transition-transform duration-500 group-hover:translate-x-1" />
    </>
  );
  return /^(https?:|mailto:)/.test(href) ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={cls}>
      {inner}
    </Link>
  );
}

/** All 72 kō, scrolling slowly; pauses on hover, still under reduced motion. */
export function KoMarquee() {
  const items = microseasons.map((m) => (
    <span key={m.id} className="inline-flex items-baseline gap-4 pr-14 whitespace-nowrap">
      <span className="label" style={{ color: 'var(--ink-3)' }}>
        {m.id}
      </span>
      <span className="serif text-[26px]" lang="ja">
        {m.nameJa}
      </span>
      <span className="serif italic text-[26px]" style={{ color: 'var(--ink-2)' }}>
        {m.nameEn}
      </span>
    </span>
  ));
  return (
    <div className="marquee-wrap overflow-hidden border-y py-6" style={{ borderColor: 'var(--rule)' }} aria-label="The 72 Japanese kō">
      <div className="marquee flex w-max">
        <div className="flex">{items}</div>
        <div className="flex" aria-hidden="true">
          {items}
        </div>
      </div>
    </div>
  );
}

export function SiteFooter({ lang = 'en' }: { lang?: Locale } = {}) {
  const { footer: text, menu } = lang === 'de' ? de : en;
  const { links } = menu;
  return (
    <footer className="pt-24 pb-10 border-t" style={{ borderColor: 'var(--ink)' }}>
      <Container>
        <div className="grid grid-cols-12 gap-x-6 gap-y-12">
          <div className="col-span-12 md:col-span-5">
            <p className="lead text-[clamp(1.5rem,2.4vw,2.1rem)] max-w-[22ch]">
              {text.line}
            </p>
          </div>
          <nav className="col-span-6 md:col-span-2 md:col-start-7" aria-label={text.nav}>
            <p className="label mb-5" style={{ color: 'var(--ink-3)' }}>
              {text.thisSite}
            </p>
            <ul className="space-y-2.5 text-[15px]">
              {[
                ['/overview', links.overview],
                ['/generate', links.make],
                ['/calendar', links.calendar],
                ['/observatory', links.observatory],
                ['/methodology', links.methodology],
                ['/installation', links.living],
                ['/standing-calendar', links.standing],
                ['/about', links.about],
                ['/living-rhythms', links.rhythms],
                ['/loop', links.loop],
                ['/classroom', links.classroom],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-[color:var(--ink-2)] transition-colors">
                    {label}
                    <EnglishNote href={href} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="col-span-6 md:col-span-2">
            <p className="label mb-5" style={{ color: 'var(--ink-3)' }}>
              {text.classroom}
            </p>
            <ul className="space-y-2.5 text-[15px]">
              {[
                ['/classroom#lessons', text.lessons],
                ['/classroom#pilot', text.pilot],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-[color:var(--ink-2)] transition-colors">
                    {label}
                    <EnglishNote href={href} />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="col-span-12 md:col-span-2">
            <p className="label mb-5" style={{ color: 'var(--ink-3)' }}>
              {text.status}
            </p>
            <p className="text-[15px] leading-relaxed" style={{ color: 'var(--ink-2)' }}>
              <span style={{ color: 'var(--ink)' }}>{text.working}:</span> {text.workingWhat}{' '}
              <span style={{ color: 'var(--ink)' }}>{text.design}:</span> {text.designWhat}
            </p>
            <a
              href={REPO_URL}
              className="mt-5 inline-flex items-center min-h-[44px] text-[15px] link-u whitespace-nowrap"
            >
              {text.github}
            </a>
          </div>
        </div>

        <p
          className="display mt-24 select-none whitespace-nowrap text-[clamp(4rem,15.2vw,15rem)] leading-[0.8] -ml-[0.04em]"
          aria-hidden="true"
          style={{ color: 'var(--cyan)' }}
        >
          Microseasons
        </p>

        <div className="mt-10 pt-6 border-t grid grid-cols-12 gap-6 label" style={{ borderColor: 'var(--rule)', color: 'var(--ink-3)' }}>
          <p className="col-span-12 md:col-span-4">七十二候 · Microseasons</p>
          <p className="col-span-12 md:col-span-8 md:text-right">
            {text.platesBefore} <em>Photographs of British Algae</em> {text.platesAfter}{' '}
            <a className="link-u" href={plates.himanthalia.metUrl} title={lang === 'en' ? plateCredit(plates.himanthalia) : fill(text.plateCredit, { title: plates.himanthalia.title })}>
              {text.platesLink}
            </a>
            .
          </p>
        </div>
      </Container>
    </footer>
  );
}
