'use client';

/**
 * The hall with Berlin's records, for /las. Kept in its own file so the
 * records and the three.js code arrive together, only when the hall is near.
 */
import Hall from '@/components/Observatory/Hall';
import { observatory } from '@/lib/observatory';
import type { LitMode } from '@/lib/hall';

export default function LasHallScene({ ko, mode, onPick, onReady, active }: { ko: number; mode: LitMode; onPick: (id: number) => void; onReady?: () => void; active?: boolean }) {
  return <Hall onReady={onReady} active={active} place={observatory.places.berlin} ko={ko} mode={mode} written={[]} walking={false} layout="rings" onPick={onPick} />;
}
