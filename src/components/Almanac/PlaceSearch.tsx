'use client';

/**
 * The one question the calendar-maker asks: where? A search box that lists
 * matching towns as you type, and a button that uses the device's location.
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { INK, INK_2, LINE, SOFT } from '@/lib/design';
import type { Place } from '@/lib/almanac/types';
import { ACID } from '@/lib/design';
import { button, field, label } from './ui';

const describe = (p: Place) => [p.region, p.country].filter(Boolean).join(', ');

export function PlaceSearch({ onPick, examples = [] }: { onPick: (place: Place) => void; /** Places offered as one-tap buttons under the box. */ examples?: Place[] }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  // Ask for matches a quarter of a second after the last keystroke.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      return;
    }
    const ctl = new AbortController();
    const timer = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch(`/api/calendar/places?q=${encodeURIComponent(q)}`, { signal: ctl.signal });
        const data = (await res.json()) as { places: Place[]; error?: string };
        setResults(data.places);
        setActive(0);
        setOpen(true);
        setNote(data.error ?? (data.places.length ? null : 'No town found by that name. Try the nearest larger one.'));
      } catch (e) {
        if ((e as Error).name !== 'AbortError') setNote('The place search did not answer. Try again in a moment.');
      } finally {
        setBusy(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      ctl.abort();
    };
  }, [query]);

  // A click outside closes the list.
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const pick = (p: Place) => {
    setOpen(false);
    setQuery('');
    setResults([]);
    setNote(null);
    onPick(p);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') setOpen(false);
    if (!open || !results.length) {
      if (e.key === 'Enter') {
        e.preventDefault();
        lookUp();
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(results[active]);
    }
  };

  /** The button beside the box, and Enter with no list open: look the name up and take its first match. */
  const lookUp = async () => {
    const q = query.trim();
    if (q.length < 2) {
      input.current?.focus();
      setNote('Type the name of your town first.');
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch(`/api/calendar/places?q=${encodeURIComponent(q)}`);
      const data = (await res.json()) as { places: Place[]; error?: string };
      if (data.places[0]) pick(data.places[0]);
      else setNote(data.error ?? 'No town found by that name. Try the nearest larger one.');
    } catch {
      setNote('The place search did not answer. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  };
  const go = () => (open && results.length ? pick(results[active]) : lookUp());

  const here = () => {
    if (!navigator.geolocation) {
      setNote('This browser cannot share its location. Type the name of your town instead.');
      return;
    }
    setBusy(true);
    setNote(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(`/api/calendar/places?lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`);
          const data = (await res.json()) as { places: Place[] };
          if (data.places[0]) pick(data.places[0]);
          else setNote('No town was found at your location. Type its name instead.');
        } catch {
          setNote('Your location could not be looked up. Type the name of your town instead.');
        } finally {
          setBusy(false);
        }
      },
      () => {
        setBusy(false);
        setNote('Location was not shared. Type the name of your town instead.');
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  return (
    <div ref={box} className="relative w-full max-w-[640px]">
      <label htmlFor={`${listId}-input`} style={{ ...label, color: INK_2, display: 'block', marginBottom: 8 }}>
        Your town or district
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          ref={input}
          id={`${listId}-input`}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && results.length ? `${listId}-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          placeholder="Oaxaca, Reykjavik, Cape Town"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length && setOpen(true)}
          onKeyDown={onKey}
          style={{ ...field, borderColor: INK }}
          className="min-w-0 flex-1"
        />
        <button type="button" onClick={go} disabled={busy} style={{ ...button, minHeight: 48, padding: '0 24px', background: ACID, opacity: busy ? 0.5 : 1 }}>
          Show my place →
        </button>
      </div>
      {open && results.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 right-0 z-20 mt-2 overflow-hidden"
          style={{ background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, listStyle: 'none', margin: '8px 0 0', padding: 4 }}
        >
          {results.map((p, i) => (
            <li
              key={`${p.latitude},${p.longitude}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(p);
              }}
              className="flex min-h-[44px] cursor-pointer flex-wrap items-baseline gap-x-3 px-3 py-2"
              style={{ borderRadius: 8, background: i === active ? SOFT : 'transparent', color: INK }}
            >
              <span style={{ fontSize: 17 }}>{p.name}</span>
              <span style={{ fontSize: 14, color: INK_2 }}>{describe(p)}</span>
            </li>
          ))}
        </ul>
      )}
      <p role="status" style={{ margin: '10px 0 0', minHeight: 22, fontSize: 14, color: INK_2 }}>
        {busy ? 'Looking…' : note}
      </p>
      {/* One row to swipe on a phone, so the box and its button stay in the first screen. */}
      <div className="-mx-1 mt-1 flex min-w-0 items-center gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible [&>*]:flex-none">
        <button type="button" onClick={here} disabled={busy} style={{ ...button, opacity: busy ? 0.5 : 1 }}>
          Use where I am
        </button>
        {examples.length > 0 && <span style={{ ...label, color: INK_2 }}>Or try</span>}
        {examples.map((p) => (
          <button key={p.name} type="button" onClick={() => pick(p)} style={{ ...button, background: '#fff' }}>
            {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}
