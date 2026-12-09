/**
 * The Mozilla Fellowship 2027–28 application, Track I (Embedded Fellow) with
 * LAS Art Foundation, as content for /observatory/las. Every answer carries
 * the form's word limit; src/data/__tests__/las.test.ts keeps each draft
 * inside it. Numbers that come from the observatory's own data are computed
 * on the page, not typed here.
 */

export const application = {
  programme: 'Mozilla Fellowship 2027–28',
  track: 'Track I, Embedded Fellow',
  host: 'LAS Art Foundation',
  hostPlace: 'Berlin, Germany',
  loiDue: '17 Dec 2026, 11:59 PM Pacific',
  term: { from: '2027-06-01', to: '2028-05-31' },
  status: 'Letter of Intent, draft',
  money: { total: 100_000, stipend: 75_000, project: 25_000 },
} as const;

/** The four layers every entry keeps apart, and the label each item wears. */
export const layers = [
  {
    n: '01',
    name: 'From above',
    shows: 'Open satellite and climate data for the place, with resolution, revisit and uncertainty stated.',
    label: 'Measured by instrument, or model',
    tone: 'solid',
  },
  {
    n: '02',
    name: 'From below',
    shows: 'Mud cells: jars of local soil whose bacteria make a small voltage. A slow, living signal of ground no satellite resolves.',
    label: 'Measured, with who read it and how',
    tone: 'line',
  },
  {
    n: '03',
    name: 'From here',
    shows: 'The season a class or neighbourhood names for itself, and the sign that starts it.',
    label: 'Local knowledge',
    tone: 'acid',
  },
  {
    n: '04',
    name: 'Not seen',
    shows: 'What none of the three could observe in that span, and what people propose to watch.',
    label: 'Open question or speculation',
    tone: 'ghost',
  },
] as const;

/** The hard questions LAS's call names, and what the observatory answers with. */
export const lasQuestions = [
  {
    asks: 'How to represent absence and uncertainty',
    answer: 'A "Not seen" layer in every entry, a stated range on every number, and a dark panel in the hall for a season nobody read.',
    where: 'Entries, the hall',
  },
  {
    asks: 'How to tell data from interpretation, situated knowledge and speculation',
    answer: 'Four labels on every item. MESSAI already labels every value as measured, literature, design or assumed.',
    where: 'Every chip, every note',
  },
  {
    asks: 'How contributions are reviewed',
    answer: 'Anyone can annotate or dispute any datum, by kind. Changes keep their history. Review rules written with LAS and published.',
    where: 'Notes, sources',
  },
  {
    asks: 'How the space is governed and sustained',
    answer: 'Open data, code and drawings; a written plan, agreed in the year, for who holds the almanac after it.',
    where: 'Blueprint, Q4',
  },
] as const;

export interface Milestone {
  q: string;
  from: string;
  to: string;
  title: string;
  items: string[];
  /** Dated events inside the quarter. */
  marks?: { day: string; label: string }[];
}

/** Quarterly from June 2027. A starting plan, refined with LAS in the first weeks. */
export const milestones: Milestone[] = [
  {
    q: 'Q1',
    from: '2027-06-01',
    to: '2027-08-31',
    title: 'Begin the turn',
    items: [
      'Scope agreed with LAS',
      'Labels and review rules, version 1',
      'First twelve mud cells in one Berlin place',
      'Entries begin: one per microseason, from above, from below, from here',
    ],
  },
  {
    q: 'Q2',
    from: '2027-09-01',
    to: '2027-11-30',
    title: 'Open it to people',
    items: [
      'Shared, reviewed notes on any datum',
      'First classes and neighbours name their seasons',
      'Review rules published',
      'Shown at MozFest',
    ],
    marks: [{ day: '2027-10-15', label: 'MozFest' }],
  },
  {
    q: 'Q3',
    from: '2027-12-01',
    to: '2028-02-29',
    title: 'Make it physical',
    items: [
      'Six hanging panels built and lit',
      'Public workshop with LAS',
      'A second place starts its own 72',
    ],
  },
  {
    q: 'Q4',
    from: '2028-03-01',
    to: '2028-05-31',
    title: 'Close the almanac',
    items: [
      'The first full almanac: 72 entries for one place',
      'The hall shown with LAS, if agreed',
      'Open blueprint, data and code',
      'A written plan for who holds it next',
    ],
  },
];

export interface Answer {
  id: string;
  section: string;
  question: string;
  /** The form's limit, in words. */
  limit: number;
  /** The draft answer; paragraphs separated by blank lines. */
  draft: string;
}

export const answers: Answer[] = [
  {
    id: 'host',
    section: 'Section 2',
    question: 'Why this host organization?',
    limit: 100,
    draft:
      'LAS asks how a shared observatory should show uncertainty, separate data from interpretation, and review what people contribute. I have built that for one field: MESSAI, an open record of 214,682 measurements, each carrying its source, unit, uncertainty and basis. Microseasons turns the method toward the planet. A working prototype already sets two satellites, a climate model, soil maps and citizen records beside what none of them saw. With LAS it becomes a hall people walk through: 72 living panels, where scientists, artists and classrooms argue over who gets to say what season it is.',
  },
  {
    id: 'title',
    section: 'Section 3',
    question: 'Title',
    limit: 10,
    draft: 'Microseasons: who gets to say what season it is?',
  },
  {
    id: 'summary',
    section: 'Section 3',
    question: 'Project summary',
    limit: 200,
    draft: `Satellites, sensors and models decide what counts as observed on Earth. Soil life, small species and local knowledge rarely appear. Microseasons is a planetary observatory organised by time, not by map. Its unit is one of the 72 microseasons of the old Japanese almanac: about five days in one place, each named for something a person can notice.

Every entry keeps four layers apart: from above (satellites and models, with their gaps stated), from below (mud cells, jars of local soil whose bacteria make a small voltage), from here (the season a class or neighbourhood names), and not seen. Each item is labelled as data, interpretation, local knowledge or speculation, and anyone can dispute it.

A working prototype on real open data for Berlin, Leipzig and Kyoto already shows the gap: NASA's vegetation product saw the Berlin field in 20 of 72 microseasons. It reads each place at three scales and across decades of the same five days.

The fellowship is one full turn of the 72 with LAS: the first complete almanac for one place, a hall of living panels people walk through, and an open blueprint any school or museum can copy.`,
  },
  {
    id: 'oneliner',
    section: 'Section 3',
    question: 'One-liner',
    limit: 30,
    draft:
      'A satellite saw this Berlin field in 20 of 72 microseasons. Microseasons is an observatory that shows the other 52, and who could fill them.',
  },
  {
    id: 'users',
    section: 'Section 3',
    question: 'Target users',
    limit: 50,
    draft:
      "LAS's public and its community of artists, scientists and ecologists in Berlin. Classes and neighbourhood groups who keep a mud cell and name their own seasons. Earth-observation and soil scientists who want ground notes beside their data. Later, museums, schools and towns that keep their own 72.",
  },
  {
    id: 'traction',
    section: 'Section 3',
    question: 'Traction to date',
    limit: 50,
    draft:
      'MESSAI: 19,415 papers and 214,682 traced measurements live; nine open packages. Microseasons: a working observatory on real open data for three cities, a full drawing set and a classroom guide. Scientists engaged through a research visit and shared review pages. Nothing built or measured yet.',
  },
  {
    id: 'impact',
    section: 'Section 3',
    question: 'Project impact',
    limit: 150,
    draft: `Observing the planet stops meaning only "from above". Institutions learn to show ground signals and local knowledge beside satellite layers, each labelled as what it is, instead of one confident map.

Absence becomes visible. Every entry states what no instrument saw: 52 of 72 microseasons in Berlin, for one satellite product. Showing gaps becomes normal practice in environmental interfaces, and people see where their own noticing counts.

The method spreads. The four labels, the review rules and the hall's drawings are open. A school, museum or town can keep its own 72 and compare it with others, so a network of almanacs grows from one place.`,
  },
  {
    id: 'disruption',
    section: 'Section 3',
    question: 'Disruption',
    limit: 50,
    draft:
      'The assumption that the best view of the Earth is the highest one. Environmental dashboards show every number with the same confidence and hide what they missed. Microseasons sets the satellite beside the soil and the neighbour, labels each, and shows the gaps.',
  },
  {
    id: 'milestones',
    section: 'Section 3',
    question: 'Milestones',
    limit: 150,
    draft: `Q1, Jun–Aug 2027: scope agreed with LAS; labels and review rules, version 1; twelve mud cells in one Berlin place; entries begin, one per microseason.

Q2, Sep–Nov 2027: shared, reviewed notes open to the public; first classes and neighbours name their seasons; review rules published; shown at MozFest.

Q3, Dec 2027–Feb 2028: six hanging panels built and lit; a public workshop with LAS; a second place starts its own 72.

Q4, Mar–May 2028: the first full almanac, 72 entries for one place; the hall shown with LAS, if agreed; open blueprint, data and code; a written plan for who holds it next.`,
  },
  {
    id: 'benefit',
    section: 'Section 3',
    question: 'Public benefit',
    limit: 150,
    draft: `Everything is open: data, code, drawings, review rules and the classroom guide.

People who are observed by environmental systems get a way to add to them and to question them. Their contribution is labelled and kept, not averaged away.

Schools get a hands-on science project, a jar of their own soil, that feeds a real public record. Researchers get ground notes and soil signals placed exactly beside satellite data, with uncertainty stated. Visitors to LAS meet a year they can walk through, and leave with something to watch for in their own street.`,
  },
];

export const outputs = [
  { kind: 'Creative or artistic work', what: 'The hall: 72 hanging panels of algae and mud' },
  { kind: 'Technology platform or tool', what: 'The observatory interface' },
  { kind: 'Dataset', what: '72 open entries, every item labelled by kind' },
  { kind: 'Educational resource', what: 'The classroom guide and mud-cell kit' },
  { kind: 'Community organizing tool', what: 'Annotation and review by kind' },
] as const;

/** Words as a form counts them: runs of non-space characters. */
export const words = (s: string): number => s.trim().split(/\s+/).filter(Boolean).length;
