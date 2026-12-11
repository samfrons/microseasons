'use client';

/**
 * The observatory's own header links. Thirteen links do not fit beside the
 * wordmark below about 1280 px, so there they fold into a full-screen menu:
 * one button that says whether it is open, Escape to close, the page behind
 * held still, and focus returned to the button afterwards.
 */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const LINKS: [href: string, label: string][] = [
  ['#hall', 'Hall'],
  ['#instrument', 'Entries'],
  ['#analysis', 'Cell'],
  ['#time', 'Time'],
  ['#scales', 'Scales'],
  ['#sources', 'Sources'],
  ['/observatory/instrument', 'Instrument'],
  ['/methodology', 'Method'],
  ['/classroom', 'Classroom'],
  ['/schematics', 'Schematics'],
  ['/twin', 'Drawings'],
  ['/observatory/las', 'LAS'],
  ['/observatory/v2', 'Calendar'],
];

function Item({ href, label, className, onClick }: { href: string; label: string; className: string; onClick?: () => void }) {
  return href.startsWith('#') ? (
    <a href={href} className={className} onClick={onClick}>
      {label}
    </a>
  ) : (
    <Link href={href} className={className} onClick={onClick}>
      {label}
    </Link>
  );
}

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener = toggle.current;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    close.current?.focus();
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', onKey);
      opener?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <>
      <nav className="obs-label -mr-2 hidden gap-2 whitespace-nowrap xl:flex 2xl:gap-4" aria-label="Site">
        {LINKS.map(([href, label]) => (
          <Item key={href} href={href} label={label} className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-2" />
        ))}
      </nav>
      <button
        ref={toggle}
        type="button"
        className="obs-label -mr-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3 xl:hidden"
        aria-expanded={open}
        aria-controls="obs-menu"
        onClick={() => setOpen(true)}
      >
        Menu
      </button>
      {open && (
        <div
          id="obs-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          className="obs-dark fixed inset-0 z-50 overflow-y-auto overscroll-contain xl:hidden"
          style={{
            paddingTop: 'env(safe-area-inset-top)',
            paddingBottom: 'env(safe-area-inset-bottom)',
            paddingLeft: 'env(safe-area-inset-left)',
            paddingRight: 'env(safe-area-inset-right)',
          }}
        >
          <div className="flex items-center justify-between px-5 pt-6 md:px-10">
            <span className="obs-label inline-flex min-h-[44px] items-center">Microseasons</span>
            <button ref={close} type="button" className="obs-label -mr-3 inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
          <nav aria-label="Site" className="px-5 pb-10 pt-6 md:px-10">
            <ul>
              {LINKS.map(([href, label]) => (
                <li key={href} className="border-b border-white/25">
                  <Item href={href} label={label} className="obs-title flex min-h-[56px] items-center whitespace-nowrap text-[1.75rem]" onClick={() => setOpen(false)} />
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </>
  );
}
