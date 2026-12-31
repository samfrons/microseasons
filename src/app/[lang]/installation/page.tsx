/**
 * /installation (was /schematics): how the object is built, every drawing of it, the numbers the
 * drawings rest on and the design run through a year. The year analysis is
 * worked out here on the server and handed to the page.
 */
import type { Metadata } from 'next';
import { calendarAnalysis, thinnestAirYears, trimmed } from '@/lib/analysis';
import { designChecks, type Venue } from '@/lib/bio';
import { history, RECENT } from '@/lib/history';
import { observatory, placeKeys } from '@/lib/observatory';
import type { TwinAnalysis } from '@/components/DigitalTwin/YearSection';
import SchematicsClient from './SchematicsClient';

export const metadata: Metadata = {
  title: 'The living installation | Microseasons',
  description:
    'A proposed room of 72 living panels of algae and mud, one for each five-day season: what it would be, then how a panel would be built, the drawings, the numbers behind them and the earlier designs. A design; nothing is built.',
};

export default function SchematicsPage() {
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
  return <SchematicsClient analysis={analysis} />;
}
