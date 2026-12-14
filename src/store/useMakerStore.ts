import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CalendarPlan, Climate, Holiday, Language, Nature, Past, Place, Season, SpanInfo } from '@/lib/almanac/types';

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
  | { status: 'running'; stage: Stage; plan: CalendarPlan | null; seasons: (Season | undefined)[]; /** Roughly how long it takes, once the server has said. */ minutes?: number };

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
  run: Run;
  setPlace: (place: Place | null) => void;
  setLanguage: (language: string) => void;
  setRun: (next: Run | ((run: Run) => Run)) => void;
  /** Read the records for the chosen place, unless they are already here or on their way. */
  loadRecords: (again?: boolean) => void;
}

const keyOf = (p: Place) => `${p.latitude},${p.longitude}`;

const ask = (place: Place, part: 'climate' | 'nature' | 'past') =>
  fetch('/api/calendar/portrait', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ place, part }) }).then((r) => r.json());

export const useMakerStore = create<MakerState>()(
  persist(
    (set, get) => ({
      place: null,
      language: '',
      recordsFor: '',
      basics: undefined,
      nature: undefined,
      natureNote: undefined,
      past: undefined,
      run: { status: 'idle' },
      setPlace: (place) => set({ place, language: '', run: { status: 'idle' } }),
      setLanguage: (language) => set({ language }),
      setRun: (next) => set((s) => ({ run: typeof next === 'function' ? next(s.run) : next })),
      loadRecords: (again = false) => {
        const { place, recordsFor } = get();
        if (!place) return;
        const key = keyOf(place);
        if (!again && recordsFor === key) return;
        set({ recordsFor: key, basics: undefined, nature: undefined, natureNote: undefined, past: undefined });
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
    }),
    { name: 'microseasons-maker', partialize: (s) => ({ place: s.place, language: s.language }) },
  ),
);
