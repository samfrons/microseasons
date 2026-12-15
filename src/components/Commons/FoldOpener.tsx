'use client';

/**
 * Keeps folded sections (<details>, see Fold) from hiding what a reader asked
 * for. A link to `#id` opens every fold around that id and scrolls to it, on
 * arrival and on a click within the page. Printing opens all folds and shuts
 * them again afterwards. Mounted once, in the root layout.
 */
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

function reveal(hash: string) {
  let id = hash.replace(/^#/, '');
  try {
    id = decodeURIComponent(id);
  } catch {}
  if (!id) return;
  const target = document.getElementById(id);
  if (!target) return;
  let opened = false;
  for (let d = target.closest('details'); d; d = d.parentElement?.closest('details') ?? null) {
    if (!d.open) {
      d.open = true;
      opened = true;
    }
  }
  if (opened) target.scrollIntoView();
}

export function FoldOpener() {
  const pathname = usePathname();

  // On arrival at a page, after its content is in the document.
  useEffect(() => {
    const t = window.setTimeout(() => reveal(window.location.hash), 0);
    return () => window.clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const onHash = () => reveal(window.location.hash);
    // A click on a link to a place in this page does not always fire `hashchange`.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href*="#"]') as HTMLAnchorElement | null;
      if (!a || a.origin !== window.location.origin) return;
      const hash = a.hash;
      window.setTimeout(() => reveal(hash), 0);
      window.setTimeout(() => reveal(hash), 350);
    };
    const beforePrint = () => {
      document.querySelectorAll<HTMLDetailsElement>('details:not([open])').forEach((d) => {
        d.dataset.printOpened = '';
        d.open = true;
      });
    };
    const afterPrint = () => {
      document.querySelectorAll<HTMLDetailsElement>('details[data-print-opened]').forEach((d) => {
        d.open = false;
        delete d.dataset.printOpened;
      });
    };
    window.addEventListener('hashchange', onHash);
    document.addEventListener('click', onClick);
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('click', onClick);
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, []);

  return null;
}
