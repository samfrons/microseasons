/**
 * The site's menu, in one place: four groups and one action. The header shows
 * the groups with their pages in a small list under each; the phone menu and
 * the footer show the same groups written out. The order follows what a
 * first-time visitor needs: the calendar, the records behind it, the object
 * it could become, who is behind it, and how to make their own.
 */
import { REPO_URL } from '@/data/status';
import type { Chrome } from '@/i18n/locales/en/chrome';

/** Which label a link carries; the labels are in src/i18n/locales/<language>/chrome.ts. */
export type LinkKey = keyof Chrome['menu']['links'];

export interface NavChild {
  href: string;
  key: LinkKey;
}

export interface NavGroup {
  href: string;
  key: LinkKey;
  /** Pages that belong to this group. The first is the group's own page. */
  children: NavChild[];
}

export const CONTACT_EMAIL = 'contact@microseasons.xyz';

export const NAV_GROUPS: NavGroup[] = [
  {
    href: '/calendar',
    key: 'calendar',
    children: [
      { href: '/calendar', key: 'berlin' },
      { href: '/calendar?reading=japan', key: 'japan' },
    ],
  },
  {
    href: '/observatory',
    key: 'observatory',
    children: [
      { href: '/observatory', key: 'records' },
      { href: '/methodology', key: 'methodology' },
    ],
  },
  {
    href: '/installation',
    key: 'living',
    children: [
      { href: '/installation', key: 'installation' },
      { href: '/standing-calendar', key: 'standing' },
      { href: '/installation#study', key: 'study' },
      { href: '/installation#versions', key: 'versions' },
    ],
  },
  {
    href: '/about',
    key: 'about',
    children: [
      { href: '/about', key: 'project' },
      { href: '/overview', key: 'overview' },
      { href: '/living-rhythms', key: 'rhythms' },
      { href: '/loop', key: 'loop' },
      { href: '/classroom', key: 'classroom' },
      { href: REPO_URL, key: 'source' },
      { href: `mailto:${CONTACT_EMAIL}`, key: 'contact' },
    ],
  },
];

/** The one action the menu singles out. */
export const MAKE_LINK: NavChild = { href: '/generate', key: 'make' };

const pathOf = (href: string) => href.split(/[?#]/)[0];
const isPage = (href: string) => href.startsWith('/');

/** True when the page being read belongs to this group. */
export function groupHolds(group: NavGroup, pathname: string): boolean {
  return group.children.some((c) => {
    if (!isPage(c.href)) return false;
    const p = pathOf(c.href);
    return pathname === p || pathname.startsWith(`${p}/`);
  });
}

/** True for links that leave the site (or open the mail program). */
export const isOutside = (href: string) => !isPage(href);
