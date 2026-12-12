'use client';

import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { safeNext } from '@/lib/supabase/safeNext';
import { useAuthStore } from '@/store/useAuthStore';
import { ACID, BLACK, INK, INK_2, LINE, RADIUS, SOFT, monoLabel, titleType } from '@/lib/design';
import { startAuth } from './session';

const GOOGLE_ON = process.env.NEXT_PUBLIC_AUTH_GOOGLE === '1';

const CSS = `
.ms-sheet{padding:0;border:0;background:#fff;color:${INK};width:100%;max-width:26rem;max-height:calc(100dvh - 0.5rem);margin:auto auto 0;border-radius:20px 20px 0 0;overflow:auto;overscroll-behavior:contain}
.ms-sheet::backdrop{background:rgba(11,11,11,.42)}
@media (min-width:640px){.ms-sheet{margin:auto;border-radius:20px}}
.ms-sheet[open]{animation:ms-sheet-in .22s ease-out}
.ms-sheet[open]::backdrop{animation:ms-sheet-fade .22s ease-out}
@keyframes ms-sheet-in{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}
@keyframes ms-sheet-fade{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.ms-sheet[open],.ms-sheet[open]::backdrop{animation:none}}
.ms-sheet input:focus-visible,.ms-sheet button:focus-visible{outline:2px solid ${INK};outline-offset:2px}
`;

const field: React.CSSProperties = {
  width: '100%',
  minHeight: 48,
  padding: '0 14px',
  fontSize: 16, // 16px stops iPhones zooming the page when the field is tapped
  color: INK,
  background: '#fff',
  border: `1px solid ${INK}`,
  borderRadius: 10,
};
const primary: React.CSSProperties = {
  ...monoLabel,
  fontSize: 13,
  fontWeight: 500,
  width: '100%',
  minHeight: 48,
  whiteSpace: 'nowrap',
  color: BLACK,
  background: ACID,
  border: `1px solid ${BLACK}`,
  borderRadius: RADIUS.pill,
  cursor: 'pointer',
};
const secondary: React.CSSProperties = {
  ...monoLabel,
  fontSize: 13,
  fontWeight: 500,
  width: '100%',
  minHeight: 48,
  whiteSpace: 'nowrap',
  color: INK,
  background: 'transparent',
  border: `1px solid ${INK}`,
  borderRadius: RADIUS.pill,
  cursor: 'pointer',
};
const linkButton: React.CSSProperties = {
  minHeight: 44,
  padding: '0 4px',
  fontSize: 14,
  color: INK,
  background: 'transparent',
  border: 0,
  textDecoration: 'underline',
  textUnderlineOffset: 3,
  cursor: 'pointer',
};

const FAILED = 'That sign-in link did not work. It may have been used already, or it has expired. Enter your email below to get a new one.';

/** The one place to sign in or make an account: an email address, no password. */
export function AuthSheet() {
  const { isAuthModalOpen, authModalNext, authNotice, closeAuthModal } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);
  const headingId = useId();
  const emailId = useId();
  const codeId = useId();

  const [step, setStep] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    startAuth();
  }, []);

  // Show and hide the native dialog (it traps focus, closes on Escape, and
  // blocks the page behind it). Start fresh each time it opens.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isAuthModalOpen && !dialog.open) {
      setStep('email');
      setCode('');
      setBusy(false);
      setError(authNotice === 'failed' ? FAILED : null);
      dialog.showModal();
      const before = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = before;
      };
    }
    if (!isAuthModalOpen && dialog.open) dialog.close();
  }, [isAuthModalOpen, authNotice]);

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  const next = () => safeNext(authModalNext ?? window.location.pathname + window.location.search);
  const callbackUrl = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next())}`;

  async function sendLink(e?: FormEvent) {
    e?.preventDefault();
    const address = email.trim();
    if (!address) return;
    setBusy(true);
    setError(null);
    try {
      const client = await getBrowserClient();
      const { error: err } = await client.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: callbackUrl(), shouldCreateUser: true },
      });
      if (err) {
        setError(
          err.status === 429 || /rate|seconds|too many/i.test(err.message)
            ? 'An email was sent to this address a moment ago. Wait a minute, then try again.'
            : 'We could not send the email. Check the address and try again.',
        );
      } else {
        setCode('');
        setStep('code');
      }
    } catch {
      setError('We could not reach the sign-in service. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function checkCode(e: FormEvent) {
    e.preventDefault();
    const token = code.replace(/\s/g, '');
    if (token.length !== 6) {
      setError('The code is six digits, from the same email.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const client = await getBrowserClient();
      const { error: err } = await client.auth.verifyOtp({ email: email.trim(), token, type: 'email' });
      if (err) {
        setError('That code did not work. It may have expired. Check the six digits, or go back and ask for a new email.');
      } else {
        const to = next();
        closeAuthModal();
        // Land on the page the visitor came from, with the page reading the new session.
        if (to !== pathname + window.location.search) router.push(to);
        router.refresh();
      }
    } catch {
      setError('We could not reach the sign-in service. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError(null);
    try {
      const client = await getBrowserClient();
      const { error: err } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: callbackUrl() } });
      if (err) throw err;
    } catch {
      setBusy(false);
      setError('We could not start sign-in with Google. Try the email link instead.');
    }
  }

  return (
    <>
      <style>{CSS}</style>
      <dialog
        ref={dialogRef}
        className="ms-sheet"
        aria-labelledby={headingId}
        onClose={() => closeAuthModal()}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeAuthModal();
        }}
      >
        <div style={{ padding: '24px 24px calc(24px + env(safe-area-inset-bottom))', position: 'relative' }}>
          <button
            type="button"
            onClick={() => closeAuthModal()}
            aria-label="Close"
            style={{ position: 'absolute', top: 8, right: 8, width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: 0, cursor: 'pointer', color: INK }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>

          {step === 'email' ? (
            <form onSubmit={sendLink} noValidate={false}>
              <h2 id={headingId} style={{ ...titleType, fontSize: 30, lineHeight: 1.05, margin: '0 40px 8px 0' }}>
                Sign in or make an account
              </h2>
              <p style={{ fontSize: 15, lineHeight: 1.5, color: INK_2, margin: '0 0 20px' }}>
                No password. We email you a link and a six-digit code, and that is how you get in. New here? The same email makes your account.
              </p>

              {error && (
                <p role="alert" style={{ fontSize: 14, lineHeight: 1.45, margin: '0 0 16px', padding: '10px 12px', background: SOFT, border: `1px solid ${LINE}`, borderRadius: 10 }}>
                  {error}
                </p>
              )}

              <label htmlFor={emailId} style={{ ...monoLabel, display: 'block', marginBottom: 6, color: INK_2 }}>
                Email
              </label>
              <input
                id={emailId}
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                autoFocus
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.org"
                style={{ ...field, marginBottom: 14 }}
              />
              <button type="submit" disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Sending...' : 'Email me a sign-in link'}
              </button>

              {GOOGLE_ON && (
                <>
                  <p style={{ ...monoLabel, textAlign: 'center', color: INK_2, margin: '14px 0' }}>or</p>
                  <button type="button" onClick={google} disabled={busy} style={secondary}>
                    Continue with Google
                  </button>
                </>
              )}
            </form>
          ) : (
            <form onSubmit={checkCode}>
              <h2 id={headingId} style={{ ...titleType, fontSize: 30, lineHeight: 1.05, margin: '0 40px 8px 0' }}>
                Check your inbox
              </h2>
              <p role="status" style={{ fontSize: 15, lineHeight: 1.5, color: INK_2, margin: '0 0 20px', overflowWrap: 'anywhere' }}>
                We sent an email to <strong style={{ color: INK }}>{email.trim()}</strong>. Open the link in it on this device. If you opened the email somewhere else, type the six-digit code from it here instead.
              </p>

              {error && (
                <p role="alert" style={{ fontSize: 14, lineHeight: 1.45, margin: '0 0 16px', padding: '10px 12px', background: SOFT, border: `1px solid ${LINE}`, borderRadius: 10 }}>
                  {error}
                </p>
              )}

              <label htmlFor={codeId} style={{ ...monoLabel, display: 'block', marginBottom: 6, color: INK_2 }}>
                Six-digit code
              </label>
              <input
                id={codeId}
                ref={codeRef}
                type="text"
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                style={{ ...field, marginBottom: 14, letterSpacing: '0.3em', textAlign: 'center', fontSize: 20 }}
              />
              <button type="submit" disabled={busy} style={{ ...primary, opacity: busy ? 0.6 : 1 }}>
                {busy ? 'Checking...' : 'Sign in with the code'}
              </button>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0 16px', marginTop: 8 }}>
                <button type="button" style={linkButton} disabled={busy} onClick={() => sendLink()}>
                  Send a new email
                </button>
                <button
                  type="button"
                  style={linkButton}
                  onClick={() => {
                    setStep('email');
                    setError(null);
                  }}
                >
                  Use a different email
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
