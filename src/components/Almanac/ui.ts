/** Small shared styles for the calendar-maker, built on the site's design values. */
import type { CSSProperties } from 'react';
import { FONT_MONO, INK, LINE, RADIUS } from '@/lib/design';

export const label: CSSProperties = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.6 };

/** A pill button tall enough to tap (44 px). */
export const button: CSSProperties = {
  ...label,
  fontSize: 12,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  minHeight: 44,
  padding: '0 20px',
  borderRadius: RADIUS.pill,
  border: `1px solid ${INK}`,
  background: 'transparent',
  color: INK,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
};

export const primary: CSSProperties = { ...button, background: INK, color: '#fff' };

export const field: CSSProperties = {
  width: '100%',
  minHeight: 48,
  padding: '0 16px',
  borderRadius: 12,
  border: `1px solid ${LINE}`,
  background: '#fff',
  color: INK,
  fontSize: 17,
  fontFamily: 'inherit',
};

export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
