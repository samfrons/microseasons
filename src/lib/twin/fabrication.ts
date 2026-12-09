/**
 * How one calendar panel is built: its parts, the order they go together,
 * what each step needs, and the check that says the step is done.
 *
 * Written like an experiment protocol so that someone else could follow it.
 * Nothing here has been built: every dimension is a design value and every
 * duration an estimate. Where the stack disagrees with the parameter sheet
 * (MS-CAL-001) the disagreement is listed in OPEN_QUESTIONS, not hidden.
 *
 * Geometry is in millimetres. x is across the panel, y up, z from the back of
 * the housing (0) to the front (95).
 */
import type { EngBasis } from '@/lib/twin/spec';

export const PANEL = { w: 180, h: 110, d: 95, wall: 8 } as const;
/** The cassette that slides into the housing. */
export const CASSETTE = { w: 164, h: 94, wall: 7 } as const;

export type PartShape = 'housing' | 'plate' | 'frame' | 'sheet' | 'block' | 'rods' | 'barbs' | 'strip' | 'wire' | 'port';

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
  shape: PartShape;
  /** Outer size across and up, mm. */
  w: number;
  h: number;
  /** Where it sits along z: start and thickness, mm. Several entries for a part used more than once. */
  at: { z: number; t: number }[];
  /** Wall of a frame, mm. */
  wall?: number;
  /** Row of MS-CAL-001 this part answers to, if any. */
  param?: string;
}

export const PARTS: Part[] = [
  { id: 'housing', n: 1, name: 'Housing', material: 'Oak, oiled', spec: '180 × 110 × 95 mm, 8 mm wall, open front and back', qty: 1, basis: 'design', role: 'Carries the cassette, hides the wiring, joins the neighbouring panels.', shape: 'housing', w: 180, h: 110, at: [{ z: 0, t: 91.2 }], wall: 8, param: 'geom.panel-d' },
  { id: 'back', n: 2, name: 'Back plate', material: 'Cast acrylic (PMMA)', spec: '164 × 94 × 6 mm, 8 holes Ø4.5, 2 cable glands', qty: 1, basis: 'design', role: 'Closes the anode chamber and takes the clamping load.', shape: 'plate', w: 164, h: 94, at: [{ z: 18, t: 6 }] },
  { id: 'gasket', n: 3, name: 'Gasket', material: 'Silicone sheet, 40 Shore A', spec: '164 × 94 mm frame, 7 mm wide; three at 1 mm, one at 2 mm', qty: 4, basis: 'design', role: 'Seals every joint that holds liquid.', shape: 'frame', w: 164, h: 94, wall: 7, at: [{ z: 24, t: 1 }, { z: 45, t: 1 }, { z: 46.2, t: 1 }, { z: 80.2, t: 2 }] },
  { id: 'anode-frame', n: 4, name: 'Anode chamber frame', material: 'Cast acrylic (PMMA)', spec: '164 × 94 × 20 mm, 7 mm wall; holds 0.24 L', qty: 1, basis: 'design', role: 'The sealed, oxygen-free chamber the anode microbes live in.', shape: 'frame', w: 164, h: 94, wall: 7, at: [{ z: 25, t: 20 }] },
  { id: 'anode', n: 5, name: 'Anode', material: 'Graphite felt', spec: '150 × 80 × 5 mm', qty: 1, basis: 'design', role: 'Where microbes oxidise acetate and hand over electrons. The negative terminal.', shape: 'block', w: 150, h: 80, at: [{ z: 32, t: 5 }], param: 'ec.anode' },
  { id: 'anode-lead', n: 6, name: 'Anode current collector', material: 'Titanium wire, grade 1', spec: 'Ø0.5 mm, woven through the felt, out through a gland', qty: 1, basis: 'design', role: 'Carries current out without corroding in the anolyte. Copper would dissolve.', shape: 'wire', w: 150, h: 80, at: [{ z: 20, t: 14 }] },
  { id: 'septum', n: 7, name: 'Sample port', material: 'Butyl rubber septum in a PVDF fitting', spec: 'Ø13 mm, upper corner of the back plate, reached from behind', qty: 1, basis: 'design', role: 'Fill, feed and sample the anolyte by syringe without letting air in.', shape: 'port', w: 13, h: 13, at: [{ z: 10, t: 9 }] },
  { id: 'membrane', n: 8, name: 'Membrane', material: 'Nafion 117', spec: '164 × 94 mm, 183 µm', qty: 1, basis: 'vendor', role: 'Keeps oxygen and algae out of the anode chamber while letting ions through to close the circuit.', shape: 'sheet', w: 164, h: 94, at: [{ z: 46, t: 0.2 }], param: 'ec.membrane' },
  { id: 'cathode', n: 9, name: 'Cathode', material: 'Carbon cloth with 0.5 mg/cm² Pt/C on a titanium mesh', spec: '150 × 80 mm active, catalyst side to the culture', qty: 1, basis: 'design', role: 'Where oxygen made by the algae is reduced. The positive terminal.', shape: 'sheet', w: 164, h: 94, at: [{ z: 47.2, t: 1 }], param: 'ec.cathode' },
  { id: 'pbr-frame', n: 10, name: 'Culture chamber frame', material: 'Cast acrylic (PMMA)', spec: '164 × 94 × 32 mm, 7 mm wall; holds 0.38 L; LED channel in the top edge', qty: 1, basis: 'design', role: 'The window of living algae the visitor reads.', shape: 'frame', w: 164, h: 94, wall: 7, at: [{ z: 48.2, t: 32 }], param: 'hyd.culture-per-panel' },
  { id: 'barbs', n: 11, name: 'Hose barbs', material: 'PVDF', spec: 'For 6 mm bore tube; inlet low on one side, outlet high on the other, through the housing wall', qty: 2, basis: 'design', role: 'Culture in at the bottom, out at the top, so bubbles leave with the flow.', shape: 'barbs', w: 180, h: 94, at: [{ z: 60, t: 8 }], param: 'hyd.tubing-id' },
  { id: 'edge-led', n: 12, name: 'Edge light', material: 'Warm-white SMD strip, 2700 K, CRI 90 or better', spec: '150 mm, 0.5 W, 12 V, in the channel of the culture frame', qty: 1, basis: 'vendor', role: 'Lights the culture from its edge. Mains-fed through the bus; the cell does not power it.', shape: 'strip', w: 150, h: 4, at: [{ z: 58, t: 12 }], param: 'light.backlight-per-panel' },
  { id: 'glass', n: 13, name: 'Window', material: 'Low-iron float glass', spec: '164 × 94 × 4 mm, edges arrised', qty: 1, basis: 'design', role: 'The front of the culture chamber. Low-iron so the green is not shifted.', shape: 'plate', w: 164, h: 94, at: [{ z: 82.2, t: 4 }] },
  { id: 'clamp', n: 14, name: 'Front clamp frame', material: 'Cast acrylic (PMMA)', spec: '164 × 94 × 5 mm, 12 mm wide, 8 holes Ø4.5', qty: 1, basis: 'design', role: 'Spreads the clamping load round the edge of the glass.', shape: 'frame', w: 164, h: 94, wall: 12, at: [{ z: 86.2, t: 5 }] },
  { id: 'rods', n: 15, name: 'Tie rods', material: 'Nylon 6.6 threaded rod with nuts and washers', spec: 'M4 × 80 mm', qty: 8, basis: 'design', role: 'Clamp the stack. Nylon so that no metal bridges the two electrodes.', shape: 'rods', w: 164, h: 94, at: [{ z: 12, t: 79.2 }] },
  { id: 'bezel', n: 16, name: 'Bezel', material: 'Oak, oiled', spec: '180 × 110 × 3.8 mm, 12 mm wide', qty: 1, basis: 'design', role: 'Covers the clamp frame and the rod ends.', shape: 'frame', w: 180, h: 110, wall: 12, at: [{ z: 91.2, t: 3.8 }] },
  { id: 'day-strip', n: 17, name: 'Day strip', material: 'PCB with one LED per day and a brass button', spec: '150 × 8 mm, 4 to 7 LEDs', qty: 1, basis: 'design', role: 'Marks which of the five days it is. The button is the only thing a visitor presses.', shape: 'strip', w: 150, h: 8, at: [{ z: 88, t: 3 }], param: 'geom.control-strip' },
];

export const part = (id: string) => PARTS.find((p) => p.id === id) as Part;

/** Liquid a chamber frame holds, litres, from its inner size. */
export function chamberLitres(p: Part): number {
  const wall = p.wall ?? 0;
  return ((p.w - 2 * wall) * (p.h - 2 * wall) * p.at[0].t) / 1e6;
}

/** Active face of each electrode, m²: 150 × 80 mm. */
export const ELECTRODE_M2 = (150 * 80) / 1e6;

/** Depth the stack takes inside the housing, mm, and what is left behind it for wiring. */
export function stackDepth(): { from: number; to: number; rearVoid: number } {
  const layers = PARTS.filter((p) => p.shape !== 'housing' && p.shape !== 'rods' && p.shape !== 'wire' && p.shape !== 'port').flatMap((p) => p.at);
  const from = Math.min(...layers.map((l) => l.z));
  const to = Math.max(...layers.map((l) => l.z + l.t));
  return { from, to, rearVoid: from };
}

export type Phase = 'Cut' | 'Prepare' | 'Stack' | 'Test' | 'Fit' | 'Commission';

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
  /** Liquids present from this step on. */
  fills?: ('water' | 'anolyte' | 'culture')[];
  /** The cell is wired and running from this step on. */
  live?: boolean;
}

export const STEPS: Step[] = [
  {
    id: 'cut-acrylic', phase: 'Cut', title: 'Cut the acrylic', minutes: 40, adds: ['back', 'anode-frame', 'pbr-frame', 'clamp'],
    tools: ['Laser cutter or CNC router', 'Drill press, Ø4.5 and Ø10.5 bits', 'Deburring tool', 'Calipers'],
    how: ['Cut the back plate, the two chamber frames and the clamp frame from cast acrylic sheet. Cast, not extruded: extruded sheet crazes at the cut.', 'Drill the eight tie-rod holes through all four as one stack, so they line up.', 'Drill and tap the port holes in the chamber frames; mill the LED channel in the top edge of the culture frame.', 'Flame-polish or sand the sealing faces flat.'],
    check: 'Every part within 0.2 mm of size; sealing faces flat against a straight edge; a tie rod passes through all four parts.', checkBasis: 'design',
    caution: 'Acrylic dust and laser fume: extraction on.',
  },
  {
    id: 'cut-soft', phase: 'Cut', title: 'Cut gaskets, glass and oak', minutes: 35, adds: ['gasket', 'glass', 'housing', 'bezel'],
    tools: ['Steel rule and scalpel, or the laser cutter', 'Glass cutter and arrising stone, or order cut to size', 'Table saw, router'],
    how: ['Cut four silicone frames, punching the eight rod holes with the back plate as a template.', 'Cut the window, or order it cut, and take the sharpness off every edge.', 'Make the oak housing and bezel; oil and leave to cure before anything wet goes near them.'],
    check: 'Gaskets lie flat with no nicks on the inner edge; the cassette parts slide into the housing with about 0.5 mm to spare.', checkBasis: 'design',
    caution: 'Fresh-cut glass edges cut skin; wear gloves until they are arrised.',
  },
  {
    id: 'membrane', phase: 'Prepare', title: 'Condition the membrane', minutes: 25, waitMinutes: 240, adds: ['membrane'],
    tools: ['Hotplate', 'Four glass beakers', 'Plastic tweezers', 'Fume hood'], consumables: ['3 % hydrogen peroxide', '0.5 M sulfuric acid', 'Deionised water'],
    how: ['Cut the Nafion to size with clean scissors, handling it by the edges.', 'Hold for one hour each at about 80 °C in: hydrogen peroxide, deionised water, sulfuric acid, deionised water.', 'Store in deionised water. It must go into the stack wet; a membrane that dries shrinks and wrinkles.'],
    check: 'Membrane clear, flat and fully wetted, with no pinholes against a light.', checkBasis: 'literature',
    caution: 'Hot acid and peroxide: goggles, gloves, lab coat, fume hood. Add acid to water.',
  },
  {
    id: 'anode', phase: 'Prepare', title: 'Make the anode', minutes: 30, waitMinutes: 720, adds: ['anode', 'anode-lead'],
    tools: ['Scalpel', 'Blunt needle', 'Multimeter'], consumables: ['Acetone or ethanol', 'Deionised water'],
    how: ['Cut the graphite felt to 150 × 80 mm.', 'Soak overnight in acetone or ethanol, then rinse well in deionised water, so the felt wets instead of floating.', 'Weave the titanium wire through the felt in a zigzag of at least six passes; leave 150 mm free.'],
    check: 'Less than 5 Ω between the free end of the wire and any corner of the felt.', checkBasis: 'assumed',
    caution: 'Solvent: ventilation, no flame.',
  },
  {
    id: 'cathode', phase: 'Prepare', title: 'Make the cathode', minutes: 30, adds: ['cathode'],
    tools: ['Scissors', 'Multimeter'], consumables: ['Carbon cloth pre-coated with Pt/C, 0.5 mg/cm²', 'Titanium mesh and wire'],
    how: ['Cut the coated carbon cloth and the titanium mesh to 164 × 94 mm.', 'Lay the cloth on the mesh with the catalyst side up; fold the mesh tab over the edge of the cloth and bring a wire off it.', 'Mark the catalyst side on the tab so it is not put in backwards.'],
    check: 'Less than 5 Ω from the wire to the far corner of the cloth; catalyst side marked.', checkBasis: 'assumed',
    caution: 'Do not touch the catalyst face.',
  },
  {
    id: 'stack-anode', phase: 'Stack', title: 'Stack the anode side', minutes: 15, adds: ['rods', 'septum'],
    tools: ['Flat bench', 'Two M4 spanners'],
    how: ['Stand the eight rods in the back plate, nuts and washers below.', 'Thread on: a 1 mm gasket, the anode chamber frame.', 'Seat the felt in the frame and bring its wire out through the gland in the back plate; tighten the gland.', 'Screw the septum fitting into the back plate.'],
    check: 'Felt sits flat and clear of the sealing face; the wire is gripped by the gland and does not turn.', checkBasis: 'design',
  },
  {
    id: 'stack-cell', phase: 'Stack', title: 'Close the cell', minutes: 20, adds: ['edge-led'],
    tools: ['Torque screwdriver, 0.2 to 1 N·m', 'Plastic tweezers'],
    how: ['Thread on: a 1 mm gasket, the wet membrane, a 1 mm gasket, the cathode with its catalyst side facing away from the membrane, the culture frame, the 2 mm gasket, the window, the clamp frame.', 'Run the nuts down finger-tight, then tighten in a star pattern in three passes.', 'Press the LED strip into its channel and bring its two wires out at the back.'],
    check: 'All eight nuts at the same torque; gaskets squeezed evenly all round; more than 1 MΩ between the two electrode wires while the cell is still dry.', checkBasis: 'assumed',
    caution: 'Acrylic and glass crack if one corner is tightened first. Start at 0.3 N·m; that figure is a starting guess, not a tested value.',
  },
  {
    id: 'leak', phase: 'Test', title: 'Leak test', minutes: 20, waitMinutes: 1440, adds: [], fills: ['water'],
    tools: ['Two syringes', 'Marker pen', 'Paper towel'], consumables: ['Deionised water', 'Food dye'],
    how: ['Fill the culture chamber with dyed water through the lower port and plug both ports; fill the anode chamber with clear water through the septum.', 'Mark both levels. Stand the cell on paper towel for 24 hours.', 'Drain both and rinse.'],
    check: 'Paper dry, both levels unchanged, and no dye in the anode chamber after 24 hours.', checkBasis: 'design',
    caution: 'A cell that weeps here will leak culture onto a gallery floor. Do not pass it.',
  },
  {
    id: 'fit', phase: 'Fit', title: 'Fit into the housing', minutes: 25, adds: ['barbs', 'day-strip'],
    tools: ['Screwdriver', 'Wire stripper', 'Ferrule crimper', 'Multimeter'], consumables: ['6 mm bore silicone tube', 'Ferrules, heat-shrink'],
    how: ['Slide the cassette into the oak housing from the front until the clamp frame is flush.', 'Screw the two hose barbs, with thread tape, through the holes in the housing sides into the culture frame.', 'Fix the day strip under the window and the bezel over the clamp frame.', 'Behind the cassette, join the anode wire to the negative bus, the cathode wire to the positive bus, and the two LED feeds to the 12 V bus.', 'Push the silicone tube onto the barbs: from the previous panel to the low barb, from the high barb to the next panel.'],
    check: 'Each LED lights from the 12 V bus; polarity of the cell wires checked against the bus markings; tubes cannot be pulled off by hand.', checkBasis: 'design',
    caution: 'The 12 V bus is the only powered thing here. The cell itself cannot give a shock.',
  },
  {
    id: 'charge', phase: 'Commission', title: 'Charge and inoculate', minutes: 30, adds: [], fills: ['anolyte', 'culture'],
    tools: ['Syringes and needles', 'Nitrogen line with a sparging stone', 'pH meter'], consumables: ['20 mM sodium acetate in 50 mM phosphate buffer, pH 7', 'Inoculum: effluent of a running cell, or anaerobic sediment', 'Chlorella vulgaris in BG-11'],
    how: ['Rinse both chambers with 70 % ethanol, then three times with sterile water.', 'Sparge the anolyte with nitrogen for 15 minutes; mix in one part inoculum to nine parts anolyte; fill the anode chamber through the septum until no gas is left.', 'Fill the culture chamber with Chlorella at an optical density of 0.4 to 0.9.'],
    check: 'Anode chamber full with no bubble; anolyte pH 6.8 to 7.2; culture evenly green.', checkBasis: 'literature',
    caution: 'Sediment and effluent carry unknown microbes. Gloves, and wash hands. Ethanol: no flame.',
  },
  {
    id: 'startup', phase: 'Commission', title: 'Start up and accept', minutes: 15, waitMinutes: 20160, adds: [], fills: ['anolyte', 'culture'], live: true,
    tools: ['Voltage logger or multimeter', '1 kΩ resistor', 'Resistor decade box'],
    how: ['Put a 1 kΩ resistor across the cell and log the voltage every ten minutes.', 'When the voltage falls back towards zero the acetate is spent: replace the anolyte through the septum. That is one cycle.', 'After three similar cycles, lift the resistor and read the open-circuit voltage; then step the resistance down to draw a polarisation curve.'],
    check: 'Three cycles in a row peaking within 10 % of each other, and an open-circuit voltage between 0.6 and 0.8 V.', checkBasis: 'literature',
    caution: 'Expect one to three weeks, longer if the room is cool. A cell that reads above about 1.1 V is a wiring or meter fault, not a good cell.',
  },
];

export const PHASES: Phase[] = ['Cut', 'Prepare', 'Stack', 'Test', 'Fit', 'Commission'];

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
  /** What the parameter sheet says, what the stack says, and why it matters. */
  sheet: string;
  here: string;
  why: string;
}

/** Where this build disagrees with MS-CAL-001 or with what the science allows. To be settled before anything is cut. */
export const OPEN_QUESTIONS: OpenQuestion[] = [
  { id: 'electrode-area', title: 'The electrodes on the sheet do not fit the panel', sheet: 'Anode 200 × 100 mm, 0.020 m².', here: '150 × 80 mm, 0.012 m².', why: 'The panel is 180 mm wide outside its frame. Either the panel grows or every current and power figure derived from 0.020 m² falls by 40 %.' },
  { id: 'power', title: 'The power on the sheet is above what such cells give', sheet: '0.10 to 0.15 W per cell; 7 to 11 W for the array.', here: 'At best about 0.01 to 0.04 W per cell.', why: 'The best acetate-fed bench cells reach roughly 1 to 3 W per m² of cathode. On 0.012 m² that is 12 to 36 mW, and a dissolved-oxygen cathode fed by algae will do worse than an air cathode. The lights are mains-fed either way.' },
  { id: 'backlight', title: 'A light behind the culture would be behind the cathode', sheet: 'Backlight, 0.5 W, behind the culture.', here: 'An LED strip in the top edge of the culture frame.', why: 'Carbon cloth is opaque. Light has to enter the culture from the edge or the front.' },
  { id: 'membrane-ions', title: 'The membrane will let the two chambers drift apart in pH', sheet: 'Nafion 117.', here: 'Nafion 117, with 50 mM buffer in the anolyte.', why: 'At neutral pH it is mostly sodium and potassium that cross, not protons. The anolyte acidifies and the culture side turns alkaline; each pH unit of difference costs about 59 mV. The buffer strength is a first guess.' },
  { id: 'torque', title: 'No clamping torque has been tested', sheet: 'Not given.', here: 'Start at 0.3 N·m.', why: 'Too little leaks, too much cracks acrylic or glass. Needs a trial stack.' },
  { id: 'series-loop', title: 'One culture loop through 72 panels shares every failure', sheet: 'A single loop in series through both faces.', here: 'Unchanged.', why: 'One leaking or contaminated panel drains or infects all of them. Isolation valves per row are not on the drawing.' },
];
