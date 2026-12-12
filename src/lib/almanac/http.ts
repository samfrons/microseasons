/**
 * One way to read the public services the calendar-maker draws on: a time
 * limit, a plain client name, and Next's own cache so the same question is
 * not asked of a free service twice in a day.
 */
export async function getJson<T>(url: string, opts: { timeoutMs?: number; cacheSeconds?: number } = {}): Promise<T> {
  const { timeoutMs = 15000, cacheSeconds = 86400 } = opts;
  // A free service that says "slow down" or stumbles is asked again, twice at most, after a pause.
  const waits = [1500, 4000];
  for (let attempt = 0; ; attempt += 1) {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'User-Agent': 'microseasons-calendar-maker' },
      signal: AbortSignal.timeout(timeoutMs),
      next: { revalidate: cacheSeconds },
    });
    if (res.ok) return (await res.json()) as T;
    const again = [429, 502, 503, 504].includes(res.status) && attempt < waits.length;
    if (!again) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
    const asked = Number(res.headers.get('retry-after')) * 1000;
    await new Promise((r) => setTimeout(r, asked > 0 ? Math.min(asked, 8000) : waits[attempt]));
  }
}

/** Run a job for every item, at most `limit` at a time, keeping the order. */
export async function pool<T, R>(items: T[], limit: number, job: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      out[i] = await job(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}
