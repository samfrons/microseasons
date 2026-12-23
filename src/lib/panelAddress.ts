/**
 * The address of what is open on the Observatory, after the season's own
 * address. Every view of an opened panel has one, so it can be linked to,
 * bookmarked, and stepped back out of with the browser's Back button:
 *
 *   /observatory/safflowers-bloom                       the hall
 *   /observatory/safflowers-bloom/panel                 the panel on its own
 *   /observatory/safflowers-bloom/drawing               its drawing
 *   /observatory/safflowers-bloom/taken-apart           taken apart
 *   /observatory/safflowers-bloom/taken-apart/anode     ... with one part picked out
 *   /observatory/safflowers-bloom/in-the-hall           where it hangs
 *   .../through-time                                    on any of these: the "Through time" tab
 */
import { PARTS } from '@/lib/twin/fabrication';

export type PanelShow = 'own' | 'drawing' | 'apart' | 'hall';
export interface PanelDetail {
  open: boolean;
  show: PanelShow;
  /** A part picked out while the panel is taken apart. */
  part: string | null;
  tab: 'season' | 'time';
}

export const CLOSED: PanelDetail = { open: false, show: 'own', part: null, tab: 'season' };

const WORD: Record<PanelShow, string> = { own: 'panel', drawing: 'drawing', apart: 'taken-apart', hall: 'in-the-hall' };
// A Map, not a plain object: an address word such as "constructor" must not be taken for a view.
const SHOW = new Map(Object.entries(WORD).map(([k, v]) => [v, k as PanelShow]));
const TIME = 'through-time';
const PART_IDS = new Set(PARTS.map((p) => p.id));

/** The words after the season's address, e.g. ['taken-apart', 'anode']; none when no panel is open. */
export function detailSegments(d: PanelDetail): string[] {
  if (!d.open) return [];
  const out = [WORD[d.show]];
  if (d.show === 'apart' && d.part && PART_IDS.has(d.part)) out.push(d.part);
  if (d.tab === 'time') out.push(TIME);
  return out;
}

/** Reads those words back; null for anything that is not an address this page gives out. */
export function parseDetail(segments: string[] | undefined): PanelDetail | null {
  const s = [...(segments ?? [])];
  if (s.length === 0) return CLOSED;
  const show = SHOW.get(s.shift() as string);
  if (!show) return null;
  let part: string | null = null;
  if (show === 'apart' && s[0] && PART_IDS.has(s[0])) part = s.shift() as string;
  let tab: PanelDetail['tab'] = 'season';
  if (s[0] === TIME) {
    tab = 'time';
    s.shift();
  }
  return s.length ? null : { open: true, show, part, tab };
}

/** Every panel address after a season, for building the pages ahead of time. */
export function allDetailSegments(): string[][] {
  const views: PanelDetail[] = [];
  for (const show of Object.keys(WORD) as PanelShow[]) {
    for (const part of show === 'apart' ? [null, ...PART_IDS] : [null]) {
      for (const tab of ['season', 'time'] as const) views.push({ open: true, show, part, tab });
    }
  }
  return views.map(detailSegments);
}

/** A short phrase for the page title, e.g. "taken apart: Anode". */
export function describeDetail(d: PanelDetail): string {
  if (!d.open) return '';
  const what = { own: 'the panel', drawing: 'its drawing', apart: 'taken apart', hall: 'in the hall' }[d.show];
  const part = d.part ? `: ${PARTS.find((p) => p.id === d.part)?.name ?? d.part}` : '';
  return `${what}${part}${d.tab === 'time' ? ', through time' : ''}`;
}
