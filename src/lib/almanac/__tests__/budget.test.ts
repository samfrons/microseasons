import type { SupabaseClient } from '@supabase/supabase-js';
import { CALENDAR_ESTIMATE_USD, REWORD_ESTIMATE_USD, WEEKLY_BUDGET_USD, roomFor } from '../budget';

const db = (data: unknown, error: unknown = null) => ({ rpc: async () => ({ data, error }) }) as unknown as SupabaseClient;

describe('the weekly writing budget', () => {
  it('is one US dollar unless set otherwise', () => {
    expect(WEEKLY_BUDGET_USD).toBe(1);
  });

  it('lets a calendar start only while the week’s spend leaves room for it', async () => {
    expect(await roomFor(db(0), CALENDAR_ESTIMATE_USD)).toBe('ok');
    expect(await roomFor(db(WEEKLY_BUDGET_USD - CALENDAR_ESTIMATE_USD), CALENDAR_ESTIMATE_USD)).toBe('ok');
    expect(await roomFor(db(WEEKLY_BUDGET_USD - CALENDAR_ESTIMATE_USD + 0.01), CALENDAR_ESTIMATE_USD)).toBe('over');
    // A single entry still fits where a whole calendar does not.
    expect(await roomFor(db(WEEKLY_BUDGET_USD - CALENDAR_ESTIMATE_USD + 0.01), REWORD_ESTIMATE_USD)).toBe('ok');
    expect(await roomFor(db(1), REWORD_ESTIMATE_USD)).toBe('over');
    // The database hands numbers back as text.
    expect(await roomFor(db('0.9900'), REWORD_ESTIMATE_USD)).toBe('ok');
  });

  it('writes nothing when the spend cannot be read', async () => {
    expect(await roomFor(db(null, { message: 'down' }), REWORD_ESTIMATE_USD)).toBe('unknown');
    expect(await roomFor(db('not a number'), REWORD_ESTIMATE_USD)).toBe('unknown');
  });
});
