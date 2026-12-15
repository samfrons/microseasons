/**
 * The same three steps as models.ts (plan, write, check), done by a model run
 * under Ollama on the owner's own machine instead of Anthropic's service.
 * Switched on with CALENDAR_WRITER=ollama. It costs nothing per calendar and
 * needs no key, but a model that fits on a laptop is slower and plainer than
 * Claude: a calendar takes about a quarter of an hour, and the plan is asked
 * for in five small pieces instead of one large one.
 *
 *   CALENDAR_OLLAMA_URL    where Ollama listens (default: OLLAMA_API_BASE, else http://127.0.0.1:11434)
 *   CALENDAR_OLLAMA_MODEL  which model (default qwen2.5:14b)
 */
import { z } from 'zod';
import { entryScanner, toPlan, type Draft, type Writers } from './models';
import { CheckSchema, FrameSchema, OptionsSchema, SYSTEM, SeasonsSchema, SubjectsSchema, checkPrompt, framePrompt, rewordPrompt, subjectsPrompt, writePrompt } from './prompts';
import { PASSES } from './make';
import { subjectFor } from './sampleWriters';
import type { Usage } from './types';

const BASE = (process.env.CALENDAR_OLLAMA_URL ?? process.env.OLLAMA_API_BASE ?? 'http://127.0.0.1:11434').replace(/\/+$/, '');
const MODEL = process.env.CALENDAR_OLLAMA_MODEL ?? 'qwen2.5:14b';
/** Room for the year's records (about 5,000 tokens) and the answer. Ollama's own default is too small and silently drops the start. */
const CONTEXT = 12288;

/*
 * A small model loses count: asked for 24 term names it gave 12. Ollama holds
 * the answer to the shape it is sent as it is produced, so the counts are put
 * into the shape itself. (Anthropic's service does not accept fixed counts in
 * a shape, which is why prompts.ts leaves them out and models.ts checks after.)
 */
const LocalFrame = FrameSchema.extend({
  terms: z.array(FrameSchema.shape.terms.element).length(24),
  design: FrameSchema.shape.design.extend({ quarters: z.array(z.string()).length(4) }),
});

function exactly<K extends string, E extends z.ZodType>(schema: z.ZodObject<Record<K, z.ZodArray<E>>>, key: K, count: number) {
  return z.object({ [key]: z.array(schema.shape[key].element).length(count) } as Record<K, z.ZodArray<E>>);
}

/** Puts one question to a model and returns its answer in the given shape. */
export type Ask = <S extends z.ZodType>(prompt: string, schema: S, opts: { maxTokens: number; temperature: number; onText?: (text: string) => void }) => Promise<z.infer<S>>;

interface Chunk {
  message?: { content?: string };
  done?: boolean;
  done_reason?: string;
  prompt_eval_count?: number;
  eval_count?: number;
  error?: string;
}

export function ollamaWriters(usage: Usage[]): Writers {
  const ask: Ask = async (prompt, schema, opts) => {
    let res: Response;
    try {
      res = await fetch(`${BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          stream: true,
          keep_alive: '15m',
          // The answer is held to this shape as it is produced, so it always parses.
          format: z.toJSONSchema(schema),
          messages: [
            { role: 'system', content: SYSTEM },
            { role: 'user', content: prompt },
          ],
          options: { num_ctx: CONTEXT, num_predict: opts.maxTokens, temperature: opts.temperature },
        }),
      });
    } catch {
      throw new Error(`The writing model on this machine could not be reached at ${BASE}. Is Ollama running?`);
    }
    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => '');
      throw new Error(`The writing model on this machine answered ${res.status}${detail ? `: ${detail.slice(0, 160)}` : ''}.`);
    }

    // One JSON object per line, each carrying the next few characters of the answer.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let rest = '';
    let text = '';
    let last: Chunk = {};
    for (;;) {
      const { done, value } = await reader.read();
      rest += decoder.decode(value ?? new Uint8Array(), { stream: !done });
      const lines = rest.split('\n');
      rest = done ? '' : (lines.pop() ?? '');
      for (const line of lines) {
        if (!line.trim()) continue;
        const chunk = JSON.parse(line) as Chunk;
        if (chunk.error) throw new Error(`The writing model on this machine stopped: ${chunk.error.slice(0, 160)}`);
        const piece = chunk.message?.content ?? '';
        if (piece) {
          text += piece;
          opts.onText?.(piece);
        }
        if (chunk.done) last = chunk;
      }
      if (done) break;
    }
    usage.push({ model: `ollama:${MODEL}`, input: last.prompt_eval_count ?? 0, output: last.eval_count ?? 0 });
    if (last.done_reason === 'length') throw new Error('The writing model ran out of room before it finished.');
    return schema.parse(JSON.parse(text));
  };

  return stepwiseWriters(ask);
}

/**
 * The three steps for any model that is asked one small question at a time:
 * the plan in five pieces, then each quarter written and checked in turn.
 * Used for a model on the owner's own machine and for a free hosted service.
 */
export function stepwiseWriters(ask: Ask): Writers {
  return {
    // One question at a time: one model in memory, or a free service that allows few requests a minute.
    parallel: 1,

    async plan(portrait, language) {
      const frame = await ask(framePrompt(portrait, language), LocalFrame, { maxTokens: 2400, temperature: 0.7 });
      const head = { title: frame.title, language: frame.language || language, character: frame.character, terms: frame.terms };

      const subjects: z.infer<typeof SubjectsSchema>['subjects'] = [];
      for (const ids of PASSES) {
        const used = subjects.map((s) => s.subject.split(/[.;:(]/)[0].trim()).filter(Boolean);
        const got = await ask(subjectsPrompt(portrait, head, ids, used), exactly(SubjectsSchema, 'subjects', ids.length), { maxTokens: 2200, temperature: 0.7 }).catch(() => ({ subjects: [] }));
        for (const id of ids) {
          // A span the model skipped or numbered wrongly is named from the records alone.
          const s = got.subjects.find((x) => x.id === id) ?? { id, ...subjectFor(portrait, id) };
          subjects.push({ id, kind: s.kind, subject: s.subject });
        }
      }
      return toPlan({ ...frame, subjects }, language);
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
          // Picked up from the finished answer below.
        }
      });
      const out = await ask(writePrompt(portrait, plan, ids, fixes, voice), exactly(SeasonsSchema, 'seasons', ids.length), { maxTokens: 3600, temperature: 0.8, onText: scan });
      const drafts = out.seasons.filter((s) => wanted.has(s.id) && s.name && s.line);
      for (const d of drafts) if (!seen.has(d.id)) onDraft(d);
      return drafts;
    },

    async reword(portrait, plan, season, way, hint, voice) {
      const out = await ask(rewordPrompt(portrait, plan, season, way, hint, voice), exactly(OptionsSchema, 'options', 3), { maxTokens: 700, temperature: 0.9 });
      return out.options.filter((o) => o.name && o.line);
    },

    async check(portrait, ids, seasons) {
      const out = await ask(checkPrompt(portrait, ids, seasons), CheckSchema, { maxTokens: 900, temperature: 0.1 });
      return out.problems.filter((p) => ids.includes(p.id));
    },
  };
}
