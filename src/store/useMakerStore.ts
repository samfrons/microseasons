import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Place } from '@/lib/almanac/types';

/**
 * The place a visitor picked on "make your own calendar", kept on their
 * device so it is still there when they come back from signing in.
 */
interface MakerState {
  place: Place | null;
  /** Language for the names; '' means "whatever is usual for the place". */
  language: string;
  setPlace: (place: Place | null) => void;
  setLanguage: (language: string) => void;
}

export const useMakerStore = create<MakerState>()(
  persist(
    (set) => ({
      place: null,
      language: '',
      setPlace: (place) => set({ place, language: '' }),
      setLanguage: (language) => set({ language }),
    }),
    { name: 'microseasons-maker' },
  ),
);
