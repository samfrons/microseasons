/**
 * What the model is asked at each of the three steps, and the shape of its
 * answer. Which model does each step is set in models.ts.
 *
 *   plan   reads the whole year for the place once and decides
 *                         what each of the 72 spans is named after, the 24
 *                         term names and the calendar's colours. The one step
 *                         that needs the whole year in view at once.
 *   write  words the entries, 18 spans at a time, four passes
 *                         side by side, each given only its own rows.
 *   check  reads each pass against its rows and lists entries
 *                         that claim something the record does not show.
 *
 * A model run on the owner's own machine (ollamaWriters.ts) is given the same
 * instructions, with the plan cut into smaller pieces.
 */
import { z } from 'zod';
import { sheet, placeLine } from './sheet';
import type { CalendarPlan, Portrait, Season } from './types';
import { measures, unitsFor } from './units';
import { VOICE_RULES, type Voice } from './voices';

const KINDS = ['weather', 'light', 'plant', 'animal', 'water', 'sky', 'people'] as const;

export const PlanSchema = z.object({
  language: z.string().describe('The language the calendar is written in, in English, e.g. "Spanish".'),
  title: z.string().describe('A short title for the calendar in that language.'),
  title_english: z.string(),
  character: z.string().describe('Two or three sentences, in the calendar language, on what makes this place’s year its own.'),
  terms: z.array(z.object({ name: z.string(), english: z.string() })).describe('Exactly 24 entries. Term n covers spans 3n-2 to 3n.'),
  subjects: z
    .array(
      z.object({
        id: z.number().describe('Span number, 1 to 72.'),
        kind: z.enum(KINDS),
        subject: z.string().describe('In English, at most 30 words: the one thing this span is named after and the record it rests on.'),
      }),
    )
    .describe('Exactly 72 entries, one per span, in order.'),
  design: z.object({
    accent: z.string().describe('#rrggbb'),
    quarters: z.array(z.string()).describe('Exactly four #rrggbb colours, for spans 1–18, 19–36, 37–54 and 55–72.'),
    paper: z.string().describe('#rrggbb, a pale ground.'),
    motif: z.string().describe('At most 15 words, in English.'),
  }),
});

export const SeasonsSchema = z.object({
  seasons: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      english: z.string(),
      line: z.string(),
      basis: z.string(),
    }),
  ),
});

export const CheckSchema = z.object({
  problems: z.array(z.object({ id: z.number(), problem: z.string() })),
});

/** Shared by all three: what the calendar is and what makes one good. */
export const SYSTEM = `You are helping make a calendar for Microseasons, a site about Japan's traditional calendar of 72 short seasons. That calendar divides the year into 24 solar terms and each term into three spans of about five days, and names every span for one thing a person could notice outdoors in those days: "East wind melts the ice", "Bush warblers start singing in the mountains", "Rotten grass becomes fireflies". The site already carries the same 72 spans read for one field in Berlin, written from a year of records: "Cranes pass over", "Crocuses open in the rain", "Beewolves hunt".

Visitors ask for the calendar of their own place. They give a town; the site gathers what public records say about it (ten years of weather averaged for each span, the length of the day, what naturalists have recorded there and in which weeks, the public holidays) and the calendar is written from that.

A calendar is good when someone who lives there reads an entry and thinks "yes, that is this week", and when nothing in it claims what the records do not support. It is written from the records, with care for what they cannot show: the weather comes from a coarse model, and the sightings are what people happened to photograph. Spans are numbered 1 to 72 and begin on 4 February, as the traditional calendar does, so in the southern hemisphere span 1 falls in late summer.`;

const SUBJECT_RULES = `Rest each choice on the sheet: a turning point, a change you can see in the weather rows, a species within the spans where its records peak, a holiday. You may also use dependable facts about this place that the sheet cannot show, such as a harvest, a river in flood, a wind with a local name, a festival that is not a public holiday, when you are confident they belong to those days; say "local knowledge" in the subject when you do. Do not place a species outside its recorded spans, and do not give a span weather its row does not show.

Mix the kinds of subject across the year: plants, animals, light, water, sky and what people do, as well as weather. A calendar that is mostly temperatures is a weather report; aim for weather in no more than about a third of the spans, and prefer species an ordinary person there would know or notice over rare ones that only a specialist would find.`;

const TERM_RULES = `Name the 24 terms (three spans each, two to four words) so that they read as the larger movements of the year in this place rather than as translations of the Japanese terms.`;

const DESIGN_RULES = `Choose the calendar's colours from the place itself: its stone, soil, water, light and what is in leaf or flower in each quarter. The four quarter colours tint a wheel of 72 segments on the paper colour, so mid-tones that differ clearly from each other work best; the accent marks today and must stand out on the paper. Name one motif from the place that a drawing or an engraving on the calendar could repeat.`;

export function planPrompt(p: Portrait, language: string): string {
  return `${sheet(p)}

Plan the calendar for ${p.place.name}. It will be written in ${language}.

For each of the 72 spans, choose the one thing it will be named after. This is the step where the whole year is in view, so use it to make the year read as a sequence: something arrives, peaks, and gives way to the next thing, and no subject is used twice.

${SUBJECT_RULES}

${TERM_RULES}

${DESIGN_RULES}`;
}

/*
 * The same plan in smaller pieces, for a model that cannot hold the whole
 * year's plan in one answer (a model run on the owner's own machine): first
 * the frame (title, character, the 24 terms, the colours), then the subjects
 * a quarter at a time, each told what the earlier quarters already used.
 */
export const FrameSchema = PlanSchema.omit({ subjects: true });
export const SubjectsSchema = z.object({ subjects: PlanSchema.shape.subjects });

export function framePrompt(p: Portrait, language: string): string {
  return `${sheet(p)}

Set out the frame of the calendar for ${p.place.name}. It will be written in ${language}. The 72 entries are chosen afterwards; here give its title, two or three sentences on what makes this place's year its own, the names of its 24 terms, and its colours.

${TERM_RULES} Term 1 begins on 4 February and each term lasts about fifteen days, so term 1 is early February, term 7 early May, term 13 early August and term 19 early November. Give exactly 24, in order, each with its English rendering.

${DESIGN_RULES} Write every colour as #rrggbb.`;
}

export function subjectsPrompt(p: Portrait, frame: Pick<CalendarPlan, 'title' | 'language' | 'character' | 'terms'>, ids: number[], used: string[]): string {
  const first = ids[0];
  const last = ids[ids.length - 1];
  return `${sheet(p, ids)}

THE CALENDAR
"${frame.title}", written in ${frame.language}. ${frame.character}

TERMS FOR THESE SPANS
${ids.filter((id) => (id - 1) % 3 === 0).map((id) => `spans ${id} to ${id + 2}: "${frame.terms[Math.floor((id - 1) / 3)]?.name ?? ''}"`).join('\n')}
${used.length ? `\nALREADY USED IN OTHER PARTS OF THE YEAR (do not use again)\n${used.join('; ')}\n` : ''}
For each span from ${first} to ${last}, choose the one thing it will be named after, so that these ${ids.length} spans read as a sequence: something arrives, peaks, and gives way to the next thing. Use no subject twice. Give exactly ${ids.length} entries, with the span numbers ${first} to ${last} in order.

${SUBJECT_RULES}`;
}

const EXAMPLES = `Three entries from the Berlin calendar, to show the manner (do not reuse their wording):
- name "Crocuses open in the rain" · line "The ground thaws and yellow crocuses open along the edges of the lawns." · basis "Yellow crocus recorded; 13.6 mm rain, soil 5 °C"
- name "Nightingales in the dark" · line "A cold snap, but the nightingales sing all night in the thickets." · basis "Common nightingale recorded; mean 11.4 °C"
- name "The hard frost" · line "Twelve below at night. Long-tailed tits move in small bands through the bare hedges." · basis "Long-tailed tit recorded; low −12 °C"`;

export function writePrompt(p: Portrait, plan: CalendarPlan, ids: number[], fixes?: { season: Season; problem: string }[], voice: Voice = 'plain'): string {
  const first = ids[0];
  const last = ids[ids.length - 1];
  const planned = plan.subjects
    .filter((s) => ids.includes(s.id))
    .map((s) => `${s.id} · term "${plan.terms[Math.floor((s.id - 1) / 3)]?.name ?? ''}" · ${s.subject}`)
    .join('\n');
  const task = fixes
    ? `These entries of the calendar for ${p.place.name} were checked against the records and each has a problem. Write each one again so that it holds, keeping its planned subject where the records allow and changing it where they do not.

${fixes.map((f) => `${f.season.id} · name "${f.season.name}" · line "${f.season.line}" · problem: ${f.problem}`).join('\n')}`
    : `Write entries ${first} to ${last} of the calendar for ${p.place.name}.`;

  return `${sheet(p, ids)}

THE CALENDAR
"${plan.title}", written in ${plan.language}. ${plan.character}

PLANNED SUBJECTS
${planned}

${task}

For each span give:
- name: in ${plan.language}, in the manner of the traditional entries: a short plain phrase, two to seven words, that names a thing and what it does. Concrete nouns and verbs; no "season of", no abstractions, no metaphor the thing itself does not supply. Use the common local name of a species, never the scientific one.
- english: the name in English, kept as plain as the original${plan.language.toLowerCase() === 'english' ? ' (the calendar is in English, so repeat the name)' : ''}.
- line: one sentence in ${plan.language}, at most 25 words, saying what a person there would see, hear or feel in these days. A second detail from the records is welcome: a temperature in whole degrees, or how long the day is. Every measure, here and in the basis, is given in the units of the records above and in no others. In the name and the line, say figures the way a person there would say them: whole degrees, "about five inches of snow", "half an inch of rain", not 4.8 or 0.37; the exact figure belongs in the basis.
- basis: in English and terse, the record the entry rests on, e.g. "Giant cicada recorded, peak; highs near ${measures(unitsFor(p.place.countryCode)).hot}", or "Local knowledge: maize harvest" where the plan said so.

Keep each planned subject. If the rows you were given contradict it, follow the rows and say what you changed in the basis.
${VOICE_RULES[voice] ? `\n${VOICE_RULES[voice]}\n` : ''}
${EXAMPLES}${unitsFor(p.place.countryCode) === 'us' ? '\n(The Berlin examples are in °C and mm because Berlin is. This calendar keeps to its own units.)' : ''}`;
}

/** Three other wordings for one entry its owner wants written again. */
export const OptionsSchema = z.object({
  options: z.array(z.object({ name: z.string(), english: z.string(), line: z.string(), basis: z.string() })).describe('Exactly three.'),
});

/** How the owner asked: the same subject worded afresh, another record from the same days, or their own hint. */
export type RewordWay = 'wordings' | 'record' | 'steer';

export function rewordPrompt(p: Portrait, plan: CalendarPlan, season: Season, way: RewordWay, hint = '', voice: Voice = 'plain'): string {
  const id = season.id;
  const near = [((id + 70) % 72) + 1, (id % 72) + 1].map((n) => plan.subjects[n - 1]).filter(Boolean);
  const task =
    way === 'record'
      ? `Give three other entries for this span, each named after a DIFFERENT thing that the records show for these days: another species within its recorded spans, the weather row, the length of the day, a turning point or a holiday. Do not reuse the present subject, and do not reuse what the neighbouring spans are named after (${near.map((n) => `${n.id}: ${n.subject}`).join('; ')}).`
      : way === 'steer'
        ? `Its owner, who lives there, asks for it to be written again with this in mind: "${hint}". Treat that as local knowledge from a resident: use it where it is plausible for this place and these days, and say "Local knowledge (owner's note)" in the basis alongside any record you also use. If the note asks for something the records contradict (frost in a span with none, a species far outside its recorded spans), keep to the records and say so in the basis. Give three wordings that differ from each other.`
        : `Give three other wordings of the same subject, resting on the same records. Make the three differ from each other and from the present entry: a different verb, a different detail from the row, a different angle on the same thing.`;

  return `${sheet(p, [id])}

THE CALENDAR
"${plan.title}", written in ${plan.language}. ${plan.character}

THE ENTRY TO WRITE AGAIN
span ${id} · term "${plan.terms[Math.floor((id - 1) / 3)]?.name ?? ''}" · planned subject: ${plan.subjects[id - 1]?.subject ?? ''}
present name "${season.name}" · line "${season.line}" · basis "${season.basis}"

${task}

For each of the three give:
- name: in ${plan.language}, a short plain phrase, two to seven words, that names a thing and what it does. Concrete nouns and verbs; no "season of", no abstractions. Use the common local name of a species, never the scientific one.
- english: the name in English${plan.language.toLowerCase() === 'english' ? ' (the calendar is in English, so repeat the name)' : ''}.
- line: one sentence in ${plan.language}, at most 25 words, saying what a person there would see, hear or feel in these days. Say figures the way a person there would say them, in the units of the records above and in no others.
- basis: in English and terse, the record this wording rests on.

Claim nothing the records for this span do not show.
${VOICE_RULES[voice] ? `\n${VOICE_RULES[voice]}\n` : ''}`;
}

export function checkPrompt(p: Portrait, ids: number[], seasons: Season[]): string {
  return `${sheet(p, ids)}

ENTRIES TO CHECK
${seasons.map((s) => `${s.id} · name "${s.name}" (${s.english}) · line "${s.line}" · basis "${s.basis}"`).join('\n')}

These entries were written for the calendar of ${placeLine(p)}. Check each against the records above for its span and list the ones with a problem:
- weather the span's row does not show (frost, snow, heat, rain or drought, a temperature or day length that is off by more than a small rounding);
- a species named outside the spans where its records reach half the peak, or one that is not in the records and not marked as local knowledge;
- a holiday placed in the wrong span;
- a basis that does not match what the name and line say.

The records and the entries use the same units (see UNITS above). An entry that gives a measure in any other unit has a problem: say which unit it should use.

You are shown only the rows for these spans and one either side. An entry that compares its days with another time of year you cannot see (midsummer, midwinter) is not a problem on that account.

"Local knowledge" entries are allowed when they are plausible for this place and these dates. Wording and style are not your concern. Most entries will be fine; return an empty list when they all are. For each problem give the span number and one sentence saying what is wrong.`;
}
