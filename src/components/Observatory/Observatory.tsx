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
import { CLOSED, detailSegments, parseDetail, type PanelDetail } from '@/lib/panelAddress';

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

export function Observatory({ analysis, initialKo, initialDetail }: { analysis: Record<PlaceKey, PlaceAnalysis>; initialKo?: number; initialDetail?: PanelDetail }) {
  const [place, setPlace] = usePlace();
  const [ko, setKo] = useState(initialKo ?? 1);
  // What is open on the hall: told by the instrument as it changes, and sent back to it when Back or Forward moves the address.
  const [detail, setDetail] = useState<PanelDetail>(initialDetail ?? CLOSED);
  const [detailAsked, setDetailAsked] = useState<PanelDetail>(initialDetail ?? CLOSED);
  // The instrument reports what is open when it first appears too. The same view again changes nothing,
  // so the address is not rewritten while a place named in it (?place=kyoto) is still being fetched.
  const reportDetail = useCallback((d: PanelDetail) => setDetail((was) => (detailSegments(was).join('/') === detailSegments(d).join('/') ? was : d)), []);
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

  // Keep the address bar on the season being read and on what is open. Moving between seasons
  // rewrites the address in place; opening, closing or changing what is open adds a step to the
  // history, so Back steps out the way the visitor came in.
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
    const path = ['/observatory', slugOf(microseasons[ko - 1]), ...detailSegments(detail)].join('/');
    const next = `${path}${qs ? `?${qs}` : ''}`;
    if (next === `${window.location.pathname}${window.location.search}`) return;
    // Picking out another part of a panel taken apart rewrites the address too, rather than adding a step for each part.
    const view = (d: PanelDetail) => detailSegments({ ...d, part: null }).join('/');
    const sameDetail = view(parseDetail(window.location.pathname.split('/').slice(3)) ?? CLOSED) === view(detail);
    if (sameDetail) window.history.replaceState(window.history.state, '', `${next}${window.location.hash}`);
    else window.history.pushState(window.history.state, '', `${next}${window.location.hash}`);
  }, [ko, place, detail]);

  // Back and Forward: read the season and what is open from the address.
  useEffect(() => {
    const pop = () => {
      const [, , slug, ...rest] = window.location.pathname.split('/');
      const m = microseasons.find((x) => slugOf(x) === slug);
      if (m) setKo(m.id);
      const d = parseDetail(rest);
      if (d) {
        setDetail(d);
        setDetailAsked({ ...d });
      }
    };
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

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
      <Instrument embedded ko={ko} onKo={setKo} place={place} onPlace={setPlace} written={written} detail={detailAsked} onDetail={reportDetail} />
      <LongRead analysis={analysis} place={place} setPlace={setPlace} ko={ko} setKo={setKo} notes={notes} save={save} />
    </div>
  );
}
