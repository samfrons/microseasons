/**
 * The same three steps (plan, write, check) done by a hosted service that
 * charges nothing, for when the paid one's weekly budget is used up or no
 * paid key is set. Any service that speaks the widely used "chat completions"
 * format works; three that offered a free allowance in December 2026:
 *
 *   Google Gemini   CALENDAR_FREE_URL=https://generativelanguage.googleapis.com/v1beta/openai
 *   Groq            CALENDAR_FREE_URL=https://api.groq.com/openai/v1
 *   OpenRouter      CALENDAR_FREE_URL=https://openrouter.ai/api/v1   (models whose names end in ":free")
 *
 *   CALENDAR_FREE_URL    the service's address, as above
 *   CALENDAR_FREE_KEY    the key the service gave you
 *   CALENDAR_FREE_MODEL  the model's name exactly as the service lists it
 *
 * All three must be set or this writer is off. Free allowances are small and
 * change without notice (a calendar is about 15 requests), and some services
 * use what they are sent to improve their models. What is sent is the place's
 * name, its public records and, when an owner steers an entry, their few
 * words; never an email address or anything else about the person.
 */
import { z } from 'zod';
import type { Writers } from './models';
import { stepwiseWriters, type Ask } from './ollamaWriters';
import { SYSTEM } from './prompts';
import type { Usage } from './types';

const BASE = (process.env.CALENDAR_FREE_URL ?? '').replace(/\/+$/, '');
const KEY = process.env.CALENDAR_FREE_KEY ?? '';
const MODEL = process.env.CALENDAR_FREE_MODEL ?? '';
/** A service that says "too many requests" is asked again after a pause, this many times. */
const TRIES = 4;

export const freeConfigured = () => Boolean(BASE && KEY && MODEL);

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The JSON inside an answer, whether or not the model wrapped it in a code fence or a sentence. */
export function jsonIn(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('The free writing service sent an answer that could not be read.');
  return JSON.parse(text.slice(start, end + 1));
}

interface Delta {
  choices?: { delta?: { content?: string }; finish_reason?: string | null }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  error?: { message?: string };
}

export function freeWriters(usage: Usage[]): Writers {
  const once = async (prompt: string, opts: { maxTokens: number; temperature: number; onText?: (text: string) => void }): Promise<string> => {
    let res: Response | null = null;
    for (let attempt = 1; ; attempt += 1) {
      try {
        res = await fetch(`${BASE}/chat/completions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${KEY}` },
          body: JSON.stringify({
            model: MODEL,
            stream: true,
            temperature: opts.temperature,
            max_tokens: opts.maxTokens,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: SYSTEM },
              { role: 'user', content: prompt },
            ],
          }),
        });
      } catch {
        throw new Error('The free writing service could not be reached.');
      }
      // Too many requests in a minute: wait as long as the service asks (at most half a minute) and try again.
      if ((res.status === 429 || res.status === 503) && attempt < TRIES) {
        const asked = Number(res.headers.get('retry-after'));
        await res.body?.cancel().catch(() => {});
        await pause(Math.min(30_000, Number.isFinite(asked) && asked > 0 ? asked * 1000 : attempt * 6000));
        continue;
      }
      break;
    }
    if (res.status === 429) throw new Error('The free writing service has no allowance left for now. Try again later today or tomorrow.');
    if (!res.ok || !res.body) {
      const detail = await res.text().catch(() => '');
      throw new Error(`The free writing service answered ${res.status}${detail ? `: ${detail.slice(0, 160)}` : ''}.`);
    }

    // Lines of "data: {...}", each carrying the next few characters of the answer, ending with "data: [DONE]".
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let rest = '';
    let text = '';
    let cut = false;
    let counted: Delta['usage'];
    for (;;) {
      const { done, value } = await reader.read();
      rest += decoder.decode(value ?? new Uint8Array(), { stream: !done });
      const lines = rest.split('\n');
      rest = done ? '' : (lines.pop() ?? '');
      for (const line of lines) {
        const data = line.trim().replace(/^data:\s*/, '');
        if (!data || data === '[DONE]' || !data.startsWith('{')) continue;
        let chunk: Delta;
        try {
          chunk = JSON.parse(data) as Delta;
        } catch {
          continue;
        }
        if (chunk.error) throw new Error(`The free writing service stopped: ${(chunk.error.message ?? '').slice(0, 160)}`);
        const piece = chunk.choices?.[0]?.delta?.content ?? '';
        if (piece) {
          text += piece;
          opts.onText?.(piece);
        }
        if (chunk.choices?.[0]?.finish_reason === 'length') cut = true;
        if (chunk.usage) counted = chunk.usage;
      }
      if (done) break;
    }
    usage.push({ model: `free:${MODEL}`, input: counted?.prompt_tokens ?? 0, output: counted?.completion_tokens ?? 0 });
    if (cut) throw new Error('The free writing service ran out of room before it finished.');
    return text;
  };

  const ask: Ask = async (prompt, schema, opts) => {
    // The answer's shape is spelled out in the question, since not every service can be held to a shape.
    const shaped = `${prompt}\n\nAnswer with one JSON object and nothing else, matching this JSON Schema exactly (same keys, same array lengths):\n${JSON.stringify(z.toJSONSchema(schema))}`;
    try {
      return schema.parse(jsonIn(await once(shaped, opts)));
    } catch (e) {
      // An answer in the wrong shape (a miscounted list, a stray sentence) is asked for once more; other failures stand.
      if (!(e instanceof z.ZodError) && !(e instanceof SyntaxError)) throw e;
      return schema.parse(jsonIn(await once(shaped, { ...opts, onText: undefined })));
    }
  };

  return stepwiseWriters(ask);
}
