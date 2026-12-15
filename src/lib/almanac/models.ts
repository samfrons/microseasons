/**
 * The three calls to Anthropic's models that write a calendar. This is the
 * only file that spends money.
 *
 * Prices per million tokens, input / output, read from
 * platform.claude.com/docs/en/about-claude/pricing on 2026-12-12:
 *   claude-opus-5-5    $4.00 / $20.00
 *   claude-sonnet-5-5  $2.00 / $10.00
 *   claude-haiku-5-5   $0.10 / $0.50
 *
 * Every step uses Haiku, the cheapest, unless the owner sets otherwise: one
 * calendar is one plan, four writing passes, four checks and at most one
 * repair pass, about 1 to 2 US cents by these prices (measure it on the first
 * real run; each run's cost is recorded). Writing one entry again is one short
 * call and three checks: a small fraction of a cent.
 *
 *   CALENDAR_PLAN_MODEL   the model that plans the year (default claude-haiku-5-5)
 *   CALENDAR_WRITE_MODEL  the model that words the entries (default claude-haiku-5-5)
 *
 * Setting the plan to claude-sonnet-5-5 costs a few cents more per calendar
 * and gives a more thought-through year; with Opus planning and Sonnet
 * writing, as this was first built, a calendar costs about 25 to 35 cents.
 * A model not in the price table below is refused, so a cost is always known.
 * The routes that call this are behind sign-in, daily limits and a weekly
 * budget (src/lib/almanac/budget.ts).
 */
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { FALLBACK_DESIGN, isHex } from './colour';
import { CheckSchema, OptionsSchema, PlanSchema, SYSTEM, SeasonsSchema, checkPrompt, planPrompt, rewordPrompt, writePrompt, type RewordWay } from './prompts';
import type { CalendarPlan, Portrait, Season, SubjectKind, Usage } from './types';
import type { Voice } from './voices';

const CHECK_MODEL = 'claude-haiku-5-5';

const PRICE: Record<string, [number, number]> = {
  'claude-opus-5-5': [4, 20],
  'claude-sonnet-5-5': [2, 10],
  [CHECK_MODEL]: [0.1, 0.5],
};

/** A model named in the settings, if its price is known; otherwise the cheapest. */
export const pricedModel = (name: string | undefined) => (name && PRICE[name] ? name : CHECK_MODEL);
const PLAN_MODEL = pricedModel(process.env.CALENDAR_PLAN_MODEL);
const WRITE_MODEL = pricedModel(process.env.CALENDAR_WRITE_MODEL);

/** US dollars for a list of calls. */
export function costOf(usage: Usage[]): number {
  const total = usage.reduce((sum, u) => {
    const [input, output] = PRICE[u.model] ?? [0, 0];
    return sum + (u.input * input + u.output * output) / 1_000_000;
  }, 0);
  return Math.round(total * 10000) / 10000;
}

/** Checks a plan as a model returned it (24 terms, all 72 spans, usable colours) and puts it in the site's own shape. */
export function toPlan(raw: z.infer<typeof PlanSchema>, language: string): CalendarPlan {
  if (raw.terms.length !== 24) throw new Error(`The plan has ${raw.terms.length} terms, not 24.`);
  const byId = new Map(raw.subjects.map((s) => [s.id, s]));
  const subjects = Array.from({ length: 72 }, (_, i) => byId.get(i + 1));
  if (subjects.some((s) => !s)) throw new Error('The plan does not cover all 72 spans.');
  const d = raw.design;
  const coloursOk = isHex(d.accent) && isHex(d.paper) && d.quarters.length === 4 && d.quarters.every(isHex);
  return {
    language: raw.language || language,
    title: raw.title,
    titleEnglish: raw.title_english,
    character: raw.character,
    terms: raw.terms,
    subjects: subjects.map((s) => ({ id: s!.id, kind: s!.kind as SubjectKind, subject: s!.subject })),
    design: coloursOk
      ? { accent: d.accent, quarters: d.quarters as [string, string, string, string], paper: d.paper, motif: d.motif }
      : { ...FALLBACK_DESIGN, motif: d.motif },
  };
}

/** A draft entry as a writing pass returns it, before its colour and kind are attached. */
export type Draft = Pick<Season, 'id' | 'name' | 'english' | 'line' | 'basis'>;

/** One offered wording for an entry that is being written again. */
export type Option = Pick<Season, 'name' | 'english' | 'line' | 'basis'>;

/** What the writing of a calendar needs from the models; tests supply a stand-in. */
export interface Writers {
  plan(portrait: Portrait, language: string): Promise<CalendarPlan>;
  write(portrait: Portrait, plan: CalendarPlan, ids: number[], onDraft: (d: Draft) => void, fixes?: { season: Season; problem: string }[], voice?: Voice): Promise<Draft[]>;
  /** Three other wordings for one entry. */
  reword(portrait: Portrait, plan: CalendarPlan, season: Season, way: RewordWay, hint?: string, voice?: Voice): Promise<Option[]>;
  check(portrait: Portrait, ids: number[], seasons: Season[]): Promise<{ id: number; problem: string }[]>;
  /** How many of the four quarters may be written at once; all four unless said otherwise. */
  parallel?: number;
}

/**
 * Pulls finished `{...}` objects out of the "seasons" array while the JSON is
 * still arriving, so each entry can be shown as soon as it is complete.
 */
export function entryScanner(onEntry: (json: string) => void): (chunk: string) => void {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let current = '';
  return (chunk) => {
    for (const ch of chunk) {
      if (depth >= 2) current += ch;
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') {
        depth += 1;
        if (depth === 2) current = '{';
      } else if (ch === '}') {
        depth -= 1;
        if (depth === 1) {
          onEntry(current);
          current = '';
        }
      }
    }
  };
}

export function anthropicWriters(usage: Usage[]): Writers {
  // Reads ANTHROPIC_API_KEY from the environment.
  const client = new Anthropic();

  async function ask<S extends z.ZodType>(opts: {
    model: string;
    prompt: string;
    schema: S;
    effort: 'low' | 'medium' | 'high';
    maxTokens: number;
    onText?: (text: string) => void;
  }): Promise<z.infer<S>> {
    // If Opus or Sonnet declines a request, Anthropic reruns it on its
    // recommended stand-in model inside the same call. Haiku has no such option.
    const fallback = opts.model === CHECK_MODEL ? {} : { betas: ['server-side-fallback-2026-07-01' as const], fallbacks: 'default' as const };
    const stream = client.beta.messages.stream({
      model: opts.model,
      max_tokens: opts.maxTokens,
      system: SYSTEM,
      messages: [{ role: 'user', content: opts.prompt }],
      output_config: { effort: opts.effort, format: betaZodOutputFormat(opts.schema) },
      ...fallback,
    });
    if (opts.onText) stream.on('text', opts.onText);
    const message = await stream.finalMessage();
    usage.push({ model: opts.model, input: message.usage.input_tokens, output: message.usage.output_tokens });
    if (message.stop_reason === 'refusal') throw new Error('The writing service declined this request.');
    if (message.stop_reason === 'max_tokens') throw new Error('The writing service ran out of room before it finished.');
    if (message.parsed_output == null) throw new Error('The writing service sent an answer that could not be read.');
    return message.parsed_output as z.infer<S>;
  }

  return {
    async plan(portrait, language) {
      const raw = await ask({ model: PLAN_MODEL, prompt: planPrompt(portrait, language), schema: PlanSchema, effort: 'medium', maxTokens: 24000 });
      return toPlan(raw, language);
    },

    async write(portrait, plan, ids, onDraft, fixes, voice) {
      const wanted = new Set(ids);
      const seen = new Set<number>();
      const scan = entryScanner((json) => {
        try {
          const d = JSON.parse(json) as Draft;
          if (wanted.has(d.id) && !seen.has(d.id) && d.name && d.line) {
            seen.add(d.id);
            onDraft(d);
          }
        } catch {
          // An entry that does not parse on its own is picked up from the finished answer below.
        }
      });
      const out = await ask({ model: WRITE_MODEL, prompt: writePrompt(portrait, plan, ids, fixes, voice), schema: SeasonsSchema, effort: 'medium', maxTokens: 16000, onText: scan });
      const drafts = out.seasons.filter((s) => wanted.has(s.id));
      for (const d of drafts) if (!seen.has(d.id)) onDraft(d);
      return drafts;
    },

    async reword(portrait, plan, season, way, hint, voice) {
      const out = await ask({ model: WRITE_MODEL, prompt: rewordPrompt(portrait, plan, season, way, hint, voice), schema: OptionsSchema, effort: 'medium', maxTokens: 2000 });
      return out.options.filter((o) => o.name && o.line).slice(0, 3);
    },

    async check(portrait, ids, seasons) {
      const out = await ask({ model: CHECK_MODEL, prompt: checkPrompt(portrait, ids, seasons), schema: CheckSchema, effort: 'low', maxTokens: 8000 });
      return out.problems.filter((p) => ids.includes(p.id));
    },
  };
}
