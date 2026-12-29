/** The words round every page: the menu, the account control and the footer. */
export const chrome = {
  meta: {
    title: 'Microseasons | An open calendar of living ground',
    description:
      'An open blueprint for a calendar a community writes about its own ground: local microseasons, living mud cells read once per season, and every reading shared in an open scientific record.',
  },
  menu: {
    /** Labels of the pages in the menu, by the `key` in Navigation/links.ts. */
    links: {
      calendar: 'The calendar',
      berlin: 'Berlin’s 72 seasons',
      japan: 'Traditional Japanese calendar',
      observatory: 'Observatory',
      records: 'Explore the records',
      methodology: 'Sources and methods',
      living: 'Living installation',
      installation: 'The installation',
      standing: 'Standing version',
      study: 'Engineering study',
      versions: 'Earlier designs',
      about: 'About',
      project: 'The project',
      overview: 'Overview of every part',
      rhythms: 'A world out of sync',
      loop: 'The Microseasons cycle',
      classroom: 'Classroom programme',
      source: 'Open source',
      contact: 'Contact',
      make: 'Make my calendar',
    },
    /** Follows a link that leads from a translated page to an English one. Never shown on English pages. */
    inEnglish: '',
    site: 'Site',
    siteMenu: 'Site menu',
    pagesOf: '{group}: pages',
    open: 'Open menu',
    close: 'Close menu',
    github: 'Code and data on GitHub',
    language: 'Language',
    signIn: 'Sign in',
    signOut: 'Sign out',
    account: 'Account',
    accountFor: 'Account menu for {email}',
    myCalendars: 'My calendars',
    makeCalendar: 'Make a calendar',
  },
  footer: {
    line: 'An open almanac of living ground, written by the places that keep it.',
    nav: 'Footer',
    /** The hover note on the plate credit in the footer. */
    plateCredit: '{title}. Anna Atkins, cyanotype, ca. 1853. The Metropolitan Museum of Art, public domain.',
    thisSite: 'This site',
    classroom: 'Classroom',
    lessons: 'Lessons',
    pilot: 'Pilot it with your class',
    status: 'Status',
    working: 'Working now',
    workingWhat: 'the Observatory and the Berlin calendar.',
    design: 'Designed, not built',
    designWhat: 'the installation and the mud cells.',
    github: 'Open source on GitHub',
    platesBefore: 'Plates: Anna Atkins, cyanotypes, 1843–54, from',
    platesAfter: 'and her plant studies. The Metropolitan Museum of Art, Open Access, public domain.',
    platesLink: 'Records at metmuseum.org',
  },
};

export type Chrome = typeof chrome;
