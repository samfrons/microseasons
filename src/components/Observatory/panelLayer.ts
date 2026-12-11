'use client';

/**
 * Which part of the panel is picked out. The drawing on the canvas and the
 * written account beside it are separate pieces of the page; this keeps them
 * on the same part, so clicking a number in the drawing opens its paragraph.
 */
import { useSyncExternalStore } from 'react';
import type { PanelLayer } from './PanelSchematic';

let current: PanelLayer | null = 'culture';
const heard = new Set<() => void>();
const listen = (f: () => void) => {
  heard.add(f);
  return () => {
    heard.delete(f);
  };
};
const read = () => current;

export function setPanelLayer(l: PanelLayer | null): void {
  current = l;
  heard.forEach((f) => f());
}

export function usePanelLayer(): [PanelLayer | null, (l: PanelLayer | null) => void] {
  return [useSyncExternalStore(listen, read, read), setPanelLayer];
}
