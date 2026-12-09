/**
 * /twin — the engineering sheets, and under them the design run through a
 * year. The year is worked out here, on the server, when the page is built:
 * the reader's device draws the numbers and does not compute them.
 */
import type { Metadata } from 'next';
import { calendarAnalysis, thinnestAirYears, trimmed } from '@/lib/analysis';
import { designChecks, type Venue } from '@/lib/bio';
import { history, RECENT } from '@/lib/history';
import { observatory, placeKeys } from '@/lib/observatory';
import type { TwinAnalysis } from '@/components/DigitalTwin/YearSection';
import TwinClient from './TwinClient';

export const metadata: Metadata = {
  title: 'Digital twin | Microseasons',
  description:
    'The 72-panel bioreactor calendar as engineering sheets: elevations, venue plan, process diagrams and parameters, with the design run through a year at four places and its claims checked against published cells.',
};

export default function TwinPage() {
  const venues: Venue[] = ['gallery', 'hall'];
  const analysis: TwinAnalysis = trimmed({
    places: placeKeys.map((key) => ({
      key,
      name: observatory.places[key].name,
      site: observatory.places[key].site,
      mine: observatory.places[key].kind === 'mine',
      station: history[key].station.name,
      stationKm: history[key].station.km,
      thinnestYears: thinnestAirYears(key),
      years: Object.fromEntries(venues.map((v) => [v, calendarAnalysis(key, v)])) as TwinAnalysis['places'][number]['years'],
    })),
    span: RECENT,
    checks: designChecks(),
  });
  return <TwinClient analysis={analysis} />;
}
