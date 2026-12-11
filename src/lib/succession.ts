/**
 * Which organisms lead a panel through the year: the culture in the upper
 * part and the bacteria that band the mud below. A DESIGN PROPOSAL for a
 * temperate pond and its sediment, not a measured succession: it sets each
 * panel's colours in the hall, and nothing has been cultured or sampled.
 * Colours are those of real cultures and mud cores seen with light behind
 * them, not display colours.
 */

export interface Organism {
  name: string;
  latin: string;
  /** The culture where light comes through, and where it is dense. */
  bright: string;
  deep: string;
  note: string;
}

export interface Sediment {
  name: string;
  /** The body of the mud. */
  earth: string;
  /** A bacterial or mineral band against the glass, and how strong it is, 0 to 1. */
  band: string;
  bandName: string;
  strength: number;
}

const ORGANISMS = {
  snow: { name: 'Snow algae', latin: 'Chlamydomonas nivalis', bright: '#c9837a', deep: '#3a1614', note: 'Red resting cells in pale meltwater.' },
  diatom: { name: 'Diatoms', latin: 'Asterionella, Fragilaria', bright: '#b08d3c', deep: '#2b1f0a', note: 'A brown-gold spring bloom while the water is cold and clear.' },
  chlorella: { name: 'Chlorella', latin: 'Chlorella vulgaris', bright: '#6f9a2e', deep: '#12200a', note: 'Pea-soup green as the days lengthen.' },
  spirogyra: { name: 'Spirogyra', latin: 'Spirogyra sp.', bright: '#7fb53c', deep: '#10230c', note: 'Slimy bright-green filaments in clear water.' },
  volvox: { name: 'Volvox', latin: 'Volvox aureus', bright: '#8fae55', deep: '#16240f', note: 'Green spheres rolling in pale water.' },
  euglena: { name: 'Euglena', latin: 'Euglena viridis', bright: '#3f7a35', deep: '#0b1a0c', note: 'Dark bottle green in rich, warm water.' },
  microcystis: { name: 'Microcystis', latin: 'Microcystis aeruginosa', bright: '#4a8573', deep: '#0c2019', note: 'Blue-green scum that rises in the heat.' },
  anabaena: { name: 'Anabaena', latin: 'Dolichospermum flos-aquae', bright: '#3f7d7a', deep: '#0a1f20', note: 'Chains of blue-green cells; fixes nitrogen.' },
  oscillatoria: { name: 'Oscillatoria', latin: 'Oscillatoria sp.', bright: '#4d6f4e', deep: '#0f1a11', note: 'Dull olive mats as the heat fades.' },
  botryococcus: { name: 'Botryococcus', latin: 'Botryococcus braunii', bright: '#a8873a', deep: '#241a09', note: 'Olive-orange colonies heavy with oil.' },
  haematococcus: { name: 'Haematococcus', latin: 'Haematococcus lacustris', bright: '#a83a22', deep: '#2b0b07', note: 'Green cells turning brick red under stress.' },
  desmid: { name: 'Desmids', latin: 'Closterium, Cosmarium', bright: '#a9b46a', deep: '#1c2010', note: 'Pale yellow-green crescents in soft autumn water.' },
  dunaliella: { name: 'Dunaliella-type', latin: 'Dunaliella salina', bright: '#c98566', deep: '#321509', note: 'Salmon carotenoids as the culture concentrates.' },
  dormant: { name: 'Dormant culture', latin: 'resting cells and cysts', bright: '#bdb48a', deep: '#221f12', note: 'Straw-pale water over settled cells.' },
} satisfies Record<string, Organism>;

const SEDIMENTS = {
  clay: { name: 'Cold grey-blue clay', earth: '#6b6f72', band: '#2e2219', bandName: 'peat', strength: 0.25 },
  iron: { name: 'Clay with a rust band', earth: '#7a6a58', band: '#9a4a1c', bandName: 'iron-oxidising bacteria', strength: 0.7 },
  sand: { name: 'Tan sand over silt', earth: '#9c8660', band: '#3a4a1c', bandName: 'green sulfur bacteria', strength: 0.45 },
  purple: { name: 'Black mud with purple patches', earth: '#4a3f38', band: '#6a2548', bandName: 'purple sulfur bacteria', strength: 0.85 },
  green: { name: 'Black mud with olive patches', earth: '#3f3a30', band: '#3a4a1c', bandName: 'green sulfur bacteria', strength: 0.8 },
  sulfide: { name: 'Jet-black iron sulfide', earth: '#3a3531', band: '#0c0b0b', bandName: 'iron sulfide', strength: 0.7 },
  peat: { name: 'Dark peat and leaf litter', earth: '#4a3626', band: '#9a4a1c', bandName: 'iron oxide', strength: 0.35 },
} satisfies Record<string, Sediment>;

type O = keyof typeof ORGANISMS;
type S = keyof typeof SEDIMENTS;

/** Runs through the year from microseason 1 (4 February): [first, last, culture, mud]. */
const RUNS: [number, number, O, S][] = [
  [1, 3, 'snow', 'clay'],
  [4, 6, 'dormant', 'clay'],
  [7, 11, 'diatom', 'iron'],
  [12, 15, 'chlorella', 'iron'],
  [16, 19, 'spirogyra', 'sand'],
  [20, 23, 'volvox', 'sand'],
  [24, 27, 'euglena', 'green'],
  [28, 33, 'microcystis', 'purple'],
  [34, 38, 'anabaena', 'purple'],
  [39, 42, 'oscillatoria', 'sulfide'],
  [43, 45, 'botryococcus', 'green'],
  [46, 50, 'haematococcus', 'sulfide'],
  [51, 54, 'desmid', 'peat'],
  [55, 58, 'diatom', 'peat'],
  [59, 62, 'dunaliella', 'peat'],
  [63, 66, 'haematococcus', 'clay'],
  [67, 69, 'dormant', 'clay'],
  [70, 72, 'snow', 'clay'],
];

export interface Succession {
  id: number;
  organism: Organism;
  sediment: Sediment;
}

/** One entry per microseason, 1 to 72. */
export const succession: Succession[] = Array.from({ length: 72 }, (_, i) => {
  const run = RUNS.find(([a, b]) => i + 1 >= a && i + 1 <= b) as [number, number, O, S];
  return { id: i + 1, organism: ORGANISMS[run[2]], sediment: SEDIMENTS[run[3]] };
});

export function describeSuccession(s: Succession): string {
  return `${s.organism.name} (${s.organism.latin}) over ${s.sediment.name.toLowerCase()}, banded by ${s.sediment.bandName}.`;
}
