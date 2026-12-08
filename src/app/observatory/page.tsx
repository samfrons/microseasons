import type { Metadata } from 'next';
import { Observatory } from '@/components/Observatory/Observatory';

export const metadata: Metadata = {
  title: 'Microseasons Observatory | Who gets to say what season it is?',
  description:
    'A prototype planetary observatory organised by place and by the 72 microseasons: what a satellite saw, what a model said, what people call these days, and what nobody observed, kept apart and labelled.',
};

export default function ObservatoryPage() {
  return <Observatory />;
}
