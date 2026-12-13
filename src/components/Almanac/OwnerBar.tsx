'use client';

/** What only a calendar's owner sees: who can open it, a link to copy, and delete. */
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { INK, INK_2, LINE } from '@/lib/design';
import { button, label, primary } from './ui';

export function OwnerBar({ id, isPublic: initial }: { id: string; isPublic: boolean }) {
  const router = useRouter();
  const [isPublic, setIsPublic] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  async function send(method: 'PATCH' | 'DELETE', body?: unknown) {
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/api/calendar/${id}`, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
      const d = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(d?.error ?? 'That did not work. Try again in a moment.');
      return true;
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'That did not work. Try again in a moment.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  const share = async () => {
    if (await send('PATCH', { isPublic: !isPublic })) setIsPublic(!isPublic);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('#')[0]);
      setNote('Link copied.');
    } catch {
      setNote(`Copy this address: ${window.location.href.split('#')[0]}`);
    }
  };
  const remove = async () => {
    if (await send('DELETE')) {
      router.push('/account');
      router.refresh();
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1400px] px-5 md:px-10 lg:px-14">
      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-3 py-5" style={{ borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
        <p className="min-w-0 flex-1 basis-[240px]" style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_2 }}>
          <span style={{ ...label, color: INK, display: 'block' }}>Your calendar</span>
          {isPublic ? 'Anyone with the link can read it.' : 'Only you can see it.'}
        </p>
        {asking ? (
          <>
            <span style={{ fontSize: 15, color: INK }}>Delete this calendar for good?</span>
            <button type="button" style={primary} disabled={busy} onClick={remove}>Yes, delete it</button>
            <button type="button" style={button} onClick={() => setAsking(false)}>Keep it</button>
          </>
        ) : (
          <>
            <button type="button" style={button} disabled={busy} aria-pressed={isPublic} onClick={share}>{isPublic ? 'Make it private' : 'Share by link'}</button>
            {isPublic && <button type="button" style={button} onClick={copy}>Copy link</button>}
            <button type="button" style={button} onClick={() => setAsking(true)}>Delete</button>
          </>
        )}
      </div>
      <p role="status" className="[overflow-wrap:anywhere]" style={{ margin: 0, minHeight: 28, paddingTop: 6, fontSize: 14, color: INK }}>{note}</p>
    </div>
  );
}
