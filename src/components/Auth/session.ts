import { getBrowserClient, hasSessionCookie, isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';

let started = false;

/**
 * Start following who is signed in. The Supabase library is fetched here, so
 * this runs only for a visitor with a session cookie, or when the sign-in sheet
 * is opened. Safe to call again.
 */
export function startAuth(): void {
  const store = useAuthStore.getState();
  if (!isSupabaseConfigured()) {
    store.setIsInitialized(true);
    return;
  }
  if (started) return;
  started = true;
  getBrowserClient()
    .then((client) => {
      // Fires at once with the current session, then on every sign-in and sign-out.
      client.auth.onAuthStateChange((_event, session) => {
        const s = useAuthStore.getState();
        s.setUser(session?.user ?? null);
        s.setIsInitialized(true);
      });
    })
    .catch(() => {
      started = false;
      useAuthStore.getState().setIsInitialized(true);
    });
}

/** Called once when the page loads: look up the session only if there may be one. */
export function startAuthIfSignedIn(): void {
  if (!isSupabaseConfigured() || !hasSessionCookie()) {
    useAuthStore.getState().setIsInitialized(true);
    return;
  }
  startAuth();
}

export async function signOut(): Promise<void> {
  startAuth();
  const client = await getBrowserClient();
  // Even if the server cannot be reached, this clears the cookie on this device.
  await client.auth.signOut({ scope: 'local' });
  useAuthStore.getState().setUser(null);
}
