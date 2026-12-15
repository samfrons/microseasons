/**
 * Who does the writing on this copy of the site: Anthropic's models (the
 * default, needs ANTHROPIC_API_KEY and costs money), a model run under Ollama
 * on the owner's own machine (CALENDAR_WRITER=ollama, free but slow), or, on
 * a developer's machine only, plainly marked sample text
 * (CALENDAR_WRITER=sample). Null when none of them is set up.
 */
import { anthropicWriters, type Writers } from './models';
import { ollamaWriters } from './ollamaWriters';
import { sampleWriters } from './sampleWriters';
import type { Usage } from './types';

export function chooseWriters(usage: Usage[]): { writers: Writers; local: boolean; /** True when each run costs money, so the weekly budget applies. */ paid: boolean } | null {
  if (process.env.NODE_ENV !== 'production' && process.env.CALENDAR_WRITER === 'sample') return { writers: sampleWriters(), local: false, paid: false };
  if (process.env.CALENDAR_WRITER === 'ollama') return { writers: ollamaWriters(usage), local: true, paid: false };
  if (process.env.ANTHROPIC_API_KEY) return { writers: anthropicWriters(usage), local: false, paid: true };
  return null;
}

/** True when a calendar can be written here at all; pages use it to hide what would not work. */
export const canWrite = () => chooseWriters([]) !== null;
