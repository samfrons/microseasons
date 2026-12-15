/**
 * The weekly budget for the paid writing service. Before any piece of writing
 * starts, the site adds up what the last seven days cost (every run's cost is
 * recorded in the database) and refuses if this piece would take the total
 * past the budget: WRITING_WEEKLY_BUDGET_USD, one US dollar unless set.
 *
 * The estimates are deliberately on the high side of what a run has cost, so
 * the total stays under the budget. The firm ceiling is the one set at
 * Anthropic itself (prepaid credit with automatic top-up switched off); this
 * check is what lets the site say "come back next week" instead of failing.
 */
import type { SupabaseClient } from '@supabase/supabase-js';

export const WEEKLY_BUDGET_USD = Number(process.env.WRITING_WEEKLY_BUDGET_USD ?? 1);
/** A whole calendar, or all of one written again in another voice. */
export const CALENDAR_ESTIMATE_USD = 0.35;
/** One entry written again and checked. */
export const REWORD_ESTIMATE_USD = 0.01;

export const BUDGET_MESSAGE = 'This week’s writing budget is used up. Come back in a few days; your place and its records are still here.';

/** 'ok' when there is room for a piece of writing of this likely cost; 'over' when not; 'unknown' when the spend could not be read (nothing is written then). */
export async function roomFor(supabase: SupabaseClient, estimate: number): Promise<'ok' | 'over' | 'unknown'> {
  const { data, error } = await supabase.rpc('writing_spend_last_week', { calendar_estimate: CALENDAR_ESTIMATE_USD, reword_estimate: REWORD_ESTIMATE_USD });
  const spent = Number(data);
  if (error || !Number.isFinite(spent)) return 'unknown';
  return spent + estimate <= WEEKLY_BUDGET_USD + 1e-9 ? 'ok' : 'over';
}
