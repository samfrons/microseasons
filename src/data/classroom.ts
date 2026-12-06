/**
 * /classroom — the classroom edition of the microseasons calendar: a class
 * builds a few mud cells from its own ground, names its own microseasons and
 * reads the cells once per microseason. Content only; the page renders it.
 *
 * The science follows MESSAI's ground truth (docs/science/mes-fundamentals.md
 * in the MESSAI repo) and its school lessons at messai.io/learn/lessons:
 * one cell never exceeds about 1.1 V, open-circuit voltage is not working
 * voltage, a sediment cell gives microwatts to milliwatts, and temperature has
 * an optimum rather than "warmer is better". The tests hold the page to it.
 */

export const classroomStatus =
  'Concept for a 2027–28 pilot. Nothing on this page has been built in a classroom or measured yet; the numbers below come from published sediment-cell studies, not from us.';

export interface Step {
  title: string;
  body: string;
}

export const steps: Step[] = [
  {
    title: 'Name your microseasons',
    body: 'The Japanese calendar splits the year into 72 seasons of about five days, each named for something you can notice. Your class writes its own, from what changes where you are.',
  },
  {
    title: 'Build cells from your own mud',
    body: 'Each panel is a jar of mud from a place nearby, with one electrode buried in it and one in the water above. Bacteria in the mud pass electrons from their food to the buried electrode.',
  },
  {
    title: 'Read them every microseason',
    body: 'On one day in each microseason, the class reads every cell and records the same few facts, so a reading from your school can sit beside one from another.',
  },
  {
    title: 'Share what you measured',
    body: 'Readings go into an open record with MESSAI, the research platform for these systems. Your ground becomes data that scientists can use, and other classes can compare.',
  },
];

export interface LocalSeasonExample {
  name: string;
  signal: string;
  prediction: string;
}

/** Shown as a filled-in example of the worksheet; every class writes its own. */
export const localSeasonExamples: LocalSeasonExample[] = [
  {
    name: 'First frost on the playing field',
    signal: 'White grass before the first lesson',
    prediction: 'Our cells slow down in the cold',
  },
  {
    name: 'The oak by the gate comes into leaf',
    signal: 'Half the buds open',
    prediction: 'The mud warms and the voltage climbs',
  },
  {
    name: 'Swifts back over the roofs',
    signal: 'Three or more seen at break',
    prediction: 'No change: the birds don’t touch the mud',
  },
];

export interface KitPart {
  part: string;
  role: string;
}

export const kitParts: KitPart[] = [
  { part: 'Clear lidded jar, about 1 litre', role: 'Holds the mud and water, and lets the class see the layers and any colour change.' },
  { part: 'Mud from a known local place', role: 'Brings the bacteria and their food. Pond, river bank or garden soil, never anywhere with sewage.' },
  { part: 'Carbon felt or graphite anode', role: 'Buried in the mud, where there is no oxygen; the bacteria hand their electrons to it.' },
  { part: 'Carbon cathode', role: 'Sits in the water at the top, where oxygen takes up the electrons arriving through the wire.' },
  { part: 'Insulated wire', role: 'Carries the electrons from the anode in the mud to the cathode in the water.' },
  { part: 'One fixed resistor, the same value in every class', role: 'Gives the cell a steady load, so the voltage across it can be compared from school to school.' },
  { part: 'Multimeter or low-cost data logger', role: 'Reads the voltage across the resistor; a logger can also read it every hour without anyone there.' },
  { part: 'Thermometer', role: 'Reads the mud temperature at each reading, the first thing to check when the voltage changes.' },
];

export interface Expectation {
  label: string;
  value: string;
  note: string;
}

export const cellExpectations: Expectation[] = [
  {
    label: 'Voltage with no load',
    value: 'up to about 0.6–0.8 V',
    note: 'For a cell that is working well. One cell never gives more than about 1.1 V; more needs cells joined in series.',
  },
  {
    label: 'Voltage across the resistor',
    value: 'less than that',
    note: 'Some voltage is always lost inside the cell once current flows. The no-load figure is not the working voltage.',
  },
  {
    label: 'Power',
    value: 'microwatts to milliwatts',
    note: 'Enough to run a small sensor now and then, not to light the calendar. The panel lights run from a battery or the mains; the cells are what the class measures.',
  },
  {
    label: 'Start-up',
    value: 'days to weeks',
    note: 'The bacteria need time to grow on the buried electrode before the voltage settles. Build before the first microseason you want to read.',
  },
  {
    label: 'Temperature',
    value: 'an optimum, not a rule',
    note: 'The bacteria speed up as they warm, up to an optimum around 30–37 °C, then slow again. School mud stays well below that, so a cold spell is a fair test.',
  },
];

export interface RecordField {
  field: string;
  unit: string;
  why: string;
}

/** The minimum a reading needs before another class, or a scientist, can use it. */
export const readingRecord: RecordField[] = [
  { field: 'Date and time', unit: '', why: 'Places the reading in your microseason and lines it up with weather records.' },
  { field: 'Voltage across the resistor', unit: 'V', why: 'The measurement itself, read with the load in place.' },
  { field: 'Resistor value', unit: 'Ω', why: 'Without it, a voltage cannot be turned into a current or a power.' },
  { field: 'Mud temperature', unit: '°C', why: 'The likeliest reason a reading changes from one microseason to the next.' },
  { field: 'Electrode area', unit: 'cm²', why: 'Lets a big cell and a small one be compared per square centimetre.' },
  { field: 'Where the mud came from', unit: '', why: 'A place name or grid square, never a home address: it tells others what ground this is.' },
  { field: 'Days since the cell was built', unit: 'days', why: 'Separates a young cell still growing from a settled one.' },
  { field: 'What the class noticed', unit: '', why: 'The microseason in your words: frost, leaf-out, a dry week. It is half the calendar.' },
];

export interface ClassroomLesson {
  title: string;
  ages: string;
  minutes: number;
  use: string;
  href: string;
}

const LESSONS_URL = 'https://messai.io/learn/lessons';

export const classroomLessons: ClassroomLesson[] = [
  {
    title: 'A battery powered by mud',
    ages: '11–14',
    minutes: 35,
    use: 'Before building: what the anode, cathode and wire do, and which way the electrons go.',
    href: LESSONS_URL,
  },
  {
    title: 'Sun-powered bacteria',
    ages: '11–14',
    minutes: 40,
    use: 'For a panel with algae at the cathode: how light and oxygen change the cell.',
    href: LESSONS_URL,
  },
  {
    title: 'Ohm’s law and the best load',
    ages: '14–18',
    minutes: 60,
    use: 'Why every class uses the same resistor, and how to turn a voltage into a power.',
    href: LESSONS_URL,
  },
  {
    title: 'Uncertainty in field MFC data',
    ages: 'older students and teachers',
    minutes: 60,
    use: 'At the end of the term: why readings from different schools spread, and what an honest range looks like.',
    href: LESSONS_URL,
  },
];

export interface PlanRow {
  when: string;
  focus: string;
  activity: string;
  outcome: string;
}

export const termPlan: PlanRow[] = [
  {
    when: 'Week 1',
    focus: 'Build the cells',
    activity: 'Collect mud from two or three nearby places, build one cell from each, and teach the mud-battery lesson.',
    outcome: 'Each group can say where its electrons come from and where they go.',
  },
  {
    when: 'Weeks 2–3',
    focus: 'Let them settle; write the calendar',
    activity: 'Walk the school grounds and draft the class’s own microseasons: a name, a sign that it has begun, a prediction for the cells.',
    outcome: 'A first list of local microseasons, each with a prediction.',
  },
  {
    when: 'Every microseason',
    focus: 'Read and record',
    activity: 'One reading day per microseason: voltage, mud temperature and what the class noticed, into the shared record.',
    outcome: 'A full reading for every cell, with nothing missing.',
  },
  {
    when: 'Mid-term',
    focus: 'Check the predictions',
    activity: 'Compare the readings with the predictions. Which microseasons changed the cells, and which didn’t?',
    outcome: 'Each group explains one result it expected and one it didn’t.',
  },
  {
    when: 'End of term',
    focus: 'Compare and share',
    activity: 'Set your readings beside another school’s, then share the class calendar and its data in the open record.',
    outcome: 'The class names one thing its ground does that another school’s does not.',
  },
];

export const questions: string[] = [
  'Does the first frost slow our cells, and how quickly do they recover?',
  'Does mud from the pond behave differently from garden soil?',
  'Does a cell with algae at the top change between bright and dark weeks?',
  'Is our school’s mud like the mud at a school 100 km away?',
];

export const safety: string[] = [
  'Mud only from places you know are clean: no sewage, drains or industrial sites.',
  'Lids stay on; gloves for building, hand washing after every reading.',
  'Nothing is grown on purpose beyond what the mud already holds.',
  'At the end of the year the mud goes back where it came from.',
];

export interface Source {
  cite: string;
  doi: string;
}

export const sources: Source[] = [
  { cite: 'Reimers, C. E. et al. (2001). Harvesting energy from the marine sediment–water interface. Environmental Science & Technology.', doi: '10.1021/es001223s' },
  { cite: 'Bond, D. R. et al. (2002). Electrode-reducing microorganisms that harvest energy from marine sediments. Science.', doi: '10.1126/science.1066771' },
  { cite: 'Logan, B. E. et al. (2006). Microbial fuel cells: methodology and technology. Environmental Science & Technology.', doi: '10.1021/es0605016' },
  { cite: 'Tender, L. M. et al. (2008). The first demonstration of a microbial fuel cell as a viable power supply: powering a meteorological buoy. Journal of Power Sources.', doi: '10.1016/j.jpowsour.2007.12.123' },
];
