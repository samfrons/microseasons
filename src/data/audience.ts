/**
 * Why Microseasons exists, who it is for, who owns it and what comes next,
 * in a few plain sentences. The homepage shows the short form; About shows
 * the same people at more length. No funder or host is named here: the
 * application built on this lives at /las, and so do the named partners and
 * places of the plan (they are aims, not agreements, so they stay off these pages).
 */

export const why =
  'Most of what we are told about the seasons now arrives from far away: a satellite pass, a weather model, a forecast on a phone. These are remarkable instruments, and they miss almost everything small: the soil, the first frost on one field, what a neighbour has watched for thirty years. Microseasons puts that near knowledge on the same page as the far kind, and gives the people who hold it the means to measure it, publish it and be credited for it.';

/** Who keeps the almanac, and what each gets from it. */
export const keepers: [who: string, what: string][] = [
  [
    'Citizens and schools',
    'Name the seasons of your own street and measure the ground under it. Your words stay yours, and your readings count as science.',
  ],
  [
    'Ecologists and naturalists',
    'Set what you see in the field beside the satellite record of the same five days, and mark what the satellite could not see.',
  ],
  [
    'Scientists',
    'Readings from school grounds, gardens and river banks no laboratory would reach, each with the conditions that make it comparable.',
  ],
  [
    'Artists and museums',
    'A living instrument and an open dataset to make work from, and the drawings to build a calendar of your own.',
  ],
  [
    'Engineers and industry',
    'Open drawings, an open record of what these cells have really done, and field results from conditions a test bench cannot copy.',
  ],
];

export const together =
  'A pupil with a jar of mud, a soil scientist and an engineer rarely read the same page. Here they do, and each can see what the others added and how far to trust it.';

/** An aim, not a description of today: the season-writing tool still calls a hosted model. */
export const owned = {
  title: 'Open, and owned where it is kept.',
  body: 'The data, the drawings, the lessons and the models are open, and each place owns the almanac it keeps. The aim is for all of it to run on a school’s or a museum’s own computer, so that no community has to rent its understanding of its own ground from a closed AI company.',
};

/** What comes next, in order. Aims, not agreements. */
export const comingUp: [when: string, what: string][] = [
  ['2027–28', 'A first classroom pilot: a few schools build cells from their own mud and send the first measured readings.'],
  ['Then', 'Mud cells taught in schools as a standing programme, not a one-off project.'],
  ['Then', 'A European research proposal to carry the almanac to more places.'],
  ['Then', 'Residencies inside working science and media art.'],
];
