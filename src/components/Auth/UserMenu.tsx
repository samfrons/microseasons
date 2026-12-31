'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { usePathname, useRouter } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';
import { ACID, BLACK, INK, INK_2, LINE, navLabel } from '@/lib/design';
import { EnglishNote } from '@/i18n/EnglishNote';
import { useMenuText } from '@/i18n/LanguageProvider';
import { fill } from '@/i18n/format';
import { signOut } from './session';

/**
 * The desktop nav's sign-in control: "Sign in" for a visitor, a small account
 * menu for someone signed in. Shows nothing when the site has no accounts
 * database set up. `dark`: the header is over a dark picture, so draw in white.
 */
export function UserMenu({ dark = false }: { dark?: boolean } = {}) {
  const ink = dark ? '#fff' : INK;
  const user = useAuthStore((s) => s.user);
  const isInitialized = useAuthStore((s) => s.isInitialized);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const router = useRouter();
  const pathname = usePathname();
  const text = useMenuText();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(true);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);

  useEffect(() => close(), [pathname, close]);

  if (!isSupabaseConfigured()) return null;

  // Until we know, keep the space so the row does not jump.
  if (!isInitialized) return <div aria-hidden="true" className="h-11 w-[92px]" />;

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => openAuthModal()}
        className="inline-flex min-h-[44px] items-center whitespace-nowrap border px-4 transition-colors duration-200 hover:!bg-[#dfff3d] hover:!text-black"
        style={{ ...navLabel, color: ink, borderColor: ink, borderRadius: 999, backgroundColor: 'transparent' }}
      >
        {text.signIn}
      </button>
    );
  }

  const email = user.email ?? text.account;
  const item = 'flex min-h-[44px] w-full items-center whitespace-nowrap px-4 text-left hover:bg-[#f4f4f2]';

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="true"
        aria-label={fill(text.accountFor, { email })}
        className="flex h-11 items-center gap-1.5 pl-1 pr-1"
        style={{ color: ink }}
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center"
          style={{ ...navLabel, backgroundColor: ACID, color: BLACK, borderRadius: 999 }}
        >
          {email.charAt(0).toUpperCase()}
        </span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" className={open ? 'rotate-180' : ''}>
          <path d="M3 4.5l3 3 3-3" />
        </svg>
      </button>

      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-50 mt-1 w-60 max-w-[calc(100vw-2rem)] py-1"
          style={{ backgroundColor: '#fff', border: `1px solid ${LINE}`, borderRadius: 16, color: INK }}
        >
          <p className="truncate px-4 py-2 text-sm" style={{ color: INK_2 }} title={email}>
            {email}
          </p>
          <Link href="/account" onClick={() => close()} className={item} style={navLabel}>
            {text.myCalendars}
            <EnglishNote href="/account" />
          </Link>
          <Link href="/generate" onClick={() => close()} className={item} style={navLabel}>
            {text.makeCalendar}
            <EnglishNote href="/generate" />
          </Link>
          <button
            type="button"
            className={item}
            style={{ ...navLabel, borderTop: `1px solid ${LINE}`, borderRadius: 0, marginTop: 4 }}
            onClick={async () => {
              close();
              await signOut();
              if (pathname.startsWith('/account')) router.push('/');
              router.refresh();
            }}
          >
            {text.signOut}
          </button>
        </div>
      )}
    </div>
  );
}
