'use client';

import { useCallback, useState, useEffect } from 'react';
import { IntentLink as Link } from './IntentLink';
import { usePathname } from 'next/navigation';
import { MobileMenu } from './MobileMenu';
import { UserMenu } from '@/components/Auth';
import { ACID, BLACK, INK, LINE, WHITE, navLabel, titleType } from '@/lib/design';
import { REPO_URL } from '@/data/status';
import { GitHubMark } from './GitHubMark';

import { EnglishNote } from '@/i18n/EnglishNote';
import { useMenuText } from '@/i18n/LanguageProvider';
import { fill } from '@/i18n/format';
import { stripLocale } from '@/i18n/paths';
import { LanguageSwitcher } from './LanguageSwitcher';
import { MAKE_LINK, NAV_GROUPS, groupHolds, isOutside } from './links';

/**
 * Routes whose page is a dark drafting plate. The nav is transparent until
 * you scroll, so on these the site's near-black ink would be invisible —
 * use white ink instead until the white bar fades in.
 */
const DARK_PLATE_ROUTES: string[] = [];
/** Pages that open on a dark picture (the hall, or a full-bleed cyanotype); exact match only. */
const DARK_HERO_PAGES = ['/', '/about', '/observatory', '/las', '/living-rhythms'];
/** Season pages (/observatory/<season>) open on the same dark hall; the other sub-pages do not. */
const isDarkHero = (p: string) => DARK_HERO_PAGES.includes(p) || (p.startsWith('/observatory/') && p !== '/observatory/instrument');

export function Navigation() {
  // The page without its language, so /calendar and /de/calendar light the same group.
  const pathname = stripLocale(usePathname());
  const text = useMenuText();
  const [isScrolled, setIsScrolled] = useState(false);
  // The menu slides out before it is removed, so closing has a short state of its own.
  const [menu, setMenu] = useState<'closed' | 'open' | 'closing'>('closed');
  const isMobileMenuOpen = menu === 'open';
  const closeMenu = useCallback(() => setMenu((m) => (m === 'open' ? 'closing' : m)), []);
  useEffect(() => {
    if (menu !== 'closing') return;
    const t = setTimeout(() => setMenu('closed'), 200);
    return () => clearTimeout(t);
  }, [menu]);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMenu('closed');
  }, [pathname]);

  const onDarkPlate =
    !isScrolled &&
    (isDarkHero(pathname) ||
      DARK_PLATE_ROUTES.some((r) => pathname === r || pathname.startsWith(`${r}/`)));
  const inkPrimary = onDarkPlate ? WHITE : INK;
  const inkSecondary = onDarkPlate ? '#e2e2e2' : '#333';

  return (
    <>
      {/* All motion here is CSS (globals.css, "ms-nav"), so no page loads an animation library for its menu. */}
      <header
        className="obs-skin ms-nav-in fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: isScrolled ? 'rgba(255, 255, 255, 0.92)' : 'transparent',
          backdropFilter: isScrolled ? 'blur(12px)' : 'none',
          borderBottom: isScrolled ? `1px solid ${LINE}` : '1px solid transparent',
        }}
      >
        <nav className="container mx-auto px-6 lg:px-10 2xl:px-20 max-w-[1600px]" aria-label={text.site}>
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

            {/* Desktop Navigation: four groups, each with its pages in a small list that opens on hover or keyboard focus */}
            <div className="hidden xl:flex items-center gap-2 whitespace-nowrap pl-8">
              {NAV_GROUPS.map((group) => {
                const isActive = groupHolds(group, pathname);
                return (
                  <div
                    key={group.href}
                    className="ms-nav-group"
                    onKeyDown={(e) => {
                      // Escape puts the list away without moving the page.
                      if (e.key === 'Escape') (document.activeElement as HTMLElement | null)?.blur();
                    }}
                  >
                    <Link
                      href={group.href}
                      className="relative inline-flex min-h-[44px] items-center px-3 transition-colors duration-300"
                      style={{
                        ...navLabel,
                        // The acid is a fill: the active link sits on it in black.
                        color: isActive ? BLACK : inkSecondary,
                      }}
                      onMouseEnter={(e) => {
                        if (!isActive) e.currentTarget.style.color = inkPrimary;
                      }}
                      onMouseLeave={(e) => {
                        if (!isActive) e.currentTarget.style.color = inkSecondary;
                      }}
                      aria-current={pathname === group.href ? 'page' : undefined}
                    >
                      <span className="relative z-10">
                        {text.links[group.key]}
                        <EnglishNote href={group.href} />
                      </span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="ms-nav-pill absolute inset-x-0"
                          style={{ top: 'calc(50% - 16px)', height: 32, backgroundColor: ACID, borderRadius: 999 }}
                        />
                      )}
                    </Link>
                    <ul className="ms-nav-sub" aria-label={fill(text.pagesOf, { group: text.links[group.key] })} style={{ backgroundColor: WHITE, border: `1px solid ${INK}`, borderRadius: 14 }}>
                      {group.children.map((c) => {
                        const here = !isOutside(c.href) && !/[?#]/.test(c.href) && pathname === c.href;
                        const style = { ...navLabel, color: INK };
                        const cls = 'flex min-h-[44px] items-center whitespace-nowrap px-4 hover:bg-[#f4f4f2]';
                        return (
                          <li key={c.href}>
                            {isOutside(c.href) ? (
                              <a href={c.href} className={cls} style={style}>
                                {text.links[c.key]}
                                <EnglishNote href={c.href} />
                              </a>
                            ) : (
                              <Link href={c.href} className={cls} style={style} aria-current={here ? 'page' : undefined}>
                                {text.links[c.key]}
                                <EnglishNote href={c.href} />
                              </Link>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}

              {/* The one action the menu singles out */}
              <Link
                href={MAKE_LINK.href}
                className="ml-2 inline-flex min-h-[44px] items-center rounded-full px-5 transition-colors duration-300 hover:bg-white"
                style={{ ...navLabel, color: BLACK, backgroundColor: ACID, border: `1px solid ${onDarkPlate ? ACID : INK}` }}
                aria-current={pathname === MAKE_LINK.href ? 'page' : undefined}
              >
                {text.links[MAKE_LINK.key]}
                <EnglishNote href={MAKE_LINK.href} />
              </Link>

              {/* The code and the data, one click from every page */}
              <a
                href={REPO_URL}
                className="inline-flex h-11 w-11 items-center justify-center transition-colors duration-300"
                style={{ color: inkSecondary }}
                onMouseEnter={(e) => (e.currentTarget.style.color = inkPrimary)}
                onMouseLeave={(e) => (e.currentTarget.style.color = inkSecondary)}
                aria-label={text.github}
                title={text.github}
              >
                <GitHubMark />
              </a>

              <LanguageSwitcher className="inline-flex h-11 min-w-11 items-center justify-center" style={{ ...navLabel, color: inkSecondary }} />

              {/* User menu / Sign in */}
              <div className="ml-2 2xl:ml-4">
                <UserMenu dark={onDarkPlate} />
              </div>
            </div>

            {/* Below the full row: the action stays in the bar where it fits (640 px and up), and leads the menu on phones */}
            <div className="flex items-center gap-2 xl:hidden">
            <Link
              href={MAKE_LINK.href}
              className="hidden min-h-[44px] items-center whitespace-nowrap rounded-full px-5 sm:inline-flex"
              style={{ ...navLabel, color: BLACK, backgroundColor: ACID, border: `1px solid ${onDarkPlate ? ACID : INK}` }}
            >
              {text.links[MAKE_LINK.key]}
              <EnglishNote href={MAKE_LINK.href} />
            </Link>
            <LanguageSwitcher className="inline-flex h-11 min-w-11 items-center justify-center" style={{ ...navLabel, color: inkPrimary }} />
            <button
              onClick={() => (isMobileMenuOpen ? closeMenu() : setMenu('open'))}
              className="-mr-2.5 flex h-11 w-11 items-center justify-center"
              aria-label={isMobileMenuOpen ? text.close : text.open}
              aria-expanded={isMobileMenuOpen}
              aria-controls="site-menu"
            >
              <div className="w-6 h-5 relative flex flex-col justify-between">
                {[
                  { transform: isMobileMenuOpen ? 'translateY(8px) rotate(45deg)' : 'none' },
                  { opacity: isMobileMenuOpen ? 0 : 1 },
                  { transform: isMobileMenuOpen ? 'translateY(-8px) rotate(-45deg)' : 'none' },
                ].map((bar, i) => (
                  <span key={i} className="ms-nav-bar h-0.5 w-full origin-left" style={{ backgroundColor: inkPrimary, ...bar }} />
                ))}
              </div>
            </button>
            </div>
          </div>
        </nav>
      </header>

      {/* Mobile Menu */}
      {menu !== 'closed' && <MobileMenu groups={NAV_GROUPS} make={MAKE_LINK} pathname={pathname} onClose={closeMenu} closing={menu === 'closing'} />}
    </>
  );
}
