/**
 * Where the project stands, said the same way on every page: what runs today
 * and what is only designed. Keep these two lines apart. The software is a
 * working prototype; the installation and the mud cells are not built.
 * No data imports here: the header loads this file on every page.
 */

/** The public repository: code, data files and drawings. */
export const REPO_URL = 'https://github.com/samfrons/microseasons';

export const status = {
  working: {
    label: 'Working now',
    short: 'Working prototype',
    what: 'The Observatory and the Berlin calendar: live software on open satellite, weather, soil and citizen data, with its code and data in the open.',
  },
  design: {
    label: 'Designed, not built',
    short: 'Design study, not built',
    what: 'The installation and the mud cells: an open design study. The first jars of mud are to be built and measured in the fellowship year.',
  },
} as const;
