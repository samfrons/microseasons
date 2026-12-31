import { calendar } from './calendar';
import { chrome } from './chrome';

/** English sets the shape: a German key that is missing is an error when the site is built. */
export const dictionary = { calendar, chrome };
export type Dictionary = typeof dictionary;
