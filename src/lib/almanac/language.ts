/**
 * The language a place's calendar is offered in first: the most widely spoken
 * language of its country. It is only a starting point; the visitor can type
 * another. The code is also what the sightings service takes for common names.
 */
import type { Language } from './types';

const BY_COUNTRY: Record<string, [string, string]> = {
  AR: ['es', 'Spanish'], AT: ['de', 'German'], AU: ['en', 'English'], BE: ['nl', 'Dutch'], BG: ['bg', 'Bulgarian'],
  BO: ['es', 'Spanish'], BR: ['pt', 'Portuguese'], CA: ['en', 'English'], CH: ['de', 'German'], CL: ['es', 'Spanish'],
  CN: ['zh', 'Chinese'], CO: ['es', 'Spanish'], CR: ['es', 'Spanish'], CU: ['es', 'Spanish'], CZ: ['cs', 'Czech'],
  DE: ['de', 'German'], DK: ['da', 'Danish'], DO: ['es', 'Spanish'], EC: ['es', 'Spanish'], EE: ['et', 'Estonian'],
  EG: ['ar', 'Arabic'], ES: ['es', 'Spanish'], FI: ['fi', 'Finnish'], FR: ['fr', 'French'], GB: ['en', 'English'],
  GR: ['el', 'Greek'], GT: ['es', 'Spanish'], HK: ['zh', 'Chinese'], HR: ['hr', 'Croatian'], HU: ['hu', 'Hungarian'],
  ID: ['id', 'Indonesian'], IE: ['en', 'English'], IL: ['he', 'Hebrew'], IN: ['hi', 'Hindi'], IR: ['fa', 'Persian'],
  IS: ['is', 'Icelandic'], IT: ['it', 'Italian'], JP: ['ja', 'Japanese'], KE: ['sw', 'Swahili'], KR: ['ko', 'Korean'],
  LT: ['lt', 'Lithuanian'], LU: ['fr', 'French'], LV: ['lv', 'Latvian'], MA: ['ar', 'Arabic'], MX: ['es', 'Spanish'],
  MY: ['ms', 'Malay'], NL: ['nl', 'Dutch'], NO: ['nb', 'Norwegian'], NZ: ['en', 'English'], PE: ['es', 'Spanish'],
  PH: ['en', 'English'], PL: ['pl', 'Polish'], PT: ['pt', 'Portuguese'], PY: ['es', 'Spanish'], RO: ['ro', 'Romanian'],
  RS: ['sr', 'Serbian'], RU: ['ru', 'Russian'], SA: ['ar', 'Arabic'], SE: ['sv', 'Swedish'], SG: ['en', 'English'],
  SI: ['sl', 'Slovenian'], SK: ['sk', 'Slovak'], TH: ['th', 'Thai'], TR: ['tr', 'Turkish'], TW: ['zh', 'Chinese'],
  UA: ['uk', 'Ukrainian'], US: ['en', 'English'], UY: ['es', 'Spanish'], VE: ['es', 'Spanish'], VN: ['vi', 'Vietnamese'],
  ZA: ['en', 'English'],
};

export function languageFor(countryCode: string): Language {
  const hit = BY_COUNTRY[countryCode.toUpperCase()];
  return hit ? { code: hit[0], name: hit[1] } : { code: 'en', name: 'English' };
}
