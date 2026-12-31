import type { Metadata } from 'next';
import { Observatory } from '@/components/Observatory/Observatory';
import { allAnalysis } from './analysis';

export const metadata: Metadata = {
  title: 'Microseasons Observatory | Who gets to say what season it is?',
  description:
    'A prototype planetary observatory organised by place and by the 72 microseasons: what a satellite saw, what a model said, what people call these days, and what nobody observed, kept apart and labelled. Three city sites, the ground of a closed coal mine and a farming hamlet on the Atlantic shore.',
};

export default function ObservatoryPage() {
  return <Observatory analysis={allAnalysis()} />;
}
