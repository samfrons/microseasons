/**
 * Shared layout pieces for the commons pages (home, /classroom). Server
 * components; all colour comes from the .ms tokens in globals.css.
 */
import Link from 'next/link';
import { microseasons } from '@/data/microseasons';

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1320px] px-6 md:px-10 lg:px-16 ${className}`}>{children}</div>;
}

/** Section header: a numbered mono label on the left rail, the title beside it. */
export function SectionHead({
  index,
  label,
  title,
  intro,
  dark = false,
}: {
  index: string;
  label: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  dark?: boolean;
}) {
  return (
    <header className="grid grid-cols-12 gap-x-6 gap-y-4 mb-14 lg:mb-20">
      <div className="col-span-12 lg:col-span-3 flex lg:block items-baseline gap-4 pt-3">
        <span className="label" style={{ color: 'var(--signal)' }}>
          {index}
        </span>
        <span className="label lg:block lg:mt-2" style={{ color: dark ? '#a89c8c' : 'var(--ink-3)' }}>
          {label}
        </span>
      </div>
      <div className="col-span-12 lg:col-span-9">
        <h2 className="display text-[clamp(2.4rem,5.2vw,4.6rem)]">{title}</h2>
        {intro && (
          <p
            className="mt-6 max-w-[62ch] text-[17px] leading-[1.65]"
            style={{ color: dark ? '#c9beaf' : 'var(--ink-2)' }}
          >
            {intro}
          </p>
        )}
      </div>
    </header>
  );
}

export function Arrow({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" className={className} aria-hidden="true">
      <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: React.ReactNode }) {
  const external = href.startsWith('http');
  const cls =
    'group inline-flex items-center gap-3 px-6 py-4 text-[15px] transition-colors duration-300 bg-[color:var(--ink)] text-[color:var(--paper)] hover:bg-[color:var(--signal)]';
  const inner = (
    <>
      {children}
      <Arrow className="transition-transform duration-300 group-hover:translate-x-1" />
    </>
  );
  return external ? (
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
  const cls = `group inline-flex items-center gap-2 text-[15px] ${className}`;
  const inner = (
    <>
      <span className="link-u pb-0.5">{children}</span>
      <Arrow className="transition-transform duration-300 group-hover:translate-x-1" />
    </>
  );
  return href.startsWith('http') ? (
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
    <span key={m.id} className="inline-flex items-baseline gap-3 pr-10 whitespace-nowrap">
      <span className="label" style={{ color: 'var(--ink-3)' }}>
        {String(m.id).padStart(2, '0')}
      </span>
      <span className="font-serif text-[22px]" lang="ja">
        {m.nameJa}
      </span>
      <span className="font-serif italic text-[22px]" style={{ color: 'var(--ink-2)' }}>
        {m.nameEn}
      </span>
      <span aria-hidden="true" style={{ color: 'var(--signal)' }}>
        ·
      </span>
    </span>
  ));
  return (
    <div className="marquee-wrap overflow-hidden border-y py-5" style={{ borderColor: 'var(--ink)' }} aria-label="The 72 Japanese kō">
      <div className="marquee flex w-max">
        <div className="flex">{items}</div>
        <div className="flex" aria-hidden="true">
          {items}
        </div>
      </div>
    </div>
  );
}

/* Line icons, drawn for this site (no emoji, no icon font). */
export const Icon = {
  notice: (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      <path d="M6 24c5-8 11-12 18-12s13 4 18 12c-5 8-11 12-18 12S11 32 6 24Z" />
      <circle cx="24" cy="24" r="6" />
      <path d="M24 4v4M24 40v4" />
    </svg>
  ),
  measure: (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      <path d="M8 34a16 16 0 1 1 32 0" />
      <path d="M24 34l8-11" />
      <circle cx="24" cy="34" r="2" fill="currentColor" />
      <path d="M12 26l2 1M36 26l-2 1M24 18v2M17 20l1 2M31 20l-1 2" />
    </svg>
  ),
  share: (
    <svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true">
      <circle cx="12" cy="14" r="4" />
      <circle cx="36" cy="12" r="4" />
      <circle cx="24" cy="34" r="4" />
      <circle cx="40" cy="36" r="3" />
      <path d="M15 16l7 14M33 15l-7 15M28 35l9 1M16 14l16-2" />
    </svg>
  ),
};

export function SiteFooter() {
  return (
    <footer className="ms-dark grain pt-24 pb-12">
      <Container>
        <div className="grid grid-cols-12 gap-6 pb-20 border-b" style={{ borderColor: '#3a3229' }}>
          <div className="col-span-12 md:col-span-6">
            <p className="display text-[clamp(2.6rem,6vw,5.5rem)]">
              Every place keeps
              <br />
              its own <em className="italic" style={{ color: 'var(--signal)' }}>time</em>.
            </p>
          </div>
          <nav className="col-span-6 md:col-span-3" aria-label="Footer">
            <p className="label mb-5" style={{ color: '#a89c8c' }}>
              This site
            </p>
            <ul className="space-y-3 text-[15px]">
              {[
                ['/classroom', 'Classroom blueprint'],
                ['/twin', 'Digital twin'],
                ['/schematics', 'Drawing set'],
                ['/led-twin', 'LED twin'],
                ['/generate', 'Make your own'],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="link-u">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="col-span-6 md:col-span-3">
            <p className="label mb-5" style={{ color: '#a89c8c' }}>
              The open record
            </p>
            <ul className="space-y-3 text-[15px]">
              <li>
                <a href="https://messai.io" className="link-u">
                  MESSAI
                </a>
              </li>
              <li>
                <a href="https://messai.io/learn/lessons" className="link-u">
                  Open lessons
                </a>
              </li>
              <li>
                <a href="https://messai.io/collaborate" className="link-u">
                  Pilot it with your class
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="pt-8 flex flex-wrap justify-between gap-4 label" style={{ color: '#8f8476' }}>
          <span>Microseasons · 七十二候</span>
          <span>Concept · pilot 2027–28 · nothing measured yet</span>
        </div>
      </Container>
    </footer>
  );
}
