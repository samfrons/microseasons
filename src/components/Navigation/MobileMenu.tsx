'use client';

import { useEffect, useRef } from 'react';
import { IntentLink as Link } from './IntentLink';
import { useRouter } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { signOut } from '@/components/Auth/session';
import { useAuthStore } from '@/store/useAuthStore';
import { ACID, BLACK, INK, INK_2, LINE, monoLabel, navLabel } from '@/lib/design';

import { EnglishNote } from '@/i18n/EnglishNote';
import { useMenuText } from '@/i18n/LanguageProvider';
import { fill } from '@/i18n/format';
import { groupHolds, isOutside, type NavChild, type NavGroup } from './links';

interface MobileMenuProps {
  groups: NavGroup[];
  /** The one action the menu singles out; it leads the list. */
  make: NavChild;
  pathname: string;
  onClose: () => void;
  /** True for the moment the menu is sliding away. */
  closing?: boolean;
}

export function MobileMenu({ groups, make, pathname, onClose, closing = false }: MobileMenuProps) {
  const { user, isInitialized, openAuthModal } = useAuthStore();
  const router = useRouter();
  const text = useMenuText();
  const closeRef = useRef<HTMLButtonElement>(null);

  // While the menu is open: Escape closes it, the page behind does not
  // scroll, and focus starts on the close button.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <>
      {/* Backdrop */}
      <div className="ms-menu-backdrop fixed inset-0 z-40 bg-black/30 backdrop-blur-sm xl:hidden" data-closing={closing} onClick={onClose} />

      {/* Menu Panel */}
      <div
        data-closing={closing}
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label={text.siteMenu}
        className="obs-skin ms-menu-panel fixed top-0 right-0 bottom-0 z-50 w-[280px] max-w-full overflow-y-auto overscroll-contain xl:hidden"
        style={{ backgroundColor: '#fff', borderLeft: `1px solid ${LINE}` }}
      >
        <div
          className="flex min-h-full flex-col px-6"
          style={{
            paddingTop: 'calc(5rem + env(safe-area-inset-top))',
            paddingBottom: 'calc(2rem + env(safe-area-inset-bottom))',
            paddingRight: 'calc(1.5rem + env(safe-area-inset-right))',
          }}
        >
          {/* Close button area - top right */}
          <div className="absolute right-3" style={{ top: 'calc(0.75rem + env(safe-area-inset-top))' }}>
            <button
              ref={closeRef}
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center"
              aria-label={text.close}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                aria-hidden="true"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                style={{ color: INK }}
              >
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="flex-1" aria-label={text.site}>
            <Link
              href={make.href}
              onClick={onClose}
              className="ms-menu-item mb-5 flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full"
              style={{ ...navLabel, fontSize: 14, color: BLACK, backgroundColor: ACID, border: `1px solid ${INK}`, ['--i' as string]: 0 }}
              aria-current={pathname === make.href ? 'page' : undefined}
            >
              {text.links[make.key]}
              <EnglishNote href={make.href} />
            </Link>
            <ul>
              {groups.map((group, index) => {
                const isActive = groupHolds(group, pathname);
                return (
                  <li key={group.href} className="ms-menu-item border-b pb-2" style={{ ['--i' as string]: index + 1, borderColor: LINE }}>
                    <Link
                      href={group.href}
                      onClick={onClose}
                      className="flex min-h-[48px] items-center whitespace-nowrap"
                      style={{ ...navLabel, fontSize: 14, color: INK }}
                      aria-current={pathname === group.href ? 'page' : undefined}
                    >
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 999,
                          backgroundColor: isActive ? ACID : 'transparent',
                          color: isActive ? BLACK : INK,
                          marginLeft: -9,
                        }}
                      >
                        {text.links[group.key]}
                        <EnglishNote href={group.href} />
                      </span>
                    </Link>
                    <ul aria-label={fill(text.pagesOf, { group: text.links[group.key] })}>
                      {group.children.slice(1).map((c) => {
                        const cls = 'flex min-h-[44px] items-center pl-4 text-[15px]';
                        const style = { color: INK_2, lineHeight: 1.25 };
                        return (
                          <li key={c.href}>
                            {isOutside(c.href) ? (
                              <a href={c.href} className={cls} style={style}>
                                {text.links[c.key]}
                                <EnglishNote href={c.href} />
                              </a>
                            ) : (
                              <Link href={c.href} onClick={onClose} className={cls} style={style} aria-current={pathname === c.href ? 'page' : undefined}>
                                {text.links[c.key]}
                                <EnglishNote href={c.href} />
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Sign in / account: only where the site has accounts set up */}
          {isSupabaseConfigured() && (
            <div className="border-t pt-6" style={{ borderColor: LINE }}>
              {!isInitialized ? (
                <div aria-hidden="true" className="min-h-[44px]" />
              ) : user ? (
                <div>
                  <p className="truncate pb-2 text-sm" style={{ color: INK_2 }} title={user.email ?? undefined}>
                    {user.email}
                  </p>
                  <Link href="/account" onClick={onClose} className="flex min-h-[48px] items-center whitespace-nowrap border-b" style={{ ...navLabel, fontSize: 14, color: INK, borderColor: LINE }}>
                    {text.myCalendars}
                    <EnglishNote href="/account" />
                  </Link>
                  <Link href="/generate" onClick={onClose} className="flex min-h-[48px] items-center whitespace-nowrap border-b" style={{ ...navLabel, fontSize: 14, color: INK, borderColor: LINE }}>
                    {text.makeCalendar}
                    <EnglishNote href="/generate" />
                  </Link>
                  <button
                    type="button"
                    className="flex min-h-[48px] w-full items-center whitespace-nowrap"
                    style={{ ...navLabel, fontSize: 14, color: INK, borderRadius: 0 }}
                    onClick={async () => {
                      onClose();
                      await signOut();
                      router.push('/');
                      router.refresh();
                    }}
                  >
                    {text.signOut}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openAuthModal();
                  }}
                  className="min-h-[44px] w-full whitespace-nowrap border py-3"
                  style={{ ...navLabel, color: INK, borderColor: INK, borderRadius: 999, backgroundColor: 'transparent' }}
                >
                  {text.signIn}
                </button>
              )}
            </div>
          )}

          {/* Brand footer */}
          <div className="ms-menu-item pt-6 text-center" style={{ ['--i' as string]: 10 }}>
            <span
              style={{ ...monoLabel, color: INK_2 }}
            >
              七十二候
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
