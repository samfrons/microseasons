import { calendar } from './calendar';
import { chrome } from './chrome';
import { home } from './home';
import { about } from './about';
import { classroom } from './classroom';
import { common } from './common';

/** English sets the shape: a German key that is missing is an error when the site is built. */
export const dictionary = { about, calendar, chrome, classroom, common, home };
export type Dictionary = typeof dictionary;
