/**
 * How one hanging panel is built: its parts, the order they go together,
 * what each step needs, and the check that says the step is done.
 *
 * The panel is the one hung in the ring: two panes of glass in a metal frame,
 * mud at the bottom with the anode buried in it, water and algae above with
 * the cathode near the surface, and a glass coil on the outer face. There is
 * no membrane; the mud keeps oxygen from the anode, as in a pond.
 *
 * Written like an experiment protocol so that someone else could follow it.
 * Nothing here has been built: every dimension is a design value and every
 * duration an estimate. What is unsettled is listed in OPEN_QUESTIONS.
 *
 * Geometry is in millimetres, origin at the centre of the panel: x across,
 * y up, z from the outer face (0) to the face that looks into the ring (70).
 */
import type { EngBasis } from '@/lib/twin/spec';
import type { Surface } from '@/lib/three/materials';

export const PANEL = { w: 550, h: 860, d: 70, wall: 14 } as const;
/** The wet space between the panes, inside the spacer. */
export const CAVITY = { w: 498, h: 808, t: 42, bottom: -404, z: 14 } as const;
/** Height of the mud, and of the water above it, mm. */
export const MUD_H = 230;
export const WATER_H = 540;

export type Solid =
  | { kind: 'frame'; w: number; h: number; wall: number; z: number; t: number }
  | { kind: 'box'; x: number; y: number; z: number; w: number; h: number; t: number }
  | { kind: 'cyl'; x: number; y: number; z: number; r: number; len: number; axis: 'x' | 'y' | 'z' }
  | { kind: 'tube'; pts: [number, number, number][]; r: number };

export interface Part {
  id: string;
  /** Balloon number on the drawing and row in the parts list. */
  n: number;
  name: string;
  material: string;
  /** Size as bought or cut. */
  spec: string;
  qty: number;
  basis: EngBasis;
  /** What it does. */
  role: string;
  /** What it is drawn as. */
  surface: Surface;
  /** Its shapes. For box and cyl, z is where the shape starts. */
  solids: Solid[];
  /** Where it goes when the panel is pulled apart, mm. */
  out: [number, number, number];
}

const MUD_TOP = CAVITY.bottom + MUD_H;
const WATER_TOP = MUD_TOP + WATER_H;
const coilPass = [330, 110, -110];

export const PARTS: Part[] = [
  { id: 'frame', n: 1, name: 'Frame', material: 'Aluminium channel, black anodised', spec: '550 × 860 × 70 mm outside, 14 mm wide; the top rail unscrews', qty: 1, basis: 'design', role: 'Holds the two panes against the spacer and carries the whole weight to the cables.', surface: 'anodised', solids: [{ kind: 'frame', w: 550, h: 860, wall: 14, z: 0, t: 70 }], out: [0, 0, -180] },
  { id: 'rear', n: 2, name: 'Outer pane', material: 'Low-iron toughened glass', spec: '522 × 832 × 6 mm, edges polished', qty: 1, basis: 'assumed', role: 'The face that looks out of the ring. The coil is clipped to it.', surface: 'glass', solids: [{ kind: 'box', x: 0, y: 0, z: 8, w: 522, h: 832, t: 6 }], out: [0, 0, -420] },
  { id: 'spacer', n: 3, name: 'Spacer and seal', material: 'Silicone profile, bedded in neutral-cure aquarium silicone', spec: 'U of 12 × 42 mm section: two sides and the bottom', qty: 1, basis: 'design', role: 'Sets the 42 mm gap between the panes and seals three sides of it.', surface: 'silicone', solids: [
    { kind: 'box', x: -255, y: 0, z: 14, w: 12, h: 832, t: 42 }, { kind: 'box', x: 255, y: 0, z: 14, w: 12, h: 832, t: 42 }, { kind: 'box', x: 0, y: -410, z: 14, w: 498, h: 12, t: 42 },
  ], out: [0, 0, 0] },
  { id: 'front', n: 4, name: 'Inner pane', material: 'Low-iron toughened glass', spec: '522 × 832 × 6 mm, edges polished', qty: 1, basis: 'assumed', role: 'The face a visitor stands in front of.', surface: 'glass', solids: [{ kind: 'box', x: 0, y: 0, z: 56, w: 522, h: 832, t: 6 }], out: [0, 0, 560] },
  { id: 'film', n: 5, name: 'Projection film', material: 'Clear rear-projection film', spec: '522 × 832 mm, on the outside of the inner pane', qty: 1, basis: 'assumed', role: 'Catches the projected picture of the satellite or the microscope while staying see-through.', surface: 'film', solids: [{ kind: 'box', x: 0, y: 0, z: 62, w: 522, h: 832, t: 0.8 }], out: [0, 0, 720] },
  { id: 'anode', n: 6, name: 'Anode', material: 'Graphite felt', spec: '470 × 110 × 6 mm', qty: 1, basis: 'design', role: 'Buried in the mud, where there is no oxygen. Microbes living on it pass it the electrons they take from rotting matter. The negative terminal.', surface: 'felt', solids: [{ kind: 'box', x: 0, y: -300, z: 32, w: 470, h: 110, t: 6 }], out: [0, 0, 360] },
  { id: 'anode-lead', n: 7, name: 'Anode lead', material: 'Titanium wire, grade 1, in heat-shrink sleeve', spec: 'Ø1 mm, woven through the felt, up the side to its post', qty: 1, basis: 'design', role: 'Carries current out of the mud without corroding. Sleeved so that it touches nothing but the felt.', surface: 'titanium', solids: [{ kind: 'tube', pts: [[180, -300, 35], [236, -300, 35], [240, -200, 35], [240, 380, 35], [240, 418, 35]], r: 1.6 }], out: [0, 0, 360] },
  { id: 'mud', n: 8, name: 'Mud', material: 'Sediment from the site, sieved to 5 mm', spec: `${MUD_H} mm deep, about ${((CAVITY.w * MUD_H * CAVITY.t) / 1e6).toFixed(1)} L`, qty: 1, basis: 'design', role: 'Brings its own microbes and their food, and keeps oxygen away from the anode.', surface: 'mud', solids: [{ kind: 'box', x: 0, y: CAVITY.bottom + MUD_H / 2, z: 14.5, w: 497, h: MUD_H, t: 41 }], out: [0, 0, 180] },
  { id: 'culture', n: 9, name: 'Water and algae', material: 'Water from the site with its own algae; a Chlorella starter if it stays clear', spec: `${WATER_H} mm deep, about ${((CAVITY.w * WATER_H * CAVITY.t) / 1e6).toFixed(1)} L`, qty: 1, basis: 'design', role: 'The green the visitor reads. In light the algae make the oxygen the cathode uses.', surface: 'culture', solids: [{ kind: 'box', x: 0, y: MUD_TOP + WATER_H / 2, z: 14.5, w: 497, h: WATER_H, t: 41 }], out: [0, 0, 180] },
  { id: 'cathode', n: 10, name: 'Cathode', material: 'Carbon felt on stainless-steel mesh, 316', spec: '470 × 60 × 5 mm, 40 mm below the water surface', qty: 1, basis: 'design', role: 'Where oxygen in the water takes up the electrons. The positive terminal.', surface: 'cloth', solids: [{ kind: 'box', x: 0, y: WATER_TOP - 70, z: 32, w: 470, h: 60, t: 5 }], out: [0, 0, 360] },
  { id: 'cathode-lead', n: 11, name: 'Cathode lead', material: 'Titanium wire, grade 1', spec: 'Ø1 mm, from the mesh to its post', qty: 1, basis: 'design', role: 'Carries current from the circuit to the cathode.', surface: 'titanium', solids: [{ kind: 'tube', pts: [[-180, WATER_TOP - 70, 35], [-236, WATER_TOP - 70, 35], [-240, WATER_TOP - 20, 35], [-240, 418, 35]], r: 1.6 }], out: [0, 0, 360] },
  { id: 'lid', n: 12, name: 'Lid', material: 'Cast acrylic (PMMA)', spec: '498 × 12 × 42 mm, with a fill port and a vent with a carbon filter', qty: 1, basis: 'design', role: 'Closes the top, lets gas out and lets water be topped up.', surface: 'acrylic', solids: [{ kind: 'box', x: 0, y: 410, z: 14, w: 498, h: 12, t: 42 }, { kind: 'cyl', x: 60, y: 420, z: 35, r: 8, len: 18, axis: 'y' }], out: [0, 130, 0] },
  { id: 'posts', n: 13, name: 'Terminal posts', material: 'Brass, nickel-plated', spec: 'M5, through the top rail in nylon bushes', qty: 2, basis: 'design', role: 'Where the two leads leave the panel. The meter and the load connect here.', surface: 'brass', solids: [{ kind: 'cyl', x: 240, y: 434, z: 35, r: 5, len: 44, axis: 'y' }, { kind: 'cyl', x: -240, y: 434, z: 35, r: 5, len: 44, axis: 'y' }], out: [0, 210, 0] },
  { id: 'leds', n: 14, name: 'Edge lights', material: 'Warm-white LED strip, 2700 K, IP67', spec: '520 mm each, in the side spacers beside the water, 12 V', qty: 2, basis: 'vendor', role: 'Light the water from both edges. Mains-fed; the cell does not power them.', surface: 'led', solids: [{ kind: 'box', x: -246, y: MUD_TOP + WATER_H / 2, z: 30, w: 5, h: 520, t: 10 }, { kind: 'box', x: 246, y: MUD_TOP + WATER_H / 2, z: 30, w: 5, h: 520, t: 10 }], out: [0, 0, 90] },
  { id: 'barbs', n: 15, name: 'Hose barbs', material: 'PVDF', spec: 'For 10 mm bore tube, through the frame sides and spacer: one high, one low', qty: 2, basis: 'design', role: 'Let the water leave the cavity, pass through the coil, and come back.', surface: 'pvdf', solids: [{ kind: 'cyl', x: -272, y: 350, z: 35, r: 6, len: 40, axis: 'x' }, { kind: 'cyl', x: 272, y: -140, z: 35, r: 6, len: 40, axis: 'x' }], out: [0, 0, 0] },
  { id: 'coil', n: 16, name: 'Glass coil', material: 'Borosilicate glass tube', spec: 'Ø16 mm outside, three passes across the outer pane, about 1.6 m', qty: 1, basis: 'design', role: 'Spreads the water thin in front of the light, so the algae in it are lit from all sides before they return.', surface: 'glass', solids: [{ kind: 'tube', r: 8, pts: [[-296, 350, 35], [-300, 350, 5], [-270, 345, -18], [-215, coilPass[0], -18], [215, coilPass[0], -18], [262, (coilPass[0] + coilPass[1]) / 2, -18], [215, coilPass[1], -18], [-215, coilPass[1], -18], [-262, (coilPass[1] + coilPass[2]) / 2, -18], [-215, coilPass[2], -18], [215, coilPass[2], -18], [270, -128, -18], [300, -140, 5], [296, -140, 35]] }], out: [0, 0, -700] },
  { id: 'clips', n: 17, name: 'Coil clips', material: 'Stainless steel, 316, silicone-lined', spec: 'Saddle clip for Ø16 mm tube on an adhesive glass mount', qty: 6, basis: 'vendor', role: 'Hold the coil to the outer pane without drilling the glass.', surface: 'steel', solids: coilPass.flatMap((y) => [-130, 130].map((x) => ({ kind: 'box' as const, x, y, z: -28, w: 14, h: 30, t: 34 }))), out: [0, 0, -560] },
  { id: 'clamps', n: 18, name: 'Hanging clamps', material: 'Stainless steel, 316', spec: 'Bolted through the top rail', qty: 2, basis: 'assumed', role: 'Join the frame to the cables.', surface: 'steel', solids: [{ kind: 'box', x: -150, y: 444, z: -4, w: 56, h: 30, t: 78 }, { kind: 'box', x: 150, y: 444, z: -4, w: 56, h: 30, t: 78 }], out: [0, 300, -180] },
  { id: 'cables', n: 19, name: 'Cables', material: 'Stainless steel wire rope with swaged ends', spec: 'Ø3 mm; length to suit the ceiling', qty: 2, basis: 'assumed', role: 'Hang the panel from the ring. Sized by a structural engineer, not by this page.', surface: 'steel', solids: [{ kind: 'cyl', x: -150, y: 620, z: 35, r: 1.5, len: 320, axis: 'y' }, { kind: 'cyl', x: 150, y: 620, z: 35, r: 1.5, len: 320, axis: 'y' }], out: [0, 300, -180] },
];

export const part = (id: string) => PARTS.find((p) => p.id === id) as Part;

/** Mud and water in one panel, litres. */
export const MUD_L = (CAVITY.w * MUD_H * CAVITY.t) / 1e6;
export const WATER_L = (CAVITY.w * WATER_H * CAVITY.t) / 1e6;

/** One face of the anode, m²: 470 × 110 mm. */
export const ELECTRODE_M2 = (470 * 110) / 1e6;

/** Mud lying over the top edge of the anode, mm. */
export const ANODE_COVER = MUD_TOP - (-300 + 55);

/**
 * Weight of one filled panel, kg, from volumes and handbook densities:
 * glass 2.5, wet mud 1.6, water 1.0 kg/L; frame and fittings estimated.
 */
export function panelMassKg(): { glass: number; mud: number; water: number; frame: number; total: number } {
  const glass = (2 * 522 * 832 * 6 * 2.5) / 1e6;
  const mud = MUD_L * 1.6;
  const water = WATER_L;
  const frame = 4;
  return { glass, mud, water, frame, total: glass + mud + water + frame };
}

/** Water pressure on the glass at the bottom of the cavity, kPa. */
export const HEAD_KPA = ((MUD_H + WATER_H) / 1000) * 9.81;

export type Phase = 'Cut' | 'Prepare' | 'Glaze' | 'Test' | 'Fill' | 'Hang' | 'Commission';

export interface Step {
  id: string;
  phase: Phase;
  title: string;
  /** Hands-on minutes for one panel, and minutes it then sits unattended. Estimates. */
  minutes: number;
  waitMinutes?: number;
  /** Parts that join the assembly in this step. */
  adds: string[];
  tools: string[];
  consumables?: string[];
  /** What to do, in order. */
  how: string[];
  /** The step is done when this is true. */
  check: string;
  /** How sure the check's threshold is. */
  checkBasis: EngBasis;
  caution?: string;
  /** Clean water is in the cavity during this step (the leak test). */
  fills?: 'water'[];
  /** The cell is wired and running from this step on. */
  live?: boolean;
}

export const STEPS: Step[] = [
  {
    id: 'frame', phase: 'Cut', title: 'Make the frame', minutes: 60, adds: ['frame'],
    tools: ['Mitre saw with a blade for aluminium', 'Drill press', 'M5 tap', 'Deburring tool', 'Engineer’s square'],
    how: ['Cut the channel to four lengths with mitred corners; join three with corner cleats and leave the top rail loose.', 'Drill the top rail for two clamps and two terminal posts, and the two sides for the hose barbs.', 'Deburr every hole and edge that glass or a seal will touch.'],
    check: 'Frame square to within 1 mm across the diagonals; the top rail screws on and off; no burr can be felt on any inside face.', checkBasis: 'design',
    caution: 'Aluminium swarf is sharp: goggles and gloves.',
  },
  {
    id: 'glass', phase: 'Cut', title: 'Order the glass, cut the seals', minutes: 30, adds: ['rear', 'front', 'spacer', 'lid'],
    tools: ['Steel rule and scalpel', 'Laser cutter or band saw for the acrylic lid', 'Drill, Ø16 mm'],
    how: ['Order both panes toughened and cut to size; toughened glass cannot be cut or drilled afterwards.', 'Cut the silicone spacer into two sides and a bottom, with holes for the two barbs.', 'Cut the acrylic lid and drill its fill port and vent.'],
    check: 'Both panes carry the toughening mark and are within 1 mm of size; the spacer pieces meet at the corners without a gap.', checkBasis: 'design',
    caution: 'Carry glass upright and wear cut-resistant gloves.',
  },
  {
    id: 'electrodes', phase: 'Prepare', title: 'Make the two electrodes', minutes: 45, waitMinutes: 720, adds: ['anode', 'anode-lead', 'cathode', 'cathode-lead'],
    tools: ['Scalpel', 'Blunt needle', 'Heat gun', 'Multimeter'], consumables: ['Ethanol', 'Deionised water', 'Heat-shrink sleeve'],
    how: ['Cut the graphite felt for the anode. Soak it overnight in ethanol, then rinse well, so it wets instead of trapping air.', 'Weave a titanium wire through the felt in at least six passes. Sleeve the wire from the felt upward so that only the felt is bare.', 'Cut the carbon felt and steel mesh for the cathode; fold the mesh round the felt and bring a second titanium wire off it.'],
    check: 'Less than 5 Ω from the free end of each wire to the far corner of its electrode.', checkBasis: 'assumed',
    caution: 'Ethanol: ventilation, no flame.',
  },
  {
    id: 'glaze', phase: 'Glaze', title: 'Glaze the cell', minutes: 60, waitMinutes: 4320, adds: ['barbs', 'leds'],
    tools: ['Flat bench with a blanket', 'Sealant gun', 'Glazing blocks', 'Two people'], consumables: ['Neutral-cure aquarium silicone', 'Isopropanol and lint-free cloth'],
    how: ['Wipe the sealing edges of both panes with isopropanol.', 'Lay the outer pane in the frame. Bed the three spacer pieces on it in silicone, with the two barbs through the sides and the light strips in their channels.', 'Bed the inner pane on the spacer and close the frame round it.', 'Tool a fillet of silicone into every inside corner. Leave it flat for three days.'],
    check: 'An unbroken bead of silicone is visible all the way round both panes, and it no longer smells of curing.', checkBasis: 'vendor',
    caution: 'Use only sealant sold as safe for aquaria; others contain fungicide that kills the culture.',
  },
  {
    id: 'leak', phase: 'Test', title: 'Leak and bulge test', minutes: 20, waitMinutes: 1440, adds: [], fills: ['water'],
    tools: ['Trestles', 'Straight edge and feeler gauge', 'Marker', 'Bucket and funnel'],
    how: ['Stand the panel upright on trestles over a tray and fill it with tap water to the working level.', 'Mark the level. Lay a straight edge across the middle of each pane and measure the bulge.', 'Leave for a day, then drain.'],
    check: 'Level unchanged after 24 hours, no bead of water anywhere outside, and each pane bulges by less than the limit the engineer sets.', checkBasis: 'assumed',
    caution: 'Glass under water pressure: stand to the side, not in front, while filling for the first time.',
  },
  {
    id: 'coil', phase: 'Test', title: 'Fit the coil', minutes: 30, adds: ['coil', 'clips'],
    tools: ['Tape measure', 'Isopropanol and cloth'], consumables: ['Silicone tube, 10 mm bore, two short lengths'],
    how: ['Stick the six clip mounts to the outer pane and leave the adhesive its curing time.', 'Seat the glass coil in the clips and join its two ends to the barbs with short silicone tubes.'],
    check: 'The coil cannot be moved by hand and neither joint drips when the coil is filled.', checkBasis: 'design',
    caution: 'A glass tube snaps if it is forced into a clip: open the clip, do not bend the glass.',
  },
  {
    id: 'mud', phase: 'Fill', title: 'Pack the mud and bury the anode', minutes: 45, adds: ['mud'],
    tools: ['Bucket and trowel', '5 mm sieve', 'Long wooden spatula', 'Gloves'], consumables: ['About 6 L of wet sediment from the site'],
    how: ['Collect dark, wet mud from below the surface of a pond, ditch or riverbank at the site, with permission. Note where and when.', 'Sieve out stones, shells and roots.', 'With the top rail off, spoon mud in to about 80 mm, lay the anode flat against the outer pane with its wire up the side, then fill to the mud line.', 'Tap the frame to let trapped air rise. Do not stir.'],
    check: `No air pocket visible through the glass, and at least 60 mm of mud over the top of the anode (the design gives ${ANODE_COVER} mm).`, checkBasis: 'literature',
    caution: 'Pond mud carries bacteria: gloves, wash hands, keep it off cuts.',
  },
  {
    id: 'water', phase: 'Fill', title: 'Add water, cathode and lid', minutes: 30, waitMinutes: 1440, adds: ['culture', 'posts'],
    tools: ['Jug and a saucer', 'Spanner for the posts'], consumables: ['About 12 L of water from the same site'],
    how: ['Pour the water slowly over a saucer held on the mud, so that the mud is not stirred up.', 'Hang the cathode 40 mm below the surface and lead its wire to the left post; the anode wire goes to the right post.', 'Fit the lid and screw the top rail down. Leave a day for the water to clear.'],
    check: 'A sharp line between mud and water after 24 hours, and no continuity between the two posts with a multimeter before the cell wakes: more than 1 kΩ.', checkBasis: 'assumed',
  },
  {
    id: 'hang', phase: 'Hang', title: 'Hang the panel', minutes: 40, adds: ['clamps', 'cables', 'film'],
    tools: ['Lifting trolley', 'Spirit level', 'Torque wrench', 'Two people'],
    how: ['Bolt the two clamps to the top rail.', 'Lift the panel on the trolley, attach the cables, and take the load slowly.', 'Level it, then apply the projection film to the outside of the inner pane.'],
    check: `Panel hangs plumb and level; every fastener at its stated torque; the load of about ${Math.round(panelMassKg().total)} kg is within what the engineer has signed off for each cable and for the ring.`, checkBasis: 'assumed',
    caution: 'A filled panel is a two-person lift with a trolley. Nobody stands under it.',
  },
  {
    id: 'wake', phase: 'Commission', title: 'Let the cell wake', minutes: 20, waitMinutes: 20160, adds: [],
    tools: ['Multimeter or data logger'],
    how: ['Switch on the edge lights on a timer, twelve hours on and twelve off.', 'Leave the posts unconnected and read the voltage between them once a day.', 'Wait. The microbes have to settle on the anode and the algae have to grow; it takes one to three weeks.'],
    check: 'The open-circuit voltage has risen and held between 0.3 and 0.8 V for three days.', checkBasis: 'literature',
    live: true,
  },
  {
    id: 'load', phase: 'Commission', title: 'Connect the load and the loop', minutes: 30, waitMinutes: 4320, adds: [],
    tools: ['Data logger', 'Resistor box', 'Peristaltic pump'],
    how: ['Connect a 1 kΩ resistor across the posts and log the voltage across it.', 'Start the pump so that water passes slowly through the coil and back.', 'Step the resistor from 10 kΩ down to 100 Ω, ten minutes a step, to find where the power is greatest.'],
    check: 'A steady voltage under load for three days, with the daily rise and fall of light and dark visible in the record.', checkBasis: 'assumed',
    live: true,
  },
];

export const PHASES: Phase[] = ['Cut', 'Prepare', 'Glaze', 'Test', 'Fill', 'Hang', 'Commission'];

/** Ids of the parts in place once steps 0..index are done. */
export function partsAt(index: number): string[] {
  return STEPS.slice(0, index + 1).flatMap((s) => s.adds);
}

/** The step a part is added in. */
export const stepOf = (partId: string) => STEPS.findIndex((s) => s.adds.includes(partId));

/** Hands-on and waiting time, minutes, for one panel. */
export function buildTime(): { hands: number; wait: number } {
  return { hands: STEPS.reduce((a, s) => a + s.minutes, 0), wait: STEPS.reduce((a, s) => a + (s.waitMinutes ?? 0), 0) };
}

/** Every tool named by any step, once. */
export const allTools = () => [...new Set(STEPS.flatMap((s) => s.tools))];

/** What the whole object needs: one panel's parts times the number of panels. */
export function orderFor(panels: number): { part: Part; total: number }[] {
  return PARTS.map((p) => ({ part: p, total: p.qty * panels }));
}

export interface OpenQuestion {
  id: string;
  title: string;
  /** What is assumed here, and why it is not settled. */
  sheet: string;
  here: string;
  why: string;
}

const mass = panelMassKg();

/** What has to be settled before anything is cut. */
export const OPEN_QUESTIONS: OpenQuestion[] = [
  { id: 'weight', title: 'A filled panel is heavy', sheet: 'Not on any drawing.', here: `About ${Math.round(mass.total)} kg a panel: ${mass.glass.toFixed(0)} kg of glass, ${mass.mud.toFixed(0)} kg of mud, ${mass.water.toFixed(0)} kg of water.`, why: `Seventy-two of them are about ${(Math.round((mass.total * 72) / 100) / 10).toFixed(1)} tonnes hung from a ceiling. The ring, the cables, the clamps and the building all need a structural engineer before this goes further. A smaller or thinner panel is the obvious lever.` },
  { id: 'glass', title: 'The glass thickness is a guess', sheet: 'Not on any drawing.', here: `6 mm toughened, with ${HEAD_KPA.toFixed(1)} kPa of water pressure at the bottom.`, why: 'A pane half a metre wide under that pressure will bulge, and a public piece may need laminated glass so that a break does not empty twelve litres onto the floor. Thickness and type are for a glazing engineer.' },
  { id: 'power', title: 'The cell gives very little power', sheet: 'The cabinet drawings promise 0.10 to 0.15 W a cell.', here: `Probably well under a milliwatt to a few milliwatts, from ${ELECTRODE_M2.toFixed(3)} m² of anode.`, why: 'Cells of this kind, an anode in mud and a cathode in the water above, are reported at tens of milliwatts per square metre of anode. That is enough to read with a meter and to log, not to light anything. Every light and projector is mains-fed.' },
  { id: 'oxygen', title: 'The algae make oxygen right above the mud', sheet: 'Not considered.', here: `${ANODE_COVER} mm of mud over the anode.`, why: 'With no membrane, only the mud keeps oxygen from the anode. Algae settling on the mud and photosynthesising there push oxygen downward. How deep the anode must lie for this mud is found by trying it.' },
  { id: 'gas', title: 'Mud makes gas', sheet: 'Not considered.', here: 'A vent with a carbon filter in the lid.', why: 'Sealed mud gives off methane and, if there is sulfate, hydrogen sulfide, which smells and is toxic in a closed room. Bubbles also lift the mud. The vent, the room ventilation and the mud source need thought before seventy-two panels share a hall.' },
  { id: 'film', title: 'The projection film may starve the algae', sheet: 'Not considered.', here: 'A clear film on the inner pane; edge lights inside.', why: 'Any film that catches a projector beam also scatters room light. Whether the edge lights alone keep the culture alive behind it is untested.' },
  { id: 'drawings', title: 'The drawing sheets still show the cabinet', sheet: 'MS-CAL-001 to 004 draw an oak cabinet of small two-chamber cells.', here: 'This page builds the hanging panel.', why: 'The sheets have not been redrawn. Until they are, they describe an earlier form of the piece.' },
];
