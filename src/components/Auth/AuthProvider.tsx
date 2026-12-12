'use client';

import { useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { useAuthStore } from '@/store/useAuthStore';
import { startAuthIfSignedIn } from './session';

// The sheet and the Supabase library are fetched when the sheet is first opened.
const AuthSheet = dynamic(() => import('./AuthSheet').then((m) => m.AuthSheet), { ssr: false });

/**
 * Sits around every page. It is deliberately small: it looks for a session
 * cookie, opens the sheet when the address asks for it (`/?signin=1&next=/account`
 * or `/?signin=failed`), and loads the sheet only once it is wanted.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const isOpen = useAuthStore((s) => s.isAuthModalOpen);
  const [sheetWanted, setSheetWanted] = useState(false);

  useEffect(() => {
    startAuthIfSignedIn();

    if (!isSupabaseConfigured()) return;
    const url = new URL(window.location.href);
    const signin = url.searchParams.get('signin');
    if (signin !== '1' && signin !== 'failed') return;
    const next = url.searchParams.get('next') ?? undefined;
    url.searchParams.delete('signin');
    url.searchParams.delete('next');
    window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    useAuthStore.getState().openAuthModal(next, signin === 'failed' ? 'failed' : null);
  }, []);

  useEffect(() => {
    if (isOpen) setSheetWanted(true);
  }, [isOpen]);

  return (
    <>
      {children}
      {sheetWanted && <AuthSheet />}
    </>
  );
}
