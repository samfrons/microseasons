/**
 * The Mozilla Fellowship 2027–28 application, Track I (Embedded Fellow) with
 * LAS Art Foundation, as content for /las. Every answer carries
 * the form's word limit; src/data/__tests__/las.test.ts keeps each draft
 * inside it. Numbers that come from the observatory's own data are computed
 * on the page, not typed here.
 *
 * The call (Mozilla's 2027/2028 Fellowship RFP) names who the observatory is
 * for: "scientists, artists, ecologists, and citizens". `serves` answers that
 * group by group. Its Section 4 asks "What's next?" and "Who would need to
 * say yes?"; `nextDoors` and the `next` answer are that reply.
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

/**
 * The call itself, quoted as Mozilla published it (2027/2028 Fellowship RFP,
 * Track I, the challenge set by LAS Art Foundation).
 */
export const call = {
  source: 'Mozilla Foundation, Fellowships 2027–2028: Imagining a Future Worth Building',
  url: 'https://www.mozillafoundation.org/en/what-we-do/grantmaking/fellowship/2027-call-for-applications/',
  problem:
    'We increasingly understand and govern the planet through satellites, sensors, and models. These systems don’t just describe the Earth, they shape what becomes visible, measurable, valuable, and actionable. What gets left out, from smaller species to situated knowledge, remains largely invisible to decision-makers.',
  dates: [
    ['Letter of Intent', '17 Dec 2026'],
    ['Invited to full application', '16 Feb 2027'],
    ['Full application', '12 Mar 2027'],
    ['Decision', '30 Apr 2027'],
    ['Fellowship begins', '1 Jun 2027'],
  ],
} as const;

/**
 * The RFP in short, for readers who have not opened it: who is asking, on
 * which track, through which host, and what it says will not fit. Paraphrased
 * from Mozilla's 2027/2028 Fellowship RFP and call page (read 11 Dec 2026);
 * quotes are marked as quotes.
 */
export const rfp = {
  url: 'https://assets.mofoprod.net/network/documents/PUBLIC_2027_2028_Fellowship_RFP-3.pdf',
  lead:
    'Mozilla Foundation will fund ten Fellows for 2027–28, each for 12 months from 1 June 2027. It looks for builders working on technology that is “too early, too unexpected, or too ambitious for anyone else to fund”, and asks of every project who it serves and who controls it.',
  parts: [
    {
      label: 'The programme',
      title: 'Mozilla Fellowships 2027–28',
      body: 'Ten Fellows across two tracks, up to $125,000 each. Fellows join a cohort and a network of over 200 past Fellows. The Letter of Intent is the main review; a few applicants are invited to a full application.',
    },
    {
      label: 'The track',
      title: 'Track I, Embedded Fellow',
      body: 'A mid-career Fellow takes on a challenge a civil-society host has already named. The Letter of Intent proposes a project; it is refined with the host in the first weeks. The host gives mentorship and a community. Mozilla gives $75,000 stipend and $25,000 for the project.',
    },
    {
      label: 'The host',
      title: 'LAS Art Foundation, Berlin',
      body: 'A Berlin foundation that commissions and presents work where art, science and technology meet. Its challenge for this call is an experimental planetary observatory, quoted below clause by clause.',
    },
  ],
  notFit: [
    'Work that makes an extractive system run more smoothly without asking who it serves',
    'Work designed about a community rather than with it',
    'A technology looking for a problem',
    'An idea with no path to a working prototype within the 12 months',
    'Wanting the funding without taking part in the cohort',
  ],
} as const;

/**
 * The brief, clause by clause: what the call asks for (its own words), what
 * the prototype does today, and what the fellowship year adds.
 */
export const brief = [
  {
    asks: 'bring open satellite and environmental data into an interface',
    today: 'A working observatory on open data for Berlin, Leipzig, Kyoto and a closed mine site at Marl: two satellites, a weather model, soil maps, station records and citizen sightings.',
    year: 'The first complete almanac: 72 entries for one place, kept through a full year.',
  },
  {
    asks: 'reveals the scales, resolutions, assumptions, and uncertainties of different sensing systems',
    today: 'Every source states its footprint, how often it looks and what it cannot show. Each modelled voltage is shown with the range it could fall in.',
    year: 'Mud cells add a measured signal from the ground, each reading with who took it and how.',
  },
  {
    asks: 'allowing scientists, artists, ecologists, and citizens to annotate datasets',
    today: 'A reader can attach a note to any measurement, model value or picture. Notes are kept in that reader’s browser only.',
    year: 'Notes become shared, signed and open to review, and are never merged with instrument data.',
  },
  {
    asks: 'identify blind spots',
    today: 'Every entry has a “Not seen” layer, and the page counts the microseasons in which each satellite got no usable look.',
    year: 'The hall shows it in the room: a season nobody read stays dark.',
  },
  {
    asks: 'contribute alternative questions, and propose what might be worth observing differently',
    today: 'A reader can name a season of their own or propose something to watch, again in their own browser.',
    year: 'Classes and neighbours name their seasons in public, and proposals are reviewed in the open.',
  },
] as const;

/** Mozilla's questions about the project ("How we decide"), and the short answer to each. */
export const judged = [
  {
    asks: 'Is it early?',
    answer: 'Satellite dashboards and citizen science both exist. Setting them in one record, with every item labelled by kind and the gaps shown, is still unsettled ground.',
    where: '#concept',
  },
  {
    asks: 'Who is it for?',
    answer: 'The four groups the call names, each of whom adds to the record and takes something from it.',
    where: '#serves',
  },
  {
    asks: 'Can you build it?',
    answer: 'The observatory already runs on real open data, with a full drawing set and a classroom guide. The year has one clear finish: 72 entries for one place.',
    where: '#evidence',
  },
  {
    asks: 'Who holds the power?',
    answer: 'Each place owns its almanac. During the year, anyone can dispute any item, the review rules are published, and a written plan names who holds it afterwards.',
    where: '#next',
  },
] as const;

/** The three tests Mozilla applies to every bet it makes. */
export const bets = [
  { name: 'Agency', asks: 'Does it put people in control?', answer: 'People who are observed by environmental systems can add to the record and dispute it.' },
  { name: 'Commons', asks: 'Does it cultivate open infrastructure?', answer: 'Data, code, drawings, models, lessons and review rules are all open.' },
  { name: 'Economic conditions', asks: 'Can it change how markets work?', answer: 'A school can keep its almanac on its own computer: no licence, no subscription, no closed AI provider.' },
] as const;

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

/**
 * The hard questions LAS's call names, what the observatory answers with, and
 * where on the live site a reviewer can see each answer working.
 */
export const lasQuestions = [
  {
    asks: 'How to represent absence and uncertainty',
    answer: 'A "Not seen" column in every entry, a count of the microseasons each satellite missed, a 5 to 95% range on every modelled number, and a dark panel in the hall for a season nobody read.',
    links: [
      { label: 'Not seen, live', href: '/observatory#entry' },
      { label: 'What satellites missed', href: '#evidence' },
      { label: 'How the ranges are made', href: '/methodology#ranges' },
    ],
  },
  {
    asks: 'How to tell data from interpretation, situated knowledge and speculation',
    answer: 'A label on every item and every note: measured, model, witnessed, interpretation, local knowledge or speculation. The four columns are never mixed. MESSAI already labels every value as measured, literature, design or assumed.',
    links: [
      { label: 'The labels, live', href: '/observatory#thesis' },
      { label: 'Every source and its kind', href: '/methodology#sources' },
    ],
  },
  {
    asks: 'How contributions are reviewed',
    answer: 'Notes are signed and added, never edited away. Each moves from unreviewed to peer-checked, and a name or proposal can be ratified by the people who keep the place. A measurement is never put to a vote, and a note never changes the number it is about.',
    links: [
      { label: 'Three example notes', href: '/observatory#review' },
      { label: 'Who may change what', href: '/methodology#review' },
    ],
  },
  {
    asks: 'How the space is governed and sustained',
    answer: 'Each place owns its almanac and can run it on its own machines: the data, code, drawings and models are all open, and any park or watershed can copy it. Local keepers check notes and run the naming; a written plan, agreed in the year, names who holds it afterwards.',
    links: [
      { label: 'The proposed rules', href: '/methodology#review' },
      { label: 'Code and data', href: 'https://github.com/samfrons/microseasons' },
    ],
  },
] as const;

/**
 * Who the observatory is for: the four groups LAS's call names. Each one adds
 * to the record and takes something away from it; nobody is only a source.
 */
export const serves = [
  {
    who: 'Citizens',
    detail: 'School classes, neighbours, allotment and park groups',
    brings: 'The season they name, the sign that starts it, and readings from a jar of their own soil.',
    gets: 'A public record that keeps their words as theirs, and a way to question any number in it.',
  },
  {
    who: 'Ecologists',
    detail: 'Field workers, conservation groups, naturalists',
    brings: 'What they see on the ground that no satellite resolves: small species, soil life, a late flowering.',
    gets: 'Their field notes set beside the satellite record of the same five days, with its gaps marked.',
  },
  {
    who: 'Scientists',
    detail: 'Earth-observation, soil and electrochemistry researchers, in institutes and in industry',
    brings: 'Instruments, methods and review: a plain account of what a reading can and cannot show.',
    gets: 'Ground signals from places no lab would study, each with its conditions and its uncertainty.',
  },
  {
    who: 'Artists',
    detail: 'The artists LAS commissions and the public it shows their work to',
    brings: 'Ways to make absence and uncertainty into something a person can stand in front of.',
    gets: 'A living instrument, an open dataset and a full drawing set to make work from.',
  },
] as const;

/**
 * Who holds it. A commitment for the fellowship year, not a description of
 * today: the season-writing tool on this site still calls a hosted model.
 */
export const ownership = {
  title: 'Owned where it is kept.',
  body: 'An almanac belongs to the place that keeps it. Its data, its drawings and its models are open, and small enough to run on a school’s or a museum’s own computer. Where a language model helps to draft or translate an entry, it will be an open one the keepers run themselves. No community should have to rent its understanding of its own ground from a closed AI company.',
} as const;

/** After the fellowship: the next doors, and who would have to say yes. */
export const nextDoors = [
  {
    kind: 'Schools',
    door: 'Mud cells on the timetable',
    what: 'Microbial electrochemistry taught as a standing school programme, not a one-off project: first with electrobiotechnology researchers in Leipzig, then with other programmes that join science, art and place.',
    yes: 'The Leipzig researchers, teachers and head teachers, then a school authority',
    when: 'From 2027–28',
  },
  {
    kind: 'Research funding',
    door: 'A Horizon Europe proposal',
    what: 'A consortium proposal to carry the almanac to more places and to test mud cells as a shared, low-cost ground signal.',
    yes: 'LAS, a research institute and a school network as partners, then the Commission’s reviewers',
    when: 'Submitted in 2027',
  },
  {
    kind: 'Inside the science',
    door: 'Artist in residence at a Max Planck institute',
    what: 'A season of work inside a lab that studies soil, microbes or the Earth from orbit, so the almanac is built with the people whose instruments it questions.',
    yes: 'An institute director or department head',
    when: '2028',
  },
  {
    kind: 'Media art',
    door: 'A European Media Art Platform residency, ideally at Ars Electronica',
    what: 'Two months of production with a host institution, to make the next version of the hall and show it to a European public.',
    yes: 'A host institution and the platform’s jury',
    when: 'Applied for in 2027',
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
      'First twelve mud cells at Berlin sites, read into “From below”, with calibration and every failure logged in the open',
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
      'The season-writing tool runs on an open model, on a school’s own computer',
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
    draft: `Satellites, sensors and models decide what counts as observed on Earth. Soil life, small species and local knowledge rarely appear. Microseasons is a planetary observatory organised by time, not by map. Its unit is one of the 72 microseasons of the old Japanese almanac: about five days, each named for something a person can notice. Each place rewrites the borrowed names.

Every entry is built to keep four layers apart: from above (satellites and models, with their gaps stated), from below (mud cells, jars of local soil whose bacteria make a small voltage), from here (the season a class or neighbourhood names), and not seen. Each item is labelled as data, interpretation, local knowledge or speculation, and anyone can dispute it.

Layer one already runs on open data for Berlin, Leipzig and Kyoto: NASA's vegetation product saw the Berlin field in 20 of 72 microseasons. The prototype reads each place at three scales and across decades of the same five days.

The fellowship is one full turn of the 72 with LAS: the first complete almanac for one place, a hall of living panels people walk through, and open drawings, data and models any school or museum can run itself.`,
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
      "The four groups LAS names. Citizens: classes and neighbours who keep a mud cell and name their own seasons. Ecologists: field workers recording what satellites miss. Scientists: soil and Earth-observation researchers who want ground notes beside their data. Artists: LAS's community, giving the gaps a form people can walk through.",
  },
  {
    id: 'traction',
    section: 'Section 3',
    question: 'Traction to date',
    limit: 50,
    draft:
      'MESSAI: 19,415 papers and 214,682 traced measurements live; nine open packages. Microseasons: a working observatory on real open data for three cities, a full drawing set and a classroom guide. Scientists engaged through a research visit and shared review pages. No mud cell or panel is built yet.',
  },
  {
    id: 'impact',
    section: 'Section 3',
    question: 'Project impact',
    limit: 150,
    draft: `Observing the planet stops meaning only "from above". Institutions learn to show ground signals and local knowledge beside satellite layers, each labelled as what it is, instead of one confident map.

Absence becomes visible. Every entry states what no instrument saw: 52 of 72 microseasons in Berlin, for one satellite product. Showing gaps becomes normal practice in environmental interfaces, and people see where their own noticing counts.

The method spreads. The four labels, the review rules and the hall's drawings are open. A school, museum or town can keep its own 72 and compare it with others, so a network of almanacs grows from one place.

Ownership moves. A place's almanac, and the open models that read it, sit with the people who keep it, on their own machines, not with a satellite operator or a closed AI company.`,
  },
  {
    id: 'disruption',
    section: 'Section 3',
    question: 'Disruption',
    limit: 50,
    draft:
      'Makers of environmental dashboards, and the agencies that buy them. Their maps show every number with the same confidence and hide what they missed. Microseasons sets the satellite beside the soil and the neighbour, labels each, and makes publishing the gaps the norm.',
  },
  {
    id: 'milestones',
    section: 'Section 3',
    question: 'Milestones',
    limit: 150,
    draft: `Q1, Jun–Aug 2027: scope agreed with LAS; labels and review rules, version 1; twelve mud cells in one Berlin place; entries begin, one per microseason.

Q2, Sep–Nov 2027: shared, reviewed notes open to the public; first classes and neighbours name their seasons; review rules published; shown at MozFest.

Q3, Dec 2027–Feb 2028: six hanging panels built and lit; a public workshop with LAS; a second place starts its own 72; the season-writing tool runs on an open model, on a school's own computer.

Q4, Mar–May 2028: the first full almanac, 72 entries for one place; the hall shown with LAS, if agreed; open blueprint, data and code; a written plan for who holds it next.`,
  },
  {
    id: 'benefit',
    section: 'Section 3',
    question: 'Public benefit',
    limit: 150,
    draft: `Everything is open: data, code, drawings, review rules and the classroom guide.

Each place owns its almanac. The models behind it are small and open, built to run on a school's or a museum's own computer, so no community has to rent its understanding of its own ground from a closed AI company.

People who are observed by environmental systems get a way to add to them and to question them. Their contribution is labelled and kept, not averaged away.

Schools get a hands-on science project, a jar of their own soil, that feeds a real public record. Researchers get ground notes and soil signals placed exactly beside satellite data, with uncertainty stated. Visitors to LAS meet a year they can walk through, and leave with something to watch for in their own street.`,
  },
  {
    id: 'next',
    section: 'Section 4',
    question: 'What’s next?',
    limit: 150,
    draft: `Three doors, each needing a named yes.

Schools. Mud cells become a standing programme, not a one-off project: first with electrobiotechnology researchers in Leipzig, then with other programmes that join science, art and place. Teachers, head teachers and a school authority say yes.

Research. A Horizon Europe proposal in 2027, with LAS, a research institute and a school network, to carry the almanac to more places. A residency at a Max Planck institute, to build it inside the science it questions. A consortium lead and an institute director say yes.

Culture. A European Media Art Platform residency, ideally at Ars Electronica, to make the next version of the hall. A host and its jury say yes.

Beneath all three: each place owns its almanac and runs it on open models, on its own machines, so none depends on a closed AI company.`,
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
