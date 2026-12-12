/**
 * The fixed spans the year analysis compares. Kept apart from lib/analysis.ts,
 * which reads the long station record, so a page that only labels its charts
 * with these spans does not carry that record to the browser.
 */

/** The two ends of the soil record that are compared: its first twenty years and its last. */
export const SOIL_EARLY: [number, number] = [1981, 2000];
export const SOIL_LATE: [number, number] = [2006, 2025];

/** Microseasons 18 to 48: early May to early October, when the ground is in leaf. */
export const LEAF_KO: [number, number] = [18, 48];
