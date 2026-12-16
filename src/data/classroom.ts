/**
 * /classroom — the classroom edition of the microseasons calendar: a class
 * builds a few mud cells from its own ground, names its own microseasons and
 * reads the cells once per microseason. Content only; the page renders it.
 *
 * The science follows the published sediment-cell literature (sources below):
 * one cell never exceeds about 1.1 V, open-circuit voltage is not working
 * voltage, a sediment cell gives microwatts to milliwatts, and temperature has
 * an optimum rather than "warmer is better". The tests hold the page to it.
 *
 * Nothing here is invented to look like a source. Every figure is either from
 * a paper in `sources` (most of them shared with the methodology page, through
 * lib/bio/references, which records how much of each paper was read) or is
 * marked on the page as an example.
 */
import { reference } from '@/lib/bio/references';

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
    body: 'Readings go into an open record kept with this project, each with the conditions that make it comparable. Your ground becomes data that scientists can use, and other classes can compare.',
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
    note: 'Laboratory cells gave more power as they warmed, to a best somewhere around 30–37 °C (Cheng 2011, Li 2013), and nothing by 55 °C. School mud stays well below that, so a cold spell is a fair test; the one mud cell studied was held back at 10 °C (Hong 2009).',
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

export interface QuizItem {
  q: string;
  a: string;
}

export interface ClassroomLesson {
  /** Anchor on /classroom, e.g. /classroom#lesson-mud-battery. */
  slug: string;
  title: string;
  ages: string;
  minutes: number;
  /** Where the lesson sits in the term. */
  use: string;
  /** What students can do by the end. */
  goal: string;
  materials: string[];
  steps: string[];
  /** Asked before the measurement; the answer follows. */
  prediction: { ask: string; answer: string };
  quiz: QuizItem[];
}

/** Four lessons, written out in full so a teacher needs nothing else. */
export const classroomLessons: ClassroomLesson[] = [
  {
    slug: 'lesson-mud-battery',
    title: 'A battery powered by mud',
    ages: '11–14',
    minutes: 35,
    use: 'Before building: what the anode, cathode and wire do, and which way the electrons go.',
    goal: 'Students can point to the anode and the cathode, say where the electrons come from and where they go, and read a cell with a meter.',
    materials: [
      'One mud cell that has settled for at least two weeks (or a photo of one, if the class has not built its own yet)',
      'A multimeter set to DC volts',
      'A 1 kΩ resistor and two crocodile leads',
      'Paper and coloured pens for a drawing of the cell',
    ],
    steps: [
      'Look at the jar (5 min). Mud at the bottom with a carbon electrode buried in it: the anode. Water above with a second electrode near the top: the cathode. A wire joins them outside the jar.',
      'Tell the story (10 min). Bacteria in the mud feed on dead plant matter. Deep in the mud there is no oxygen, so instead of handing their spare electrons to oxygen they hand them to the buried electrode. The electrons travel up the wire to the cathode, where oxygen from the water takes them up. Inside the jar, hydrogen ions drift up through the mud to close the circuit.',
      'Measure (10 min). Read the voltage across the two electrodes with nothing else connected. Then clip the 1 kΩ resistor across them, wait two minutes, and read again. Write both numbers down.',
      'Draw it (10 min). Each group draws the cell with arrows for the electrons (mud electrode → wire → water electrode) and labels where the food and the oxygen are.',
    ],
    prediction: {
      ask: 'Before you clip on the resistor: will the voltage go up, stay the same or go down?',
      answer: 'It goes down. With no current flowing nothing is lost inside the cell; once current flows, some of the voltage is used up pushing it through the mud and water.',
    },
    quiz: [
      { q: 'Which electrode is buried in the mud?', a: 'The anode. The bacteria hand their electrons to it.' },
      { q: 'Which way do electrons flow through the wire?', a: 'From the anode in the mud to the cathode in the water.' },
      {
        q: 'Why does the anode have to be in the mud and not in the water?',
        a: 'The bacteria only use the electrode when there is no oxygen around. In the water they would hand their electrons straight to oxygen.',
      },
      {
        q: 'Could one jar ever give 5 volts?',
        a: 'No. One cell never gives more than about 1.1 V. To get more you join cells one after another, in series.',
      },
    ],
  },
  {
    slug: 'lesson-sun-powered',
    title: 'Sun-powered bacteria',
    ages: '11–14',
    minutes: 40,
    use: 'For a panel with algae at the cathode: how light and oxygen change the cell.',
    goal: 'Students can explain why the cathode needs oxygen, how algae supply it in light, and why published studies disagree about which way a cell with algae moves between bright and dark.',
    materials: [
      'Two settled mud cells: one with a green film of algae near the top electrode (a cell kept on a bright windowsill for a few weeks usually grows one), one without',
      'A bright window or a desk lamp',
      'A box or thick cloth to cover one cell',
      'A multimeter and a 1 kΩ resistor on each cell',
    ],
    steps: [
      'Recap (5 min). The cathode can only take up electrons if there is oxygen near it. In light, algae make oxygen; in the dark they use it up.',
      'Read both cells in the light (5 min), with the resistor connected.',
      'Cover the algae cell (15 min). While it waits, the class writes down its prediction and draws where the oxygen comes from.',
      'Read both again (5 min), then uncover the cell.',
      'Talk it through (10 min). Did the covered cell change more than the other one, and which way? If the change was small, plan a reading first thing next morning, after a whole night in the dark.',
    ],
    prediction: {
      ask: 'When the algae cell is covered, will its voltage rise, fall or stay the same?',
      answer: 'Published cells have gone both ways. One with algae at the cathode gave far more power in the light than in the dark (Liu and others, 2015), because the algae supply the oxygen the cathode needs. Another gave more current in the dark (He and others, 2009), because oxygen made in the light reached the mud and got in the bacteria’s way. Which one your jar is like is the experiment. It can take hours rather than minutes.',
    },
    quiz: [
      { q: 'What do the algae add at the cathode when it is light?', a: 'Oxygen, which takes up the electrons arriving through the wire.' },
      { q: 'Why can the voltage drop in the dark?', a: 'The algae stop making oxygen and keep using it, so the cathode has less oxygen to hand electrons to.' },
      { q: 'Why might it rise in the dark instead?', a: 'Oxygen made in the light can seep down to the buried electrode, where the bacteria then hand their electrons to it and not to the electrode. In the dark that stops.' },
      {
        q: 'The change in one lesson was tiny. Does that prove the idea wrong?',
        a: 'Not yet. The cell may need hours to respond. Read it again after a night in the dark before deciding.',
      },
    ],
  },
  {
    slug: 'lesson-best-load',
    title: 'Ohm’s law and the best load',
    ages: '14–18',
    minutes: 60,
    use: 'Why every class uses the same resistor, and how to turn a voltage into a power.',
    goal: 'Students can work out current and power from a voltage and a resistance, find the load that draws the most power from a cell, and explain why the reading record fixes the resistor.',
    materials: [
      'One settled mud cell',
      'A multimeter',
      'Resistors of 100 Ω, 470 Ω, 1 kΩ, 4.7 kΩ and 10 kΩ',
      'A calculator or a spreadsheet',
    ],
    steps: [
      'Read the voltage with nothing connected (5 min). This is the open-circuit voltage.',
      'Load the cell (25 min). Connect each resistor in turn, from largest to smallest. Wait three minutes for the reading to settle, then record the voltage.',
      'Work it out (15 min). Current I = V ÷ R. Power P = V × I = V² ÷ R. For example, 0.30 V across 1 kΩ is 0.30 mA and 0.09 mW, that is 90 µW.',
      'Plot power against resistance (10 min) and find the peak. The resistor that draws the most power is close to the cell’s own internal resistance.',
      'Discuss (5 min). If two schools used different resistors, identical mud would give different voltages. That is why every class uses the same one.',
    ],
    prediction: {
      ask: 'Which resistor will draw the most power: the smallest, the largest, or one in the middle?',
      answer: 'One in the middle. A small resistor draws a lot of current but the voltage collapses; a large one keeps the voltage but lets little current through.',
    },
    quiz: [
      { q: 'A cell reads 0.40 V across 1 kΩ. What are the current and the power?', a: '0.40 mA and 0.16 mW (160 µW).' },
      {
        q: 'Why is the open-circuit voltage not the voltage the cell works at?',
        a: 'With no current there are no losses inside the cell. As soon as current flows, the voltage falls.',
      },
      { q: 'Why must every class use the same resistor?', a: 'The voltage depends on the load. The same resistor makes one school’s reading comparable with another’s.' },
    ],
  },
  {
    slug: 'lesson-uncertainty',
    title: 'Uncertainty in field readings',
    ages: 'older students and teachers',
    minutes: 60,
    use: 'At the end of the term: why readings from different schools spread, and what an honest range looks like.',
    goal: 'Students can say how much a reading wobbles on its own, list what makes two cells differ, and report a range rather than a single number.',
    materials: [
      'The class’s reading records for the term, in a shared spreadsheet',
      'One settled cell, a multimeter and the class resistor',
      'Readings from a second school, or from cells built with mud from a different place',
    ],
    steps: [
      'Read one cell three times, a minute apart (5 min). How much does the number move? That is the reading’s own wobble.',
      'List what differs between cells (10 min): the mud, its temperature, the electrode area, the days since building, the resistor, the meter.',
      'Make cells comparable (15 min). Divide each power by the anode area to get power per square centimetre.',
      'Report a range (15 min). For each microseason give the lowest, the highest and the middle value across the cells, not only the average.',
      'Compare (15 min). Set your ranges beside the other school’s. Which differences could be the mud, and which could be the conditions?',
    ],
    prediction: {
      ask: 'Will two cells built on the same day from the same bucket of mud read the same?',
      answer: 'Rarely. Even twin cells drift apart as different bacteria settle on each anode. That spread is part of the result, and it is why one reading is never enough.',
    },
    quiz: [
      {
        q: 'Two cells read 0.31 V and 0.36 V. Are they really different?',
        a: 'You can’t tell from two numbers. Compare the gap with the wobble of repeat readings and the spread of twin cells.',
      },
      {
        q: 'Why does the record ask for days since the cell was built?',
        a: 'New cells take weeks to settle while bacteria grow on the anode, so an early reading can’t be set beside a late one.',
      },
      {
        q: 'Does warmer mud always give more power?',
        a: 'No. The bacteria have a best temperature. Below it they slow down; well above it they slow down too.',
      },
    ],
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
  doi: string | null;
  /** What this page takes from it. */
  gives: string;
  /** How much of it was read. Blunt on purpose: a title is weaker than an abstract, an abstract weaker than the text. */
  read: 'full text' | 'abstract' | 'through another paper' | 'title and record only' | 'not recorded';
}

/** Papers this page shares with the methodology page: cited from the one list, so the two cannot drift apart. */
const shared = (id: string): Source => {
  const r = reference(id);
  if (!r) throw new Error(`classroom: no reference "${id}" in lib/bio/references`);
  return { cite: r.citation, doi: r.doi, gives: r.gives, read: r.read };
};

/**
 * Everything the page rests on. The first four were on the page from its first
 * version, and how much of each was read then was not written down. The next
 * five were added with the sensors and the light lesson: their records were
 * checked with Crossref; Menicucci 2006 and He 2009 were read as far as a
 * summary of the abstract, the other three no further than the title.
 */
export const sources: Source[] = [
  { cite: 'Reimers, C. E. et al. (2001). Harvesting energy from the marine sediment–water interface. Environmental Science & Technology.', doi: '10.1021/es001223s', gives: 'The mud cell itself: an electrode in the sediment, one in the water above.', read: 'not recorded' },
  { cite: 'Bond, D. R. et al. (2002). Electrode-reducing microorganisms that harvest energy from marine sediments. Science.', doi: '10.1126/science.1066771', gives: 'That bacteria in the mud hand their electrons to the buried electrode.', read: 'not recorded' },
  { cite: 'Logan, B. E. et al. (2006). Microbial fuel cells: methodology and technology. Environmental Science & Technology 40(17):5181–5192.', doi: '10.1021/es0605016', gives: 'How to measure a cell and report it so that others can compare: the basis of the reading record and of loading a cell with a series of resistors.', read: 'not recorded' },
  { cite: 'Tender, L. M. et al. (2008). The first demonstration of a microbial fuel cell as a viable power supply: powering a meteorological buoy. Journal of Power Sources 179(2):571–575.', doi: '10.1016/j.jpowsour.2007.12.123', gives: 'That a fuel cell in mud has run a real instrument.', read: 'not recorded' },
  { cite: 'Menicucci, J., Beyenal, H., Marsili, E., Veluchamy, R. A., Demir, G., Lewandowski, Z. (2006). Procedure for determining maximum sustainable power generated by microbial fuel cells. Environmental Science & Technology 40(3):1062–1068.', doi: '10.1021/es051180l', gives: 'That a cell’s internal resistance varies with its conditions, and that the choice of resistor can mislead.', read: 'abstract' },
  { cite: 'Donovan, C., Dewan, A., Heo, D., Beyenal, H. (2008). Batteryless, wireless sensor powered by a sediment microbial fuel cell. Environmental Science & Technology 42(22):8591–8596.', doi: '10.1021/es801763g', gives: 'Only what its title says: a wireless sensor, no battery, run from a mud cell.', read: 'title and record only' },
  { cite: 'He, Z., Kan, J., Mansfeld, F., Angenent, L. T., Nealson, K. H. (2009). Self-sustained phototrophic microbial fuel cells based on the synergistic cooperation between photosynthetic microorganisms and heterotrophic bacteria. Environmental Science & Technology 43(5):1648–1654.', doi: '10.1021/es803084a', gives: 'A mud cell with algae whose current rose in the dark and fell in the light, which the authors put down to oxygen from photosynthesis.', read: 'abstract' },
  { cite: 'Richardson, A. D. et al. (2018). Tracking vegetation phenology across diverse North American biomes using PhenoCam imagery. Scientific Data 5:180028.', doi: '10.1038/sdata.2018.28', gives: 'That fixed cameras are an established way to record the seasons of plants.', read: 'title and record only' },
  { cite: 'Yen, B. et al. (2023). Soil-powered computing: the engineer’s guide to practical soil microbial fuel cell design. Proceedings of the ACM on Interactive, Mobile, Wearable and Ubiquitous Technologies 7(4).', doi: '10.1145/3631410', gives: 'Only what its title says: that running small computers from soil cells is being engineered.', read: 'title and record only' },
  ...['rumora2023', 'jiang2016', 'marcano2022', 'kim2011', 'yang2017', 'liu2015', 'patil2010', 'larrosa2010', 'cheng2011', 'hong2009', 'li2013'].map(shared),
];

/* ---------- What is borrowed and what is ours ---------- */

export interface Borrowed {
  what: string;
  from: string;
}

/** The research each part of the programme follows. Every name is in `sources`. */
export const borrowed: Borrowed[] = [
  { what: 'The mud cell', from: 'Reimers 2001 and Bond 2002: an electrode in mud, one in the water above, and bacteria that pass electrons to the buried one.' },
  { what: 'How to measure and report it', from: 'Logan 2006 and Menicucci 2006: read under a known resistor, and say the conditions.' },
  { what: 'What a jar is likely to give', from: 'Rumora 2023, Jiang 2016 and Marcano’s soil-cell paper: tens of microwatts, sometimes nothing.' },
  { what: 'Temperature and light', from: 'Five temperature studies and two light studies, drawn and named where they are used on this page.' },
  { what: 'Sensors run from mud', from: 'Tender 2008 and Donovan 2008.' },
  { what: 'Mud cells in a classroom', from: 'Not new either: kits are sold for it and lab write-ups are published. Rumora 2023 measured seven such cells.' },
  { what: 'A year in 72 seasons', from: 'The Japanese calendar of 72 kō, about five days each.' },
];

export interface Ours {
  title: string;
  body: string;
}

/** What this project adds. Claims about the project's own design, not about nature. */
export const ours: Ours[] = [
  {
    title: 'The cell is read as a calendar',
    body: 'Researchers read mud cells to study the bacteria or to power an instrument. Here a cell is read once in every microseason of its own place, so the record is a year of one piece of ground.',
  },
  {
    title: 'The class names the seasons',
    body: 'The 72 kō belong to Japan. Each class writes its own from what it can see, and pairs every season with a prediction for its cells before it reads them.',
  },
  {
    title: 'One short record, the same in every school',
    body: 'Eight facts and one fixed resistor, taken from what the research asks for and cut down to what a class can do, so a jar in one town can sit beside a jar in another.',
  },
  {
    title: 'A classroom is the full calendar’s first test',
    body: 'The installation is a design of 72 living panels, none built. A class’s jars would give it its first measured values.',
  },
];

/** How the claim of originality was checked, so the reader can judge it. */
export const oursCheck =
  'In December 2026 we searched for a school programme or a study that reads living cells against a calendar of local seasons, and found none. We found classroom kits and lab write-ups for building a mud cell and reading it weekly. A search is not proof: if you know of earlier work, tell us and we will name it here.';

/* ---------- Sensors a class could add (ideas only) ---------- */

export const sensorStatus =
  'Ideas, none of them built or tested by us. Where an idea follows a published study, the study is named; where it is only ours, we say so. The part names are examples of common hobby parts, not a kit list.';

export interface SensorIdea {
  id: string;
  /** How much a class needs to know first. */
  level: 'Start here' | 'Next' | 'Stretch';
  title: string;
  /** What it adds to the record. */
  measures: string;
  /** The kind of part, with one common example. */
  part: string;
  /** What the class can ask once it has it. */
  why: string;
  /** What to look out for. */
  watch: string;
  /** The published work the idea follows, in a sentence; null where it is the project's own and no study stands behind it. */
  after: string | null;
  /** The column it adds to the logger's file, with one example value to show the format. */
  column?: { name: string; example: string };
}

export const sensorIdeas: SensorIdea[] = [
  {
    id: 'volts',
    level: 'Start here',
    title: 'The cell’s voltage, every hour',
    measures: 'Voltage across the resistor, day and night',
    part: 'A small computer board (micro:bit, Raspberry Pi Pico or ESP32) and a 16-bit converter such as the ADS1115, wired across the resistor',
    why: 'One reading per microseason shows the season. An hourly log shows the days and nights inside it, and how quickly a cold snap reaches the jar.',
    watch: 'A micro:bit’s own input pin reads in steps of about 3 mV, enough to begin with; the converter reads steps about a hundred times finer. Either way, measure across the resistor and leave the resistor in place.',
    after: 'Menicucci and others (2006) showed that a cell’s internal resistance shifts with its conditions, so one reading is a snapshot. A log shows the shifting.',
    column: { name: 'volts', example: '0.312' },
  },
  {
    id: 'mud',
    level: 'Start here',
    title: 'Mud temperature',
    measures: 'Temperature beside the buried electrode',
    part: 'A waterproof digital probe such as the DS18B20, pushed into the mud when the cell is built',
    why: 'Temperature is the first thing to check when the voltage changes. Logged together, the class can see whether the voltage follows the mud, and how many hours behind.',
    watch: 'Good to about half a degree. Seal the hole where the cable passes through the lid.',
    after: 'Cheng and others (2011) saw power rise steadily from 4 to 30 °C in laboratory cells; Hong and others (2009) saw a mud cell held back at 10 °C.',
    column: { name: 'mud_c', example: '11.4' },
  },
  {
    id: 'light',
    level: 'Next',
    title: 'Light at the jar',
    measures: 'Brightness on the windowsill, in lux',
    part: 'A light sensor such as the BH1750, beside the jar and facing the same way',
    why: 'For the jar with algae: does the voltage rise and fall with the light, and how long after dusk does it start to drop?',
    watch: 'It reads the light that reaches the glass, not the light the algae take in.',
    after: 'Liu and others (2015) found more power in the light; He and others (2009) found more current in the dark. A light log beside the voltage shows which your jar does.',
    column: { name: 'lux', example: '5400' },
  },
  {
    id: 'air',
    level: 'Next',
    title: 'The air around it',
    measures: 'Air temperature, humidity and pressure',
    part: 'A combined sensor such as the BME280, in the room or in a sheltered spot outdoors',
    why: 'Sets the jar beside the weather the class is naming its microseasons from. Does the mud follow the air, and how far behind?',
    watch: 'Keep it out of direct sun and away from radiators, or it reads the sun and the radiator.',
    after: null,
    column: { name: 'air_c', example: '9.8' },
  },
  {
    id: 'ground',
    level: 'Stretch',
    title: 'The ground the mud came from',
    measures: 'Soil temperature and moisture at the collecting place',
    part: 'A second temperature probe and a capacitive soil-moisture sensor, in a weatherproof box with its own battery',
    why: 'The jar is a sample of that ground. This shows how far the jar on the windowsill has drifted from the place it was dug.',
    watch: 'Outdoor electronics need a sealed box and someone to change the battery. Ask whoever looks after the ground first.',
    after: 'Marcano and others reported one soil cell giving about 100 µW in the laboratory and 0.5 to 2 µW outdoors: the ground and the bench are not the same place.',
    column: { name: 'soil_c', example: '8.1' },
  },
  {
    id: 'camera',
    level: 'Next',
    title: 'One photograph a day',
    measures: 'The same tree or patch of ground, at the same hour',
    part: 'An old phone on a stand or a Raspberry Pi with a camera',
    why: 'The sign that a microseason has begun, on record: the day the oak leafed out, the first frost on the field. Set beside the voltage, it is the calendar and the measurement in one picture.',
    watch: 'Point it at a tree or the sky, never where people walk or sit, and agree it with the school first.',
    after: 'The PhenoCam network (Richardson and others, 2018) tracks the seasons of plants across North America from fixed cameras.',
  },
  {
    id: 'display',
    level: 'Stretch',
    title: 'The calendar on the wall',
    measures: 'Nothing new: it shows what the class already knows',
    part: 'A small e-paper screen beside the jars',
    why: 'Today’s microseason in the class’s own words, with the latest reading under it. The room’s version of the full calendar.',
    watch: 'E-paper keeps its picture with the power off, so it only needs to wake when a reading changes.',
    after: null,
  },
  {
    id: 'harvest',
    level: 'Stretch',
    title: 'A sensor that runs on mud',
    measures: 'How long the cell takes to save up for one reading',
    part: 'An energy-harvesting board that collects the cell’s trickle in a capacitor until there is enough to wake a sensor once',
    why: 'Whether a jar can do it at all, and how many hours one flash of a light takes to save up, is the experiment.',
    watch: 'A jar may never store enough. That is a result worth recording, not a failure.',
    after: 'Tender and others (2008) ran a weather buoy from a fuel cell in sea-floor mud. Donovan and others (2008) ran a wireless sensor with no battery from one. Yen and others (2023) wrote an engineer’s guide to computing powered by soil.',
  },
];

/** Agreed before anything is wired. */
export const sensorNotes: string[] = [
  'The logger runs from a USB power bank or a USB supply. It does not run from the mud, and nobody wires anything to the mains.',
  'No names, faces or home locations in the record. Cameras look at trees.',
  'No school Wi-Fi? Log to a memory card and copy the file on reading day.',
  'Keep taking the reading by hand each microseason. Sensors add to the eight facts; they don’t replace them.',
];
