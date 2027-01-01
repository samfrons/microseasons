import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Observatory } from '@/components/Observatory/Observatory';
import { microseasons } from '@/data/microseasons';
import { dateRange, slugOf } from '@/lib/seasons';
import { allAnalysis } from '../analysis';

/** Only the 72 real seasons have a page; any other address is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return microseasons.map((m) => ({ season: slugOf(m) }));
}

const find = (slug: string) => microseasons.find((m) => slugOf(m) === slug);

export function generateMetadata({ params }: { params: { season: string } }): Metadata {
  const m = find(params.season);
  if (!m) return {};
  return {
    title: `${m.nameEn} (microseason ${m.id} of 72) | Microseasons Observatory`,
    description: `${m.description.replace(/\.$/, '')}, ${dateRange(m)}: what a satellite saw, what a model said, what people call these days, and what nobody observed, kept apart and labelled.`,
  };
}

export default function SeasonPage({ params }: { params: { season: string } }) {
  const m = find(params.season);
  if (!m) notFound();
  return <Observatory analysis={allAnalysis()} initialKo={m.id} />;
}
