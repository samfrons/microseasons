'use client';

/**
 * A contents list down the left of a long page. On a wide screen it stays in
 * view as the page scrolls, marks the section being read, and folds down to a
 * slim strip with one button (remembered for the next visit). On a narrow
 * screen it is a "Contents" button at the bottom that opens the list as a
 * panel from the left; Escape or a choice closes it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { ACID, FONT_MONO, INK, INK_2, LINE } from '@/lib/design';

export interface SideNavItem {
  id: string;
  n?: string;
  label: string;
  note?: string;
  children?: { id: string; label: string }[];
}

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.45 };
const STORE = 'ms-sidenav-folded';

function useCurrent(ids: string[]) {
  const [current, setCurrent] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const onScroll = () => {
      // The last section whose top has passed a line a third of the way down the screen.
      const line = window.innerHeight * 0.33;
      let hit = els[0].id;
      for (const el of els) if (el.getBoundingClientRect().top <= line) hit = el.id;
      setCurrent(hit);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [ids]);
  return current;
}

function List({ items, current, onPick }: { items: SideNavItem[]; current: string; onPick?: () => void }) {
  return (
    <ol className="m-0 list-none p-0">
      {items.map((it) => {
        const on = current === it.id || !!it.children?.some((c) => c.id === current);
        return (
          <li key={it.id} style={{ borderTop: `1px solid ${LINE}` }}>
            <a
              href={`#${it.id}`}
              onClick={onPick}
              aria-current={on ? 'location' : undefined}
              className="flex min-h-[44px] items-baseline gap-3 py-2.5 pr-2"
              style={{ color: INK, textDecoration: 'none' }}
            >
              <span className="tabular-nums" style={{ ...mono, color: on ? INK : INK_2, background: on ? ACID : 'transparent', borderRadius: 999, padding: '0 6px', minWidth: 28, textAlign: 'center' }}>
                {it.n}
              </span>
              <span className="min-w-0">
                <span className="block" style={{ fontSize: 15, letterSpacing: '-0.01em', lineHeight: 1.25, fontWeight: on ? 500 : 400 }}>
                  {it.label}
                </span>
                {it.note && (
                  <span className="block" style={{ ...mono, fontSize: 10, color: INK_2, textTransform: 'none', letterSpacing: '0.02em' }}>
                    {it.note}
                  </span>
                )}
              </span>
            </a>
            {it.children && (
              <ol className="m-0 mb-2 list-none p-0 pl-[46px]">
                {it.children.map((c) => (
                  <li key={c.id}>
                    <a
                      href={`#${c.id}`}
                      onClick={onPick}
                      aria-current={current === c.id ? 'location' : undefined}
                      className="flex min-h-[36px] items-center"
                      style={{ fontSize: 13.5, color: current === c.id ? INK : INK_2, textDecoration: current === c.id ? 'underline' : 'none', textUnderlineOffset: 3 }}
                    >
                      {c.label}
                    </a>
                  </li>
                ))}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function SideNav({ items, title = 'On this page' }: { items: SideNavItem[]; title?: string }) {
  const ids = useRef(items.flatMap((it) => [it.id, ...(it.children?.map((c) => c.id) ?? [])])).current;
  const current = useCurrent(ids);
  const [folded, setFolded] = useState(false);
  const [open, setOpen] = useState(false);
  const closeOpen = useCallback(() => setOpen(false), []);
  const openBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    try {
      setFolded(localStorage.getItem(STORE) === '1');
    } catch {
      /* no storage */
    }
  }, []);
  const fold = (v: boolean) => {
    setFolded(v);
    try {
      localStorage.setItem(STORE, v ? '1' : '0');
    } catch {
      /* fine */
    }
  };

  // The narrow-screen panel: Escape closes it and the page behind holds still.
  useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', onKey);
      openBtn.current?.focus();
    };
  }, [open]);

  const label = items.find((it) => it.id === current || it.children?.some((c) => c.id === current))?.label;

  return (
    <>
      {/* Wide screens: a column that stays in view, or a slim strip when folded. */}
      <aside
        aria-label={title}
        className="sticky top-20 hidden h-[calc(100svh-5rem)] shrink-0 overflow-y-auto overscroll-contain lg:block"
        style={{ width: folded ? 56 : 264, borderRight: `1px solid ${LINE}`, transition: 'width .25s ease', background: '#fff' }}
      >
        <div className="flex items-center justify-between gap-2 px-3 py-3" style={{ borderBottom: `1px solid ${LINE}` }}>
          {!folded && <span style={{ ...mono, color: INK_2, paddingLeft: 6 }}>{title}</span>}
          <button
            type="button"
            onClick={() => fold(!folded)}
            aria-expanded={!folded}
            aria-controls="sidenav-list"
            aria-label={folded ? `Open the list: ${title}` : 'Fold the list away'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
            style={{ border: `1px solid ${INK}`, background: '#fff', cursor: 'pointer' }}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden style={{ transform: folded ? 'rotate(180deg)' : undefined, transition: 'transform .25s ease' }}>
              <path d="M10 3 5 8l5 5" fill="none" stroke={INK} strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <div id="sidenav-list" hidden={folded} className="px-3 pb-8">
          <List items={items} current={current} />
        </div>
        {folded && (
          <ol className="m-0 list-none p-0 py-2">
            {items.map((it) => {
              const on = current === it.id || !!it.children?.some((c) => c.id === current);
              return (
                <li key={it.id}>
                  <a href={`#${it.id}`} title={it.label} aria-label={it.label} className="mx-auto flex h-11 w-11 items-center justify-center rounded-full tabular-nums" style={{ ...mono, color: INK, background: on ? ACID : 'transparent', textDecoration: 'none' }}>
                    {it.n}
                  </a>
                </li>
              );
            })}
          </ol>
        )}
      </aside>

      {/* Narrow screens: a button at the bottom that opens the list from the left. */}
      <button
        ref={openBtn}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="sidenav-panel"
        className="fixed z-40 inline-flex min-h-[44px] max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full px-4 lg:hidden"
        style={{ ...mono, left: 'calc(1rem + env(safe-area-inset-left))', bottom: 'calc(1rem + env(safe-area-inset-bottom))', background: INK, color: '#fff', border: 0, cursor: 'pointer', boxShadow: '0 2px 12px rgba(0,0,0,0.25)' }}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
          <path d="M2 4h12M2 8h12M2 12h8" stroke="#fff" strokeWidth="1.5" />
        </svg>
        <span className="truncate">Contents{label ? `: ${label}` : ''}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-50 bg-black/30 lg:hidden" onClick={closeOpen} aria-hidden />
          <div
            id="sidenav-panel"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="fixed bottom-0 left-0 top-0 z-50 w-[300px] max-w-[88vw] overflow-y-auto overscroll-contain bg-white lg:hidden"
            style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))', paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))', paddingLeft: 'calc(1rem + env(safe-area-inset-left))', paddingRight: 16, borderRight: `1px solid ${LINE}` }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span style={{ ...mono, color: INK_2 }}>{title}</span>
              <button type="button" onClick={closeOpen} aria-label="Close the list" className="flex h-11 w-11 items-center justify-center" style={{ background: 'transparent', border: 0, cursor: 'pointer', fontSize: 22, color: INK }} autoFocus>
                ×
              </button>
            </div>
            <List items={items} current={current} onPick={closeOpen} />
          </div>
        </>
      )}
    </>
  );
}
