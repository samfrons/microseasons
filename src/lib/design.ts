/**
 * The observatory's visual system, as values. The observatory itself reads
 * these from the `.obs` rules in app/globals.css; everything else on the site
 * (navigation, auth, loading) imports them from here so the site reads as one
 * thing. White ground, near-black ink, ONE acid accent, a soft grotesk for
 * titles (Hanken Grotesk), small uppercase IBM Plex Mono labels, pill chips,
 * hairline borders, no shadows. The accent is a fill, never text on white.
 */
import type { CSSProperties } from 'react';

export const INK = '#0b0b0b';
export const INK_2 = '#5c5c5c';
/** Placeholder-grade grey; use INK_2 for anything that must be read. */
export const INK_3 = '#9a9a9a';
export const LINE = '#e4e4e4';
export const SOFT = '#f4f4f2';
export const ACID = '#dfff3d';
export const WHITE = '#fff';
export const BLACK = '#000';

export const FONT_TITLE = 'var(--font-hanken), system-ui, sans-serif';
export const FONT_MONO = 'var(--font-plex-mono), ui-monospace, monospace';

export const RADIUS = { cell: 4, card: 16, pill: 999 } as const;

/** Small uppercase monospace label (.obs-label). */
export const monoLabel: CSSProperties = {
  fontFamily: FONT_MONO,
  fontSize: 11,
  lineHeight: 1.5,
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
};

/** The site menu's labels: larger and a step heavier than monoLabel, so they read cleanly at a glance. */
export const navLabel: CSSProperties = {
  ...monoLabel,
  fontSize: 13,
  fontWeight: 500,
  letterSpacing: '0.04em',
};

/** Title type (.obs-title). */
export const titleType: CSSProperties = {
  fontFamily: FONT_TITLE,
  fontWeight: 400,
  letterSpacing: '-0.035em',
  lineHeight: 0.98,
};

/** Outlined pill chip (.obs-chip). */
export const pillChip: CSSProperties = {
  ...monoLabel,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  padding: '3px 9px',
  borderRadius: RADIUS.pill,
  border: '1px solid currentColor',
  whiteSpace: 'nowrap',
};

/** Pill button (.obs-btn). */
export const pillButton: CSSProperties = {
  ...monoLabel,
  border: `1px solid ${INK}`,
  borderRadius: RADIUS.pill,
  padding: '6px 14px',
  background: 'transparent',
  color: INK,
};

/** Soft card (.obs-card). */
export const card: CSSProperties = {
  borderRadius: RADIUS.card,
  background: SOFT,
  padding: 24,
};

/** Section heading: a mono kicker over a grotesk title. */
export const sectionHeading: { kicker: CSSProperties; title: CSSProperties } = {
  kicker: { ...monoLabel, color: INK_2 },
  title: { ...titleType, color: INK },
};
