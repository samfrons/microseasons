/**
 * One way to read the public services the calendar-maker draws on: a time
 * limit, a plain client name, and Next's own cache so the same question is
 * not asked of a free service twice in a day.
 */
export async function getJson<T>(url: string, opts: { timeoutMs?: number; cacheSeconds?: number } = {}): Promise<T> {
  const { timeoutMs = 15000, cacheSeconds = 86400 } = opts;
  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'microseasons-calendar-maker' },
    signal: AbortSignal.timeout(timeoutMs),
    next: { revalidate: cacheSeconds },
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} answered ${res.status}`);
  return (await res.json()) as T;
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
