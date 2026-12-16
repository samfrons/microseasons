/**
 * The site's menu, in one place: four groups and one action. The header shows
 * the groups with their pages in a small list under each; the phone menu and
 * the footer show the same groups written out. The order follows what a
 * first-time visitor needs: the calendar, the records behind it, the object
 * it could become, who is behind it, and how to make their own.
 */
import { REPO_URL } from '@/data/status';

export interface NavChild {
  href: string;
  label: string;
}

export interface NavGroup {
  href: string;
  label: string;
  /** Pages that belong to this group. The first is the group's own page. */
  children: NavChild[];
}

export const CONTACT_EMAIL = 'contact@microseasons.xyz';

export const NAV_GROUPS: NavGroup[] = [
  {
    href: '/calendar',
    label: 'The calendar',
    children: [
      { href: '/calendar', label: 'Berlin’s 72 seasons' },
      { href: '/calendar?reading=japan', label: 'Traditional Japanese calendar' },
    ],
  },
  {
    href: '/observatory',
    label: 'Observatory',
    children: [
      { href: '/observatory', label: 'Explore the records' },
      { href: '/methodology', label: 'Sources and methods' },
    ],
  },
  {
    href: '/installation',
    label: 'Living installation',
    children: [
      { href: '/installation', label: 'The installation' },
      { href: '/standing-calendar', label: 'Standing version' },
      { href: '/installation#study', label: 'Engineering study' },
      { href: '/installation#versions', label: 'Earlier designs' },
    ],
  },
  {
    href: '/about',
    label: 'About',
    children: [
      { href: '/about', label: 'The project' },
      { href: '/overview', label: 'Overview of every part' },
      { href: '/living-rhythms', label: 'A world out of sync' },
      { href: '/loop', label: 'The Microseasons cycle' },
      { href: '/classroom', label: 'Classroom programme' },
      { href: REPO_URL, label: 'Open source' },
      { href: `mailto:${CONTACT_EMAIL}`, label: 'Contact' },
    ],
  },
];

/** The one action the menu singles out. */
export const MAKE_LINK = { href: '/generate', label: 'Make my calendar' };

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
