'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { signOut } from '@/components/Auth/session';
import { useAuthStore } from '@/store/useAuthStore';
import { ACID, BLACK, INK, INK_2, LINE, monoLabel, navLabel } from '@/lib/design';
import { REPO_URL } from '@/data/status';
import { GitHubMark } from './GitHubMark';

interface NavLink {
  href: string;
  label: string;
  highlight?: boolean;
}

interface MobileMenuProps {
  links: NavLink[];
  pathname: string;
  onClose: () => void;
}

export function MobileMenu({ links, pathname, onClose }: MobileMenuProps) {
  const { user, isInitialized, openAuthModal } = useAuthStore();
  const router = useRouter();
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
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm xl:hidden"
        onClick={onClose}
      />

      {/* Menu Panel */}
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 30, stiffness: 300 }}
        id="site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className="obs-skin fixed top-0 right-0 bottom-0 z-50 w-[280px] max-w-full overflow-y-auto overscroll-contain xl:hidden"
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
              aria-label="Close menu"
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
          <nav className="flex-1" aria-label="Site">
            <ul className="space-y-1">
              {links.map((link, index) => {
                const isActive = pathname === link.href;
                return (
                  <motion.li
                    key={link.href}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.04 }}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="flex min-h-[48px] items-center whitespace-nowrap border-b transition-colors duration-300"
                      style={{
                        ...navLabel,
                        fontSize: 14,
                        color: INK,
                        borderColor: LINE,
                      }}
                      aria-current={isActive ? 'page' : undefined}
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
                        {link.label}
                      </span>
                      {link.highlight && (
                        <span className="ml-2" style={{ color: INK_2 }}>
                          New
                        </span>
                      )}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
            <a
              href={REPO_URL}
              className="mt-4 flex min-h-[48px] items-center gap-3 whitespace-nowrap"
              style={{ ...navLabel, color: INK }}
            >
              <GitHubMark />
              Code and data on GitHub
            </a>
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
                    My calendars
                  </Link>
                  <Link href="/generate" onClick={onClose} className="flex min-h-[48px] items-center whitespace-nowrap border-b" style={{ ...navLabel, fontSize: 14, color: INK, borderColor: LINE }}>
                    Make a calendar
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
                    Sign out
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
                  Sign in
                </button>
              )}
            </div>
          )}

          {/* Brand footer */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="pt-6 text-center"
          >
            <span
              style={{ ...monoLabel, color: INK_2 }}
            >
              七十二候
            </span>
          </motion.div>
        </div>
      </motion.div>
    </>
  );
}
