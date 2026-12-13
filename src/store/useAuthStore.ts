import { create } from 'zustand';
import type { User } from '@supabase/supabase-js';
import { safeNext } from '@/lib/supabase/safeNext';

/** Why the sheet was opened with a message already showing. */
export type AuthNotice = 'failed' | null;

interface AuthState {
  /** The signed-in person, or null. */
  user: User | null;
  /** True once we know whether anyone is signed in (instant when there is no session cookie). */
  isInitialized: boolean;

  isAuthModalOpen: boolean;
  /** The path to return to after signing in; null means the page the visitor is on. */
  authModalNext: string | null;
  authNotice: AuthNotice;

  setUser: (user: User | null) => void;
  setIsInitialized: (initialized: boolean) => void;
  /**
   * Open the sign-in sheet. `next` is the path to return to afterwards; leave it
   * out to return to the current page. Anything that is not a path on this site
   * (older callers passed words such as 'signup') is ignored.
   */
  openAuthModal: (next?: string, notice?: AuthNotice) => void;
  closeAuthModal: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isInitialized: false,
  isAuthModalOpen: false,
  authModalNext: null,
  authNotice: null,

  setUser: (user) => set({ user }),
  setIsInitialized: (isInitialized) => set({ isInitialized }),

  openAuthModal: (next, notice = null) =>
    set({
      isAuthModalOpen: true,
      authModalNext: typeof next === 'string' && next.startsWith('/') ? safeNext(next) : null,
      authNotice: notice,
    }),

  closeAuthModal: () => set({ isAuthModalOpen: false, authNotice: null }),
}));
