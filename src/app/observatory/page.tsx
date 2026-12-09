import type { Metadata } from 'next';
import { Observatory } from '@/components/Observatory/Observatory';
import { placeAnalysis } from '@/lib/analysis';
import { placeKeys } from '@/lib/observatory';

export const metadata: Metadata = {
  title: 'Microseasons Observatory | Who gets to say what season it is?',
  description:
    'A prototype planetary observatory organised by place and by the 72 microseasons: what a satellite saw, what a model said, what people call these days, and what nobody observed, kept apart and labelled. Three city sites and the ground of a closed coal mine.',
};

export default function ObservatoryPage() {
  // Worked out once when the page is built, so the reader's device draws numbers and does not compute them.
  const analysis = Object.fromEntries(placeKeys.map((k) => [k, placeAnalysis(k)])) as Record<(typeof placeKeys)[number], ReturnType<typeof placeAnalysis>>;
  return <Observatory analysis={analysis} />;
}
