'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaceKey } from '@/lib/observatory';

/**
 * The place a component shows, for a component that lets the reader pick one.
 * Works like useState, except that choosing a place first fetches that place's
 * ground records (satellite pixels and elevation, see lib/scales) and only
 * then changes the place. Everything below can so read `areas[place]` at once.
 * If the reader picks twice quickly, the last pick wins; if the fetch fails,
 * the place stays as it was and the next pick tries again.
 *
 * lib/scales is asked for only when a place is picked, not imported at the top:
 * it carries Berlin's records, which belong with the 3D views that draw them and
 * not in the code a page needs before it can start.
 */
export function usePlace<K extends PlaceKey = PlaceKey>(initial: K = 'berlin' as K): [K, (next: K) => void] {
  const [place, setShown] = useState<K>(initial);
  const wanted = useRef<K>(initial);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const setPlace = useCallback((next: K) => {
    wanted.current = next;
    import('@/lib/scales')
      .then((scales) => scales.loadArea(next))
      .then(
        () => {
          if (alive.current && wanted.current === next) setShown(next);
        },
        () => {},
      );
  }, []);
  return [place, setPlace];
}
