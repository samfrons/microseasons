#!/usr/bin/env node
/**
 * Loading audit: opens every page on an emulated phone (slowed CPU, mobile
 * network) and on a desktop, and prints how long the page took to show its
 * main content, how much it downloaded, how long the page was frozen, and how
 * many words a visitor faces before opening anything. It then reads the page
 * to its end and prints what had been downloaded by then, and how many other
 * pages were fetched in the background along the way: a link that fetches its
 * page merely for being on screen shows up there.
 *
 *   npm run build && npx next start -p 3100 &
 *   node scripts/load-audit.js [baseUrl] [/path,/path]
 *
 * Fails (exit 1) when a page goes over a budget on the phone:
 *   LCP_BUDGET   ms until the largest thing on the first screen is drawn (4000)
 *   BYTES_BUDGET kB downloaded before the visitor scrolls (1500)
 * and, on phone or desktop, when a page fetches another page in the background.
 *   TBT_BUDGET   ms the page was frozen while loading (printed always; a failure only when set,
 *                since the software GPU this runs on by default makes 3D pages look far slower than a phone is)
 * Other env: MBPS (9), RTT ms (60), CPU slowdown (4), GPU=real, JSON=path to save the
 * numbers, CHROMIUM_PATH for a non-Playwright Chromium.
 */
const fs = require('fs');
const { chromium, devices } = require('@playwright/test');

const base = process.argv[2] || 'http://localhost:3100';
const pages = process.argv[3]
  ? process.argv[3].split(',')
  : ['/', '/de', '/overview', '/about', '/de/about', '/calendar', '/de/calendar', '/observatory', '/observatory/instrument', '/standing-calendar', '/installation', '/classroom', '/de/classroom', '/methodology', '/generate', '/las', '/inspiration', '/living-rhythms', '/loop', '/dissonance', '/dissonance/migrant-birds-and-the-caterpillar-peak', '/dissonance/sources'];
const env = (k, d) => Number(process.env[k] || d);
const kB = (n) => Math.round(n / 1024);

const PROFILES = [
  { name: 'phone', context: { ...devices['iPhone 13'] }, throttle: true },
  { name: 'desktop', context: { viewport: { width: 1440, height: 900 } }, throttle: false },
];

/** Runs in the page before anything else: records paint, shift and long-task entries. */
function observe() {
  window.__m = { lcp: 0, cls: 0, tbt: 0, fcp: 0 };
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.tbt += Math.max(0, e.duration - 50); }).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
}

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    // A software GPU by default, so the check runs the same on any machine; GPU=real uses this machine's.
    args: process.env.GPU === 'real' ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const rows = [];
  let failures = 0;
  for (const path of pages) {
    for (const profile of PROFILES) {
      const ctx = await browser.newContext(profile.context);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Network.enable');
      if (profile.throttle) {
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: env('RTT', 60), downloadThroughput: (env('MBPS', 9) * 1e6) / 8, uploadThroughput: 750e3 / 8 });
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: env('CPU', 4) });
      }
      const types = new Map();
      const bytes = { script: 0, image: 0, font: 0, css: 0, other: 0 };
      cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
      // Next fetches a linked page ahead of a click with ?_rsc= in the address.
      const ahead = new Set();
      cdp.on('Network.requestWillBeSent', (e) => {
        const u = new URL(e.request.url);
        if (u.searchParams.has('_rsc') && u.pathname !== path) ahead.add(u.pathname);
      });
      cdp.on('Network.loadingFinished', (e) => {
        const t = types.get(e.requestId);
        const key = t === 'Script' ? 'script' : t === 'Image' ? 'image' : t === 'Font' ? 'font' : t === 'Stylesheet' ? 'css' : 'other';
        bytes[key] += e.encodedDataLength;
      });
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript(observe);
      await page.goto(base + path, { waitUntil: 'load', timeout: 120000 });
      // Let idle-time downloads and late paints settle, without scrolling.
      await page.waitForTimeout(profile.throttle ? 6000 : 3000);
      const m = await page.evaluate(() => {
        const words = (s) => (s.trim().match(/\S+/g) || []).length;
        const main = document.querySelector('main') || document.body;
        return {
          ...window.__m,
          shown: words(main.innerText || ''),
          all: words(main.textContent || ''),
          screens: Math.round((document.documentElement.scrollHeight / window.innerHeight) * 10) / 10,
          folds: document.querySelectorAll('details').length,
        };
      });
      const total = Object.values(bytes).reduce((a, b) => a + b, 0);
      const first = { ...bytes };
      // Read to the end: a screen at a time, with time for what comes into view to load.
      for (let i = 0; i < Math.min(80, Math.ceil(m.screens)); i++) {
        await page.evaluate(() => window.scrollBy({ top: window.innerHeight, behavior: 'instant' }));
        await page.waitForTimeout(200);
      }
      await page.waitForTimeout(profile.throttle ? 4000 : 2000);
      const end = Object.values(bytes).reduce((a, b) => a + b, 0);
      const row = { path, profile: profile.name, lcp: Math.round(m.lcp), fcp: Math.round(m.fcp), tbt: Math.round(m.tbt), cls: Math.round(m.cls * 1000) / 1000, kB: kB(total), js: kB(first.script), img: kB(first.image), font: kB(first.font), words: m.shown, wordsAll: m.all, screens: m.screens, folds: m.folds, endKB: kB(end), ahead: [...ahead].sort(), errors };
      const over = profile.throttle && (row.lcp > env('LCP_BUDGET', 4000) || row.kB > env('BYTES_BUDGET', 1500) || (process.env.TBT_BUDGET ? row.tbt > env('TBT_BUDGET', 1500) : false));
      // No page may fetch another page before the reader points at a link to it.
      const bad = over || errors.length || row.ahead.length;
      if (bad) failures++;
      rows.push(row);
      console.log(`${bad ? 'FAIL' : 'ok  '} ${path.padEnd(24)} ${profile.name.padEnd(7)} shown ${String(row.lcp).padStart(5)}ms  frozen ${String(row.tbt).padStart(5)}ms  shift ${row.cls.toFixed(3)}  ${String(row.kB).padStart(5)}kB (js ${row.js}, img ${row.img}, font ${row.font})  words ${row.words}/${row.wordsAll}  ${row.screens} screens  ${row.folds} folds  | by the end ${row.endKB}kB, ${row.ahead.length} other pages fetched${row.ahead.length ? ': ' + row.ahead.join(' ') : ''}`);
      errors.forEach((e) => console.log(`       error: ${e.slice(0, 140)}`));
      await ctx.close();
    }
  }
  await browser.close();
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(rows, null, 2));
  process.exit(failures ? 1 : 0);
})();
