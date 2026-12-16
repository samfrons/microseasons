import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CalendarPlan, Climate, Holiday, Language, Nature, Past, Place, Season, SpanInfo, Ties } from '@/lib/almanac/types';

/**
 * Everything "make your own calendar" needs to remember while the visitor is
 * on the site: the place they picked, what the records say about it, and how
 * far the writing has got. It lives outside the page so that it survives the
 * page being redrawn (signing in redraws it). Only the place and the language
 * are also kept on the device, so they are still there after an email link
 * opens the site in a new tab.
 */
export interface Basics {
  language: Language;
  spans: SpanInfo[];
  climate: Climate | null;
  holidays: Holiday[];
  error?: string;
}

export type Stage = 'gather' | 'plan' | 'write' | 'check' | 'save';

export type Run =
  | { status: 'idle' }
  | { status: 'error'; message: string }
  | { status: 'running'; stage: Stage; plan: CalendarPlan | null; seasons: (Season | undefined)[]; /** Entry numbers in the order they arrived, newest last. */ order: number[]; /** Roughly how long it takes, once the server has said. */ minutes?: number };

interface MakerState {
  place: Place | null;
  /** Language for the names; '' means "whatever is usual for the place". */
  language: string;
  /** Which place the records below belong to. */
  recordsFor: string;
  /** undefined: still being read; null: could not be read. */
  basics: Basics | null | undefined;
  nature: Nature | null | undefined;
  natureNote?: string;
  /** The same place's temperatures thirty years apart. undefined: still being read; null: could not be read. */
  past: Past | null | undefined;
  /** The regions this place is tied to. undefined: not asked for yet, or still being read; null: could not be read. */
  ties: Ties | null | undefined;
  /** Which place the ties were asked for. */
  tiesFor?: string;
  run: Run;
  /** True while the place on show is the one the page opens with, not one the visitor chose. It is not kept on the device. */
  example: boolean;
  setPlace: (place: Place | null) => void;
  /** Shows a place as an example: the page's own choice, until the visitor makes theirs. */
  showExample: (place: Place) => void;
  setLanguage: (language: string) => void;
  setRun: (next: Run | ((run: Run) => Run)) => void;
  /** Read the records for the chosen place, unless they are already here or on their way. */
  loadRecords: (again?: boolean) => void;
  /** Asked for only when the visitor reaches that part of the page: it is about ninety requests to free services. */
  loadTies: (again?: boolean) => void;
}

const keyOf = (p: Place) => `${p.latitude},${p.longitude}`;

const ask = (place: Place, part: 'climate' | 'nature' | 'past' | 'ties') =>
  fetch('/api/calendar/portrait', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ place, part }) }).then((r) => r.json());

export const useMakerStore = create<MakerState>()(
  persist(
    (set, get) => ({
      place: null,
      example: false,
      language: '',
      recordsFor: '',
      basics: undefined,
      nature: undefined,
      natureNote: undefined,
      past: undefined,
      ties: undefined,
      run: { status: 'idle' },
      setPlace: (place) => set({ place, example: false, language: '', run: { status: 'idle' } }),
      showExample: (place) => set({ place, example: true, language: '', run: { status: 'idle' } }),
      setLanguage: (language) => set({ language }),
      setRun: (next) => set((s) => ({ run: typeof next === 'function' ? next(s.run) : next })),
      loadRecords: (again = false) => {
        const { place, recordsFor } = get();
        if (!place) return;
        const key = keyOf(place);
        if (!again && recordsFor === key) return;
        set({ recordsFor: key, basics: undefined, nature: undefined, natureNote: undefined, past: undefined, ties: undefined, tiesFor: undefined });
        // An answer for a place the visitor has since moved on from is dropped.
        const current = () => get().recordsFor === key;
        ask(place, 'climate')
          .then((d: Basics) => current() && set({ basics: d.spans ? d : null }))
          .catch(() => current() && set({ basics: null }));
        ask(place, 'past')
          .then((d: { past: Past | null }) => current() && set({ past: d.past ?? null }))
          .catch(() => current() && set({ past: null }));
        ask(place, 'nature')
          .then((d: { nature: Nature | null; error?: string }) => current() && set({ nature: d.nature ?? null, natureNote: d.error }))
          .catch(() => current() && set({ nature: null, natureNote: 'Sightings of plants and animals could not be read just now.' }));
      },
      loadTies: (again = false) => {
        const { place, tiesFor } = get();
        if (!place) return;
        const key = keyOf(place);
        if (!again && tiesFor === key) return;
        set({ tiesFor: key, ties: undefined });
        const current = () => get().tiesFor === key;
        ask(place, 'ties')
          .then((d: { ties: Ties | null }) => current() && set({ ties: d.ties ?? null }))
          .catch(() => current() && set({ ties: null }));
      },
    }),
    { name: 'microseasons-maker', partialize: (s) => ({ place: s.example ? null : s.place, language: s.language }) },
  ),
);
