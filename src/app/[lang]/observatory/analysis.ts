import { placeAnalysis } from '@/lib/analysis';
import { placeKeys } from '@/lib/observatory';

/** The numbers for every place, worked out once when a page is built, so the reader's device draws them and does not compute them. */
export function allAnalysis() {
  return Object.fromEntries(placeKeys.map((k) => [k, placeAnalysis(k)])) as Record<(typeof placeKeys)[number], ReturnType<typeof placeAnalysis>>;
}
