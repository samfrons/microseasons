'use client';

import { useCallback, useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { MobileMenu } from './MobileMenu';
import { UserMenu } from '@/components/Auth';
import { ACID, BLACK, INK, INK_2, LINE, WHITE, monoLabel, titleType } from '@/lib/design';
import { REPO_URL } from '@/data/status';
import { GitHubMark } from './GitHubMark';

const navLinks: { href: string; label: string; highlight?: boolean }[] = [
  { href: '/observatory', label: 'Observatory' },
  { href: '/calendar', label: '72-season calendar' },
  { href: '/installation', label: 'Installation' },
  { href: '/standing-calendar', label: 'Standing calendar' },
  { href: '/methodology', label: 'Methodology' },
  { href: '/about', label: 'About' },
];

/**
 * Routes whose page is a dark drafting plate. The nav is transparent until
 * you scroll, so on these the site's near-black ink would be invisible —
 * use white ink instead until the white bar fades in.
 */
const DARK_PLATE_ROUTES: string[] = [];
/** Pages that open on a full-bleed cyanotype; exact match only. */
const DARK_HERO_PAGES = ['/', '/about', '/observatory', '/las'];
/** Season pages (/observatory/<season>) open on the same dark hall; the other sub-pages do not. */
const isDarkHero = (p: string) => DARK_HERO_PAGES.includes(p) || (p.startsWith('/observatory/') && p !== '/observatory/instrument');

export function Navigation() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setIsMobileMenuOpen(false), []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const onDarkPlate =
    !isScrolled &&
    (isDarkHero(pathname) ||
      DARK_PLATE_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`)));
  const inkPrimary = onDarkPlate ? WHITE : INK;
  const inkSecondary = onDarkPlate ? '#b8b8b8' : INK_2;

  return (
    <MotionConfig reducedMotion="user">
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="obs-skin fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: isScrolled ? 'rgba(255, 255, 255, 0.92)' : 'transparent',
          backdropFilter: isScrolled ? 'blur(12px)' : 'none',
          borderBottom: isScrolled ? `1px solid ${LINE}` : '1px solid transparent',
        }}
      >
        <nav className="container mx-auto px-6 lg:px-10 2xl:px-20 max-w-[1600px]" aria-label="Site">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <Link href="/" className="flex min-h-[44px] shrink-0 items-center gap-2 group">
              <span
                className="text-xl lg:text-2xl transition-colors duration-300"
                style={{ ...titleType, lineHeight: 1.1, color: inkPrimary }}
              >
                Microseasons
              </span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                aria-hidden="true"
              >
                <circle cx="8" cy="8" r="6" fill={ACID} stroke={onDarkPlate ? ACID : INK} strokeWidth="1" />
              </svg>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden xl:flex items-center gap-3 whitespace-nowrap pl-8">
              {navLinks.map((link) => {
                const isActive = link.href === '/' ? pathname === '/' : pathname === link.href || pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="relative inline-flex min-h-[44px] items-center px-3 transition-colors duration-300"
                    style={{
                      ...monoLabel,
                      // The acid is a fill: the active link sits on it in black.
                      color: isActive ? BLACK : inkSecondary,
                    }}
                    onMouseEnter={(e) => {
                      if (!isActive) e.currentTarget.style.color = inkPrimary;
                    }}
                    onMouseLeave={(e) => {
                      if (!isActive) e.currentTarget.style.color = inkSecondary;
                    }}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    <span className="relative z-10">{link.label}</span>
                    {isActive && (
                      <motion.div
                        layoutId="nav-pill"
                        className="absolute inset-x-0"
                        style={{ top: 'calc(50% - 15px)', height: 30, backgroundColor: ACID, borderRadius: 999 }}
                        initial={false}
                        transition={{
                          type: 'spring',
                          stiffness: 500,
                          damping: 30,
                        }}
                      />
                    )}
                  </Link>
                );
              })}

              {/* The code and the data, one click from every page */}
              <a
                href={REPO_URL}
                className="inline-flex h-11 w-11 items-center justify-center transition-colors duration-300"
                style={{ color: inkSecondary }}
                onMouseEnter={(e) => (e.currentTarget.style.color = inkPrimary)}
                onMouseLeave={(e) => (e.currentTarget.style.color = inkSecondary)}
                aria-label="Code and data on GitHub"
                title="Code and data on GitHub"
              >
                <GitHubMark />
              </a>

              {/* User menu / Sign in */}
              <div className="ml-2 2xl:ml-4">
                <UserMenu dark={onDarkPlate} />
              </div>
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="xl:hidden -mr-2.5 flex h-11 w-11 items-center justify-center"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="site-menu"
            >
              <div className="w-6 h-5 relative flex flex-col justify-between">
                <motion.span
                  animate={{
                    rotate: isMobileMenuOpen ? 45 : 0,
                    y: isMobileMenuOpen ? 8 : 0,
                  }}
                  className="w-full h-0.5 origin-left"
                  style={{ backgroundColor: inkPrimary }}
                />
                <motion.span
                  animate={{ opacity: isMobileMenuOpen ? 0 : 1 }}
                  className="w-full h-0.5"
                  style={{ backgroundColor: inkPrimary }}
                />
                <motion.span
                  animate={{
                    rotate: isMobileMenuOpen ? -45 : 0,
                    y: isMobileMenuOpen ? -8 : 0,
                  }}
                  className="w-full h-0.5 origin-left"
                  style={{ backgroundColor: inkPrimary }}
                />
              </div>
            </button>
          </div>
        </nav>
      </motion.header>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <MobileMenu
            links={navLinks}
            pathname={pathname}
            onClose={closeMenu}
          />
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}
