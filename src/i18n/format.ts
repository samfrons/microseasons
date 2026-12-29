/**
 * Puts values into a dictionary string: fill('{n} of 72', { n: 5 }). A slot, not
 * pieces of a sentence, so a translator can move it. An unknown slot stays
 * visible as {name} instead of printing "undefined".
 */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole));
}

/** A number written for the page's language: 0.30 in English, 0,30 in German. Takes a string so `toFixed` keeps its zeros. */
export function decimal(lang: 'en' | 'de', s: string): string {
  return lang === 'de' ? s.replace(/(\d)\.(\d)/g, '$1,$2') : s;
}
