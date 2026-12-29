/**
 * The About page, in English. Lists keep the order the page draws them in.
 * Where a sentence holds a link, it is split into the words before, the
 * link's own words and the words after.
 */
import { comingUp, keepers, owned, together, why } from '@/data/audience';

export const about = {
  meta: {
    title: 'About | Microseasons',
    description:
      'An open blueprint for a calendar a community writes about its own ground: local microseasons, living mud cells read once per season, and every reading shared in an open scientific record.',
  },
  hero: {
    plate: 'Pl. 1 — Himanthalia lorea, Anna Atkins, cyanotype, ca. 1853',
    status: 'About Microseasons · observatory working · installation designed, not built · classroom pilot 2027–28',
    title: 'An almanac of living ground',
    lead: 'A calendar a community writes about its own ground: named by the people who live there, read from living mud, shared in the open.',
    read: 'Read the Berlin calendar',
    who: 'Who is behind it',
  },
  who: {
    kicker: 'Who is behind it',
    title: 'One person’s first draft, made in the open.',
    intro:
      'The Berlin calendar on this site was written by one person, from a year of weather data, satellite pictures and wildlife sightings at Tempelhofer Feld. It is a first draft of a local calendar, not a claim about what happens every year.',
    madeBy: 'Microseasons is made by',
    bio: ', a designer and product lead in Berlin, trained in industrial design at New York University and in sustainability in the urban environment at the City University of New York. The final project there was on microbial fuel cells, the mud-powered cells the installation is designed around. Other work includes MESSAI, a research platform for those cells, a monitoring tool for insect biodiversity, and Storytime Maps, a family of stories told on maps.',
    repo: ['Everything it rests on is in', 'one open repository', ', and the', 'sources and methods', 'page says where each figure comes from and how far to trust it.'],
    write: ['Questions, corrections, or a place you would like a calendar for: write to', '. You can also', 'make a calendar for your own town', '.'],
  },
  with: {
    kicker: 'With, not about',
    title: 'A calendar written with a place, not about it.',
    intro: 'The draft rests on records other people shared online. That is a starting point, not the almanac.',
    body: 'The next year is for writing the rest with the people the records come from: those who use and look after Tempelhofer Feld, urban ecologists, the naturalists who post their sightings, and visitors to public workshops.',
    foldTitle: 'Who decides, and how names are credited',
    foldNote: 'The rules are agreed together and published.',
    rules: [
      'Together they decide how a season is named, how a note is checked, and who may change what. Their names sit beside the draft, never silently over it, and the rules they agree are published for any other place to copy. The proposed starting rules are on the',
      'methodology page',
      '.',
    ],
  },
  ledger: {
    kicker: 'Where it stands',
    title: 'Built, drawn, next.',
    intro: 'What exists today, what is only on paper, and what the next school year is for.',
    live: 'Live',
    drawn: 'Drawn, not built',
    next: 'Next',
    /** [title, one sentence], in the order of the rows on the page. */
    liveItems: [
      ['The Observatory', 'Five places, 72 microseasons each: satellites, a weather model, soil maps and people’s sightings side by side, every item labelled by kind.'],
      ['The Berlin calendar', 'All 72 microseasons named again for Tempelhofer Feld, each resting on that year’s records. A first draft, written by one person.'],
      ['Open source', 'The site, data scripts, models, drawings and lessons, in one public repository on GitHub.'],
      ['Digital twin and drawing set', 'The full 72-panel calendar as an engineering twin: elevations, P&ID sheets, a parameters table.'],
      ['Classroom blueprint', 'Kit, reading record, term plan, lessons and safety, on one page.'],
    ] as [string, string][],
    drawnItems: [['The 72-panel installation', 'Marked concept, not for construction. Every number on the sheets carries its basis.']] as [string, string][],
    nextItems: [
      ['The first measured jars', 'A few jars of mud at Berlin sites, read through the year, with the calibration and every failure published.'],
      ['Classroom pilot, 2027–28', 'A few schools build cells from their own mud and send the first measured readings.'],
      ['A season-writing tool on an open model', 'Today the tool that drafts a place’s 72 seasons calls a hosted commercial model. Next it moves to an open one a school can run itself.'],
    ] as [string, string][],
    moreTitle: 'Four more next steps',
    moreNote: 'Writing with Berlin, the open blueprint, the fellowship application, and beyond the pilot.',
    moreItems: [
      ['Written with Berlin, not about it', 'The naming, the notes and the rules for checking them, worked out with the people who use and look after Tempelhofer Feld, field ecologists, naturalists and workshop visitors.'],
      ['Open blueprint, version 1', 'Revised with the teachers who used it, then published for anyone to build.'],
      ['The fellowship application', 'What a fellowship year would be used for, written for its reviewers, with a path through the working parts of the site.'],
      ['Beyond the pilot', 'Standing school programmes, a European research proposal, and residencies inside working science and media art.'],
    ] as [string, string][],
  },
  year: {
    kicker: 'The year',
    title: 'Seventy-two seasons, laid down like sediment.',
    intro:
      'Japan’s old almanac splits the year into 72 kō of about five days, each named for something you can notice. Here they are as strata, January to December, each as wide as its days. Point at one to read it.',
    foldTitle: 'All 72 Japanese names, in order',
    foldNote: 'Kō 1 to 72, in Japanese and in English.',
  },
  forWhom: {
    kicker: 'Why, and for whom',
    title: 'One almanac, kept by many hands.',
    why,
    keepers: keepers.map(([who, what]) => ({ who, what })),
    together,
    ownedLabel: 'Who owns it',
    owned: { title: owned.title, body: owned.body },
    nextLabel: 'What comes next',
    nextBody: 'Aims, not agreements. The installation and the mud cells are not built, so nothing has been measured by the project yet.',
    stepsTitle: 'The four steps, in order',
    stepsNote: 'A first classroom pilot in 2027–28, then three more.',
    comingUp: comingUp.map(([when, what]) => ({ when, what })),
  },
  commons: {
    kicker: 'Open by design',
    title: 'A commons, not a product.',
    intro: 'The calendar is only worth building if the readings belong to the places that made them, and anyone can check them.',
    principles: [
      ['Written by the people who live there.', 'No central list of seasons. Each class writes its own, in its own words, and owns them.'],
      ['An open record, not a dashboard.', 'Readings join an open record, each with the conditions that make it comparable, published with the code and drawings.'],
      ['A blueprint anyone can build.', 'Parts list, drawings, lessons and the reading record, published together so a school can start without us.'],
      ['Honest about every number.', 'Each value is marked as design, literature, assumed or measured. Today nothing here is measured; the pilot changes that.'],
      [
        'Models a community can run itself.',
        'The models that turn a soil temperature into an expected voltage are open, and small enough to run in a web browser. Where a language model helps, the aim is an open one on a school’s own computer, so no place rents its understanding of its ground from a closed company.',
      ],
    ] as [string, string][],
  },
  school: {
    label: 'The classroom programme · proposed for 2027–28 · nothing has been built in a classroom yet',
    full: 'The full classroom programme',
    lead: 'In 1843 Anna Atkins laid seaweed on paper washed in iron salts and left it in the sun. The light did the drawing. Microseasons asks a class to do something like it with the ground under its school: let living things keep the record of the year, then read it together.',
    p1: 'Each panel of the calendar is a jar of local mud. Bacteria in it make a small electric current, and the current changes with the season: colder mud, slower bacteria. A class builds the cells, names its own microseasons, and reads every cell once each season.',
    p2: 'The readings would go into an open scientific record, so a school in one valley could set its ground beside a school in another, and researchers would get measurements from places no lab would study. Nothing has been built in a classroom yet. The first pilot is planned for 2027–28.',
  },
  how: {
    kicker: 'How it works',
    title: 'Notice, measure, share.',
    moves: [
      { n: 'i.', word: 'Notice', body: 'A class walks its own ground and names the seasons it finds there: first frost on the field, the oak by the gate in leaf. Japan’s 72 kō are the model, not the template.' },
      { n: 'ii.', word: 'Measure', body: 'Each panel is a jar of local mud where bacteria make a small current. Once every microseason the class reads every cell and writes down the same eight facts.' },
      { n: 'iii.', word: 'Share', body: 'Readings would go into an open record kept with this project, each with its conditions, so another school or a scientist could set your ground beside theirs.' },
    ],
    full: 'The steps in full',
  },
  cards: {
    kicker: 'Your microseasons',
    title: 'Japan wrote seventy-two. Your school writes its own.',
    intro: 'A name, the sign that it has begun, and a prediction for the mud. These cards are examples of the worksheet, not a list to copy.',
    foldTitle: 'Three example cards',
    number: 'Microseason {n}',
    school: 'Your school',
    begins: 'begins when',
    predict: 'we predict',
  },
  jar: {
    kicker: 'The living part',
    title: 'What’s in the jar.',
    intro:
      'Bacteria in the mud break down their food and pass electrons to a buried electrode. The electrons travel through a wire and a resistor to an electrode in the water, where oxygen takes them up. The class measures that current. The energy comes from the food in the mud.',
    blueprint: 'Drawn as a blueprint. Blueprints were cyanotypes too: the same iron salts, the same blue.',
    partsTitle: 'The seven numbered parts',
    partsNote: 'Jar, water, cathode, mud, anode, resistor, voltmeter.',
    numbersTitle: 'What one jar can do, in four numbers',
    numbersNote: '≤ 1.1 V per cell, µW – mW of power: enough to measure, not to light the calendar.',
    numbers: [
      ['≤ 1.1 V', 'per cell, ever. Chemistry sets the ceiling; a healthy cell reads about 0.6–0.8 V with no load.'],
      ['µW – mW', 'of power. Enough to measure, not to light the calendar: the panel lights run from a battery or the mains.'],
      ['Days – weeks', 'for the bacteria to settle on the electrode, so classes build before the first season they want to read.'],
      ['30 – 37 °C', 'is where these bacteria work fastest. School mud is colder, so a frost is a fair test.'],
    ] as [string, string][],
    sources: 'From published sediment-cell studies (Reimers 2001, Bond 2002, Logan 2006, Tender 2008). Not yet measured by us.',
    kit: 'The kit and what to expect, in full',
  },
  diptych: {
    aria: 'Two plates by Anna Atkins',
    body: 'Atkins printed every plate by hand and issued the book privately, in parts, over ten years. It was the first book illustrated with photographs.',
  },
  cta: {
    who: 'Teachers, ecologists, scientists, artists, neighbours',
    title: 'Build the first calendar with us.',
    pilot: 'Pilot it with your class',
    lessons: 'Start with the free lessons',
    plate: 'Pl. 6 — Ptilota plumosa, Anna Atkins, cyanotype, ca. 1853',
  },
};

export type AboutText = typeof about;
