'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { UserMenu } from '@/components/Auth';
import { useAuthStore } from '@/store/useAuthStore';
import { ACID, BLACK, INK, INK_2, LINE, monoLabel } from '@/lib/design';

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
  const { user, openAuthModal } = useAuthStore();

  // Escape closes; the page behind does not scroll while the menu is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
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
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className="obs-skin fixed top-0 right-0 bottom-0 z-50 w-[min(320px,85vw)] overflow-y-auto overscroll-contain xl:hidden"
        style={{ backgroundColor: '#fff', borderLeft: `1px solid ${LINE}` }}
      >
        <div className="flex flex-col min-h-full pt-20 px-6 pb-[max(2rem,env(safe-area-inset-bottom))]">
          {/* Close button area - top right */}
          <div className="absolute top-4 right-4">
            <button
              onClick={onClose}
              className="flex h-11 w-11 items-center justify-center"
              aria-label="Close menu"
              autoFocus
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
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
          <nav className="flex-1">
            <ul className="space-y-1">
              {links.map((link, index) => {
                const isActive = pathname === link.href;
                return (
                  <motion.li
                    key={link.href}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="block py-4 border-b transition-colors duration-300"
                      style={{
                        ...monoLabel,
                        fontSize: 12,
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
          </nav>

          {/* Auth Section */}
          <div className="pt-6 border-t" style={{ borderColor: LINE }}>
            {user ? (
              <UserMenu />
            ) : (
              <motion.button
                onClick={() => {
                  onClose();
                  openAuthModal('login');
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="w-full py-3 border transition-all duration-300"
                style={{
                  ...monoLabel,
                  color: INK,
                  borderColor: INK,
                  borderRadius: 999,
                  backgroundColor: 'transparent',
                }}
              >
                Sign In
              </motion.button>
            )}
          </div>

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
