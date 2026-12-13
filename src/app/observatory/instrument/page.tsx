import type { Metadata } from 'next';
import { InstrumentWithRecords } from '@/components/Observatory/InstrumentWithRecords';

export const metadata: Metadata = {
  title: 'Microseasons Observatory | Instrument',
  description: 'One screen: choose a place, a year between 801 and 2044 and one of the 72 microseasons, and see which records exist for it, what they say, and what is only inferred.',
};

export default function InstrumentPage() {
  return <InstrumentWithRecords />;
}
