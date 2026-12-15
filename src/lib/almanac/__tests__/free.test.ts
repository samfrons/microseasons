/**
 * @jest-environment node
 */
import { SPANS } from '../spans';
import type { CalendarPlan, Portrait, Usage } from '../types';

process.env.CALENDAR_FREE_URL = 'https://free.example.test/v1/';
process.env.CALENDAR_FREE_KEY = 'k';
process.env.CALENDAR_FREE_MODEL = 'some-model:free';
// Loaded after the settings above, which it reads once.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { freeWriters, freeConfigured, jsonIn } = require('../freeWriters') as typeof import('../freeWriters');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { pricedModel } = require('../models') as typeof import('../models');

const portrait: Portrait = {
  place: { name: 'Testville', region: '', country: 'Nowhere', countryCode: 'DE', latitude: 50, longitude: 10 },
  language: { code: 'en', name: 'English' },
  spans: SPANS,
  climate: null,
  nature: null,
  holidays: [],
  gaps: [],
};
const plan: CalendarPlan = {
  language: 'English',
  title: 't',
  titleEnglish: 't',
  character: 'c',
  terms: Array.from({ length: 24 }, (_, i) => ({ name: `A${i}`, english: `A${i}` })),
  subjects: Array.from({ length: 72 }, (_, i) => ({ id: i + 1, kind: 'weather' as const, subject: `s${i + 1}` })),
  design: { accent: '#aa3311', quarters: ['#778899', '#99aa55', '#cc9944', '#556677'], paper: '#f6f2ea', motif: 'm' },
};

/** Answers like a chat-completions service: "data:" lines carrying the text in small pieces, split unevenly. */
function answer(text: string): Response {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += 9) lines.push(`data: ${JSON.stringify({ choices: [{ delta: { content: text.slice(i, i + 9) } }] })}`);
  lines.push(`data: ${JSON.stringify({ choices: [{ delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 120, completion_tokens: 40 } })}`, 'data: [DONE]');
  const bytes = new TextEncoder().encode(`${lines.join('\n\n')}\n\n`);
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += 61) c.enqueue(bytes.slice(i, i + 61));
      c.close();
    },
  });
  return new Response(stream, { status: 200 });
}
const seasons = (ids: number[]) => JSON.stringify({ seasons: ids.map((id) => ({ id, name: `Name ${id}`, english: `Name ${id}`, line: `Line ${id}.`, basis: 'record' })) });

const asked: { url: string; auth: string; body: { model: string; messages: { content: string }[]; response_format: { type: string } } }[] = [];
const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
  asked.length = 0;
});
function reply(...answers: (() => Response)[]) {
  let i = 0;
  global.fetch = jest.fn(async (url: unknown, init?: RequestInit) => {
    asked.push({ url: String(url), auth: String((init?.headers as Record<string, string>).Authorization), body: JSON.parse(String(init?.body)) });
    return answers[Math.min(i++, answers.length - 1)]();
  }) as unknown as typeof fetch;
}

describe('the writer that uses a free hosted service', () => {
  it('is on only when its three settings are there', () => {
    expect(freeConfigured()).toBe(true);
  });

  it('asks in the common format, shows entries as they arrive and costs nothing', async () => {
    reply(() => answer(seasons([1, 2, 3])));
    const usage: Usage[] = [];
    const seen: number[] = [];
    const drafts = await freeWriters(usage).write(portrait, plan, [1, 2, 3], (d) => seen.push(d.id));
    expect(drafts.map((d) => d.name)).toEqual(['Name 1', 'Name 2', 'Name 3']);
    expect(seen).toEqual([1, 2, 3]);
    expect(asked[0].url).toBe('https://free.example.test/v1/chat/completions');
    expect(asked[0].auth).toBe('Bearer k');
    expect(asked[0].body.model).toBe('some-model:free');
    expect(asked[0].body.response_format).toEqual({ type: 'json_object' });
    expect(asked[0].body.messages[1].content).toMatch(/JSON Schema/);
    expect(usage).toEqual([{ model: 'free:some-model:free', input: 120, output: 40 }]);
  });

  it('reads an answer wrapped in a code fence, and asks once more for one in the wrong shape', async () => {
    expect(jsonIn('Here you are:\n```json\n{"a": 1}\n```')).toEqual({ a: 1 });
    reply(() => answer(seasons([1, 2])), () => answer(`\`\`\`json\n${seasons([1, 2, 3])}\n\`\`\``));
    const drafts = await freeWriters([]).write(portrait, plan, [1, 2, 3], () => {});
    expect(drafts).toHaveLength(3);
    expect(asked).toHaveLength(2);
  });

  it('waits and tries again when the service says "too many requests", and says so plainly when the allowance is gone', async () => {
    const busy = () => new Response('slow down', { status: 429, headers: { 'retry-after': '0.01' } });
    reply(busy, () => answer(JSON.stringify({ problems: [] })));
    await expect(freeWriters([]).check(portrait, [1], [])).resolves.toEqual([]);
    expect(asked).toHaveLength(2);

    reply(busy);
    await expect(freeWriters([]).check(portrait, [1], [])).rejects.toThrow(/no allowance left/);
  });
});

describe('the paid models', () => {
  it('are the cheapest unless a model with a known price is named', () => {
    expect(pricedModel(undefined)).toBe('claude-haiku-5-5');
    expect(pricedModel('claude-sonnet-5-5')).toBe('claude-sonnet-5-5');
    expect(pricedModel('something-unpriced')).toBe('claude-haiku-5-5');
  });
});
