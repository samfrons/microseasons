'use client';

/**
 * Keeps a place on the page for something heavy and mounts it only when the
 * reader comes near, so its code and its records are not fetched by a visitor
 * who never scrolls that far. Until then a box of about the right height
 * stands in, so the page does not jump when the real thing arrives.
 *
 * `anchor` is the id the real thing will carry (for example "time"): the
 * stand-in carries it meanwhile, so a link to /page#time still lands in the
 * right place, and arriving on that link mounts the thing at once.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';

export function NearView({ children, anchor, minHeight = '80svh', margin = '1200px 0px', label }: { children: ReactNode; anchor?: string; minHeight?: number | string; margin?: string; /** Said in the stand-in, e.g. "The same five days, every year". */ label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wanted = () => !!anchor && window.location.hash === `#${anchor}`;
    if (wanted() || !('IntersectionObserver' in window)) {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: margin });
    io.observe(el);
    const onHash = () => wanted() && setNear(true);
    window.addEventListener('hashchange', onHash);
    return () => {
      io.disconnect();
      window.removeEventListener('hashchange', onHash);
    };
  }, [anchor, margin]);

  if (near) return <>{children}</>;
  return (
    <div ref={box} id={anchor} aria-busy="true" style={{ minHeight, scrollMarginTop: 90 }}>
      {label && <span className="sr-only">{label}: loads as you reach it.</span>}
    </div>
  );
}
