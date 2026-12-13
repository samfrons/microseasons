/**
 * @jest-environment node
 */
import { ollamaWriters } from '../ollamaWriters';
import { SPANS } from '../spans';
import type { Portrait, Usage } from '../types';

const portrait: Portrait = {
  place: { name: 'Testville', region: '', country: 'Nowhere', countryCode: 'DE', latitude: 50, longitude: 10 },
  language: { code: 'de', name: 'German' },
  spans: SPANS,
  climate: null,
  nature: null,
  holidays: [],
  gaps: [],
};

/** Answers like Ollama: the JSON text cut into small pieces, one JSON line each, then a closing line. */
function answer(value: unknown, extra: Record<string, unknown> = {}): Response {
  const text = JSON.stringify(value);
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += 7) lines.push(JSON.stringify({ message: { content: text.slice(i, i + 7) }, done: false }));
  lines.push(JSON.stringify({ message: { content: '' }, done: true, done_reason: 'stop', prompt_eval_count: 100, eval_count: 50, ...extra }));
  const bytes = new TextEncoder().encode(`${lines.join('\n')}\n`);
  // Delivered in uneven chunks that split lines, as a network does.
  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += 53) c.enqueue(bytes.slice(i, i + 53));
      c.close();
    },
  });
  return new Response(stream, { status: 200 });
}

const asked: { format: { properties: Record<string, { minItems?: number; maxItems?: number }> }; messages: { content: string }[]; options: { num_ctx: number } }[] = [];
const realFetch = global.fetch;
afterEach(() => {
  global.fetch = realFetch;
  asked.length = 0;
});
function reply(...answers: (() => Response)[]) {
  let i = 0;
  global.fetch = jest.fn(async (_url: unknown, init?: RequestInit) => {
    asked.push(JSON.parse(String(init?.body)));
    return answers[Math.min(i++, answers.length - 1)]();
  }) as unknown as typeof fetch;
}

describe('the writer that uses a model on the owner’s own machine', () => {
  it('plans in five small questions and fills what the model leaves out', async () => {
    const frame = {
      language: 'German',
      title: 'Das Jahr',
      title_english: 'The year',
      character: 'Kurz.',
      terms: Array.from({ length: 24 }, (_, i) => ({ name: `A${i + 1}`, english: `T${i + 1}` })),
      design: { accent: '#aa3311', quarters: ['#778899', '#99aa55', '#cc9944', '#556677'], paper: '#f6f2ea', motif: 'reeds' },
    };
    // The second quarter numbers span 20 as 19 again: span 20 is then named from the records.
    const quarter = (from: number, wrong?: number) => () =>
      answer({ subjects: Array.from({ length: 18 }, (_, i) => ({ id: from + i === wrong ? from + i - 1 : from + i, kind: 'plant', subject: `thing ${from + i}` })) });
    reply(() => answer(frame), quarter(1), quarter(19, 20), quarter(37), quarter(55));

    const usage: Usage[] = [];
    const plan = await ollamaWriters(usage).plan(portrait, 'German');

    expect(asked).toHaveLength(5);
    expect(asked[0].format.properties).not.toHaveProperty('subjects');
    expect(asked[1].format.properties).toHaveProperty('subjects');
    // The counts are part of the shape the model is held to.
    expect(asked[0].format.properties.terms).toMatchObject({ minItems: 24, maxItems: 24 });
    expect(asked[1].format.properties.subjects).toMatchObject({ minItems: 18, maxItems: 18 });
    expect(asked.every((a) => a.options.num_ctx >= 8192)).toBe(true);
    // Later quarters are told what the earlier ones used.
    expect(asked[2].messages[1].content).toContain('thing 18');
    expect(plan.terms).toHaveLength(24);
    expect(plan.subjects.map((s) => s.id)).toEqual(Array.from({ length: 72 }, (_, i) => i + 1));
    expect(plan.subjects[18].subject).toBe('thing 19');
    expect(plan.subjects[19].subject).not.toMatch(/^thing/);
    expect(plan.design.accent).toBe('#aa3311');
    expect(usage).toHaveLength(5);
    expect(usage[0]).toEqual({ model: 'ollama:qwen2.5:14b', input: 100, output: 50 });
  });

  it('hands over entries as they arrive and says plainly when the model cannot be used', async () => {
    const plan = {
      language: 'German',
      title: 't',
      titleEnglish: 't',
      character: 'c',
      terms: Array.from({ length: 24 }, (_, i) => ({ name: `A${i}`, english: `T${i}` })),
      subjects: Array.from({ length: 72 }, (_, i) => ({ id: i + 1, kind: 'plant' as const, subject: `s${i + 1}` })),
      design: { accent: '#aa3311', quarters: ['#778899', '#99aa55', '#cc9944', '#556677'] as [string, string, string, string], paper: '#f6f2ea', motif: 'm' },
    };
    const seasons = [1, 2, 3].map((id) => ({ id, name: `N${id}`, english: `E${id}`, line: `L${id}.`, basis: 'b' }));
    reply(() => answer({ seasons }));
    const seen: number[] = [];
    const drafts = await ollamaWriters([]).write(portrait, plan, [1, 2, 3], (d) => seen.push(d.id));
    expect(drafts.map((d) => d.id)).toEqual([1, 2, 3]);
    expect(seen).toEqual([1, 2, 3]);

    reply(() => answer({ seasons }, { done_reason: 'length' }));
    await expect(ollamaWriters([]).write(portrait, plan, [1, 2, 3], () => {})).rejects.toThrow(/ran out of room/);

    reply(() => new Response('model "x" not found', { status: 404 }));
    await expect(ollamaWriters([]).check(portrait, [1], [])).rejects.toThrow(/answered 404/);

    global.fetch = jest.fn(async () => {
      throw new TypeError('fetch failed');
    }) as unknown as typeof fetch;
    await expect(ollamaWriters([]).check(portrait, [1], [])).rejects.toThrow(/Is Ollama running/);
  });
});
