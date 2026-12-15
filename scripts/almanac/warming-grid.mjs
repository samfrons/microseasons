#!/usr/bin/env node
/**
 * Builds the grid behind the "Warming" view of the map of ties: for a point
 * every 10 degrees over the whole Earth, how much warmer the year is in the
 * last fifteen years than in 1981 to 1995, in NASA's weather model (the same
 * model, and the same two periods, as every "then and now" figure on the
 * maker page).
 *
 *   node scripts/almanac/warming-grid.mjs [lastYear] [stepInDegrees]
 *
 * NASA POWER is free and needs no key, but it refuses a caller who asks too
 * fast: about 900 requests in a minute got this machine turned away
 * ("answered 429") on 2026-12-14. So this asks one point at a time with a
 * pause between, about one a second: 648 points at 10 degrees take about a
 * quarter of an hour, 2,592 points at 5 degrees about an hour. It keeps what
 * it has in a file beside the result, so a run that is stopped or turned away
 * carries on from where it was when started again.
 *
 * Run it once a year, after January, when the last year is complete. Writes
 * public/data/almanac/warming-grid.json (a few kB).
 */
import fs from 'node:fs';

const THEN = [1981, 1995];
const toYear = Number(process.argv[2]) || new Date().getUTCFullYear() - 1;
const STEP = Number(process.argv[3]) || 10;
const NOW = [toYear - 14, toYear];
const OUT = 'public/data/almanac/warming-grid.json';
const PARTIAL = `${OUT}.partial-${STEP}-${toYear}`;
const PAUSE_MS = 900;

const lats = Array.from({ length: 180 / STEP }, (_, i) => -90 + STEP / 2 + i * STEP);
const lons = Array.from({ length: 360 / STEP }, (_, i) => -180 + STEP / 2 + i * STEP);
const points = lats.flatMap((lat) => lons.map((lon) => ({ lat, lon })));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function warming({ lat, lon }) {
  const url = `https://power.larc.nasa.gov/api/temporal/monthly/point?parameters=T2M&community=AG&longitude=${lon}&latitude=${lat}&start=${THEN[0]}&end=${NOW[1]}&format=JSON`;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'microseasons-calendar-maker' }, signal: AbortSignal.timeout(60000) });
      if (res.status === 429) throw Object.assign(new Error('answered 429 (asked too fast)'), { slowDown: true });
      if (!res.ok) throw new Error(`answered ${res.status}`);
      const t = (await res.json()).properties.parameter.T2M;
      // Key "YYYY13" is the mean of the year; -999 marks a gap.
      const mean = ([a, b]) => {
        const v = [];
        for (let y = a; y <= b; y += 1) if (t[`${y}13`] > -900) v.push(t[`${y}13`]);
        if (v.length < 12) throw new Error('too many missing years');
        return v.reduce((x, y) => x + y, 0) / v.length;
      };
      return Math.round((mean(NOW) - mean(THEN)) * 10);
    } catch (e) {
      if (attempt >= 8) throw new Error(`${lat}, ${lon}: ${e.message}`);
      // Turned away for asking too fast: stand back for minutes, not seconds.
      await wait(e.slowDown ? 90000 * (attempt + 1) : 3000 * (attempt + 1));
    }
  }
}

fs.mkdirSync('public/data/almanac', { recursive: true });
const values = fs.existsSync(PARTIAL) ? JSON.parse(fs.readFileSync(PARTIAL, 'utf8')) : new Array(points.length).fill(null);
const had = values.filter((v) => v !== null).length;
if (had) console.log(`Carrying on: ${had} of ${points.length} points already read.`);
const started = Date.now();
let read = 0;
for (let i = 0; i < points.length; i += 1) {
  if (values[i] !== null) continue;
  values[i] = await warming(points[i]);
  read += 1;
  if (read % 20 === 0) fs.writeFileSync(PARTIAL, JSON.stringify(values));
  if (read % 100 === 0) console.log(`${had + read} of ${points.length} points, ${Math.round((Date.now() - started) / 1000)} s`);
  await wait(PAUSE_MS);
}

fs.writeFileSync(
  OUT,
  JSON.stringify({
    source: 'NASA POWER (MERRA-2), mean temperature of the year at 2 m',
    thenYears: THEN,
    nowYears: NOW,
    step: STEP,
    // Rows run from south to north, each from west to east; a value is tenths of a °C, now minus then, at the middle of its cell.
    rows: lats.length,
    cols: lons.length,
    values,
  }),
);
fs.rmSync(PARTIAL, { force: true });
const sorted = [...values].sort((a, b) => a - b);
console.log(`Wrote ${OUT}: ${values.length} points, from ${sorted[0] / 10} to ${sorted[sorted.length - 1] / 10} °C, middle ${sorted[sorted.length >> 1] / 10} °C.`);
