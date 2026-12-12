'use client';

/**
 * The Instrument on its own page opens with a panel's details showing, so the
 * long records are bundled with the page rather than fetched after it opens.
 */
import { Instrument } from './Instrument';
import * as records from './instrumentRecords';

export function InstrumentWithRecords() {
  return <Instrument records={records} />;
}
