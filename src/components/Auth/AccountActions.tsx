'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { INK, INK_2, LINE, SOFT, monoLabel } from '@/lib/design';
import { signOut } from './session';

const button: React.CSSProperties = {
  ...monoLabel,
  fontSize: 13,
  fontWeight: 500,
  minHeight: 48,
  padding: '0 24px',
  whiteSpace: 'nowrap',
  color: INK,
  background: 'transparent',
  border: `1px solid ${INK}`,
  borderRadius: 999,
  cursor: 'pointer',
};

/** Sign out, and delete the account behind a confirm step. */
export function AccountActions() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function leave() {
    setBusy(true);
    await signOut().catch(() => {});
    router.push('/');
    router.refresh();
  }

  async function deleteAccount() {
    setBusy(true);
    setError(null);
    try {
      const client = await getBrowserClient();
      const { error: err } = await client.rpc('delete_my_account');
      if (err) throw err;
      await signOut().catch(() => {});
      // A full load, so nothing of the old session stays on the page.
      window.location.assign('/');
    } catch {
      setBusy(false);
      setError('We could not delete the account. Nothing was deleted. Try again in a moment.');
    }
  }

  return (
    <div className="mt-16 flex max-w-[760px] flex-col gap-10 border-t pt-10" style={{ borderColor: LINE }}>
      <div>
        <button type="button" onClick={leave} disabled={busy} style={button} className="hover:!bg-[#dfff3d]">
          Sign out
        </button>
      </div>

      <div>
        <h2 className="label" style={{ color: 'var(--ink-3)' }}>
          Delete my account
        </h2>
        {!confirming ? (
          <>
            <p className="mt-3 max-w-[56ch] text-[15px] leading-[1.6]" style={{ color: INK_2 }}>
              This removes your account and every calendar you saved. It cannot be undone.
            </p>
            <button type="button" onClick={() => setConfirming(true)} style={{ ...button, marginTop: 16 }}>
              Delete my account
            </button>
          </>
        ) : (
          <div role="alertdialog" aria-label="Confirm deleting your account" className="mt-3 max-w-[56ch] p-5" style={{ background: SOFT, border: `1px solid ${LINE}`, borderRadius: 16 }}>
            <p className="text-[16px] leading-[1.6]" style={{ color: INK }}>
              Delete your account and all of your calendars for good?
            </p>
            {error && (
              <p role="alert" className="mt-3 text-[15px] leading-[1.5]">
                {error}
              </p>
            )}
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" onClick={deleteAccount} disabled={busy} style={{ ...button, background: INK, color: '#fff' }}>
                {busy ? 'Deleting...' : 'Yes, delete everything'}
              </button>
              <button type="button" onClick={() => setConfirming(false)} disabled={busy} style={button}>
                Keep my account
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
