/**
 * Who does the writing on this copy of the site.
 *
 *   paid   Anthropic's models (needs ANTHROPIC_API_KEY; costs money, within a weekly budget)
 *   free   a hosted service with a free allowance (CALENDAR_FREE_URL, _KEY and _MODEL; see freeWriters.ts).
 *          Used when the week's budget is spent, or always when there is no paid key.
 *   local  a model run under Ollama on the owner's own machine (CALENDAR_WRITER=ollama, free but slow)
 *   sample plainly marked sample text, on a developer's machine only (CALENDAR_WRITER=sample)
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import { roomFor } from './budget';
import { freeConfigured, freeWriters } from './freeWriters';
import { anthropicWriters, type Writers } from './models';
import { ollamaWriters } from './ollamaWriters';
import { sampleWriters } from './sampleWriters';
import type { Usage } from './types';

export interface Chosen {
  writers: Writers;
  /** Slow enough (a model on the owner's machine) that the page should say so. */
  local: boolean;
  /** True when each run costs money, so the weekly budget applies. */
  paid: boolean;
}

/** The first choice, before the budget is looked at. Null when nothing is set up. */
export function chooseWriters(usage: Usage[]): Chosen | null {
  if (process.env.NODE_ENV !== 'production' && process.env.CALENDAR_WRITER === 'sample') return { writers: sampleWriters(), local: false, paid: false };
  if (process.env.CALENDAR_WRITER === 'ollama') return { writers: ollamaWriters(usage), local: true, paid: false };
  if (process.env.ANTHROPIC_API_KEY) return { writers: anthropicWriters(usage), local: false, paid: true };
  if (freeConfigured()) return { writers: freeWriters(usage), local: false, paid: false };
  return null;
}

/** True when a calendar can be written here at all; pages use it to hide what would not work. */
export const canWrite = () => chooseWriters([]) !== null;

/**
 * The writer for one piece of work of a likely cost: the paid one while the
 * week's budget has room for it, the free one once it has not, and 'over'
 * when the budget is spent and no free service is set up. 'unknown' means the
 * spend could not be read, and then nothing is written.
 */
export async function writersWithinBudget(supabase: SupabaseClient, usage: Usage[], estimate: number): Promise<Chosen | 'none' | 'over' | 'unknown'> {
  const first = chooseWriters(usage);
  if (!first) return 'none';
  if (!first.paid) return first;
  const room = await roomFor(supabase, estimate);
  if (room === 'ok') return first;
  if (room === 'over' && freeConfigured()) return { writers: freeWriters(usage), local: false, paid: false };
  return room;
}
