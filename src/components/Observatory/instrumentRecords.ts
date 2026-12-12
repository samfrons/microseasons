/**
 * The long records the Instrument reads once a panel is opened or the year
 * wheel is shown: station temperatures since the 1700s, the seasonal signs
 * since 812, satellite looks and species sightings. They weigh about 150 kB
 * compressed, so the Instrument fetches this module only when a visitor asks
 * for them; the closed cover on the homepage and the Observatory needs none.
 */
export { CEU, CHERRY, asSeasons, blackthorn, ceuAt, dateOfDoy, monthOfKo, signFor } from '@/lib/deeptime';
export { history, moment } from '@/lib/history';
export { PICTURE_ROOT, witnessed, witnessedIn } from '@/lib/place';
export { pictureFiles, ringPanels } from '@/lib/ring';
export { berlinSeasons } from '@/data/berlin';
