import type { Metadata } from 'next';
import { StandingCalendar } from '@/components/ObservatoryV2/StandingCalendar';

export const metadata: Metadata = {
  title: 'Microseasons Observatory v2 | The standing calendar',
  description:
    'A concept model of the calendar as one freestanding object: seventy-two landscape panels of living culture over mud, in a lit grid on an open steel stand. A design, not a record; nothing is built.',
};

export default function ObservatoryV2Page() {
  return <StandingCalendar />;
}
