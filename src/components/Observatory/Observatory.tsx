'use client';

/**
 * The observatory prototype: pick a place and one of the 72 microseasons and
 * read four layers that are never mixed. From above (a satellite's look, a
 * climate model), from below (soil, and a mud cell that does not exist yet),
 * from here (what people call these days), and what nothing observed. Every
 * item carries a chip saying what kind of thing it is. What a visitor adds
 * stays in their browser.
 *
 * This file holds the opening (the Instrument) and what the whole page shares:
 * the place, the microseason and the visitor's notes. The long read below is in
 * ObservatoryLongRead.tsx, drawn on the server but with its code fetched apart,
 * so the first screen does not wait for the sightings, soil and sources data.
 */
import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePlace } from './usePlace';
import { microseasons } from '@/data/microseasons';
import { slugOf } from '@/lib/seasons';
import { placeKeys, type PlaceKey } from '@/lib/observatory';
import type { PlaceAnalysis } from '@/lib/analysis';
import { NOTES_STORE, type Stance } from '@/lib/sources';
import { Instrument } from './Instrument';

const LongRead = dynamic(() => import('./ObservatoryLongRead'));

export type NoteKind = 'verdict' | 'name' | 'watch' | 'datum';
export interface Note {
  place: PlaceKey;
  ko: number;
  kind: NoteKind;
  value: string;
  at: string;
  /** For a note on a piece of data: which one, and the visitor's stance. */
  target?: string;
  stance?: Stance;
}

const STORE = NOTES_STORE;

export function Observatory({ analysis, initialKo }: { analysis: Record<PlaceKey, PlaceAnalysis>; initialKo?: number }) {
  const [place, setPlace] = usePlace();
  const [ko, setKo] = useState(initialKo ?? 1);
  const [notes, setNotes] = useState<Note[]>([]);

  // Open on the microseason that holds today's month and day.
  useEffect(() => {
    const now = new Date();
    const md = (now.getMonth() + 1) * 100 + now.getDate();
    const hit = microseasons.find((m) => {
      const a = m.startDate.month * 100 + m.startDate.day;
      const b = m.endDate.month * 100 + m.endDate.day;
      return a <= b ? md >= a && md <= b : md >= a || md <= b;
    });
    // A season page already names its season. An old link with ?ko= asks for one; otherwise open on today's.
    const asked = Number(new URLSearchParams(window.location.search).get('ko'));
    if (Number.isInteger(asked) && asked >= 1 && asked <= 72) setKo(asked);
    else if (initialKo === undefined && hit) setKo(hit.id);
    // A link can name any of the places, including the two the hall above does not offer.
    const where = new URLSearchParams(window.location.search).get('place');
    if (where && (placeKeys as readonly string[]).includes(where)) setPlace(where as PlaceKey);
    try {
      const saved = JSON.parse(localStorage.getItem(STORE) ?? '[]');
      if (Array.isArray(saved)) setNotes(saved);
    } catch {
      /* a blocked or corrupt store just means no saved notes */
    }
  }, []);

  // Keep the address bar on the season being read, without reloading or adding history entries.
  const addressReady = useRef(false);
  useEffect(() => {
    if (!addressReady.current) {
      addressReady.current = true;
      return;
    }
    const q = new URLSearchParams(window.location.search);
    q.delete('ko');
    if (place === 'berlin') q.delete('place');
    else q.set('place', place);
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `/observatory/${slugOf(microseasons[ko - 1])}${qs ? `?${qs}` : ''}${window.location.hash}`);
  }, [ko, place]);

  const save = useCallback((next: Note[]) => {
    setNotes(next);
    try {
      localStorage.setItem(STORE, JSON.stringify(next));
    } catch {
      /* private mode: keep it for this visit only */
    }
  }, []);

  const written = useMemo(() => Array.from(new Set(notes.filter((n) => n.place === place).map((n) => n.ko))), [notes, place]);

  return (
    <div className="obs">
      {/* ── The opening: the hall, the records beside it and the long timeline, on one screen ── */}
      <Instrument embedded ko={ko} onKo={setKo} place={place} onPlace={setPlace} written={written} />
      <LongRead analysis={analysis} place={place} setPlace={setPlace} ko={ko} setKo={setKo} notes={notes} save={save} />
    </div>
  );
}
