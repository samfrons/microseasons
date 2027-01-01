/**
 * An opened panel on the Observatory: /observatory/<season>/panel,
 * /drawing, /taken-apart[/<part>], /in-the-hall, each with an optional
 * /through-time. The same page as the season's own, opened where the address says.
 * There are over three thousand of these, so each is built the first time it is asked for.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Observatory } from '@/components/Observatory/Observatory';
import { microseasons } from '@/data/microseasons';
import { dateRange, slugOf } from '@/lib/seasons';
import { describeDetail, parseDetail } from '@/lib/panelAddress';
import { allAnalysis } from '../../analysis';

export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = { params: { season: string; detail: string[] } };
const find = (slug: string) => microseasons.find((m) => slugOf(m) === slug);

export function generateMetadata({ params }: Params): Metadata {
  const m = find(params.season);
  const d = parseDetail(params.detail);
  // Caught here, before the page starts to stream, so a wrong address answers 404 and not 200.
  if (!m || !d || !d.open) notFound();
  return {
    title: `${m.nameEn}, ${describeDetail(d)} (microseason ${m.id} of 72) | Microseasons Observatory`,
    description: `Panel ${m.id} of 72, ${dateRange(m)}: ${describeDetail(d)}. ${m.description.replace(/\.$/, '')}.`,
    alternates: { canonical: `/observatory/${params.season}/${params.detail.join('/')}` },
  };
}

export default function PanelPage({ params }: Params) {
  const m = find(params.season);
  const d = parseDetail(params.detail);
  if (!m || !d || !d.open) notFound();
  return <Observatory analysis={allAnalysis()} initialKo={m.id} initialDetail={d} />;
}
