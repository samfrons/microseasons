'use client';

/**
 * The list of a long page's sections, kept in view under the site's menu bar
 * while the reader scrolls: the section being read is marked, and a thin line
 * shows how far down the page they are. On a narrow screen the list scrolls
 * sideways inside its own box and keeps the current section in sight.
 * Without script it is still a plain row of links.
 */
import { useEffect, useRef, useState } from 'react';

export interface RailItem {
  id: string;
  label: string;
}

export function SectionRail({ items, label = 'On this page' }: { items: RailItem[]; label?: string }) {
  const [current, setCurrent] = useState<string | null>(null);
  const scroller = useRef<HTMLOListElement>(null);
  const line = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      // The section whose top has passed the bars at the top of the screen.
      const mark = 150;
      let now: string | null = null;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top <= mark) now = it.id;
      }
      setCurrent(now);
      const doc = document.documentElement;
      const span = doc.scrollHeight - window.innerHeight;
      if (line.current) line.current.style.transform = `scaleX(${span > 0 ? Math.min(1, Math.max(0, window.scrollY / span)) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [items]);

  // Keep the current section's link in sight inside the sideways list.
  useEffect(() => {
    const box = scroller.current;
    if (!box || !current) return;
    const link = box.querySelector<HTMLElement>(`[data-rail="${current}"]`);
    if (!link) return;
    const left = link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ left: Math.max(0, left), behavior: calm ? 'auto' : 'smooth' });
  }, [current]);

  return (
    <nav aria-label={label} className="sticky top-16 z-40 border-b lg:top-20" style={{ background: 'rgba(255,255,255,0.94)', backdropFilter: 'blur(12px)', borderColor: 'var(--obs-line)' }}>
      <ol ref={scroller} className="obs-label relative flex gap-1 overflow-x-auto px-3 pr-10 [scrollbar-width:none] md:pl-8 [&::-webkit-scrollbar]:hidden">
        {items.map((it, i) => {
          const on = current === it.id;
          return (
            <li key={it.id} className="shrink-0">
              <a href={`#${it.id}`} data-rail={it.id} aria-current={on ? 'location' : undefined} className="group flex min-h-[48px] items-center whitespace-nowrap px-1">
                <span
                  className="flex items-center gap-2 rounded-full px-3 py-1.5 transition-colors group-hover:bg-[var(--obs-soft)] motion-reduce:transition-none"
                  style={on ? { background: 'var(--obs-acid)', color: '#000' } : undefined}
                >
                  <span style={{ color: on ? '#000' : 'var(--obs-3)' }}>{String(i + 1).padStart(2, '0')}</span>
                  {it.label}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
      {/* A fade at the right edge: more sections lie that way. */}
      <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10" style={{ background: 'linear-gradient(to right, rgba(255,255,255,0), #fff)' }} />
      <span ref={line} aria-hidden className="absolute inset-x-0 bottom-[-1px] block h-[2px] origin-left" style={{ background: 'var(--obs-ink)', transform: 'scaleX(0)' }} />
    </nav>
  );
}
