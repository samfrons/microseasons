#!/usr/bin/env node
/**
 * Mobile model audit: opens each 3D model on an emulated iPhone with a slowed
 * CPU and a mobile network, scrolls to it, and fails if it never finishes
 * drawing, throws, or takes longer than the budget.
 *
 *   npm run build && npx next start -p 3100 &
 *   node scripts/mobile-models-audit.js [baseUrl]
 *
 * Env: MBPS (default 9), RTT ms (60), CPU slowdown (4), BUDGET ms from opening
 * the page to a drawn model (8000), CHROMIUM_PATH for a non-Playwright Chromium.
 */
const { chromium, devices } = require('@playwright/test');

const base = process.argv[2] || 'http://localhost:3100';
const MODELS = [
  ['/installation', '#parts'],
  ['/installation', '#build'],
  ['/installation', '#whole'],
  ['/', '#hall'],
  ['/', '#installation'],
  ['/de', '#hall'],
  ['/observatory', '#hall'],
  ['/standing-calendar', '#model'],
  ['/inspiration', '#light-box'],
  ['/classroom', '#cell'],
  ['/de/classroom', '#cell'],
  ['/las', '#object'],
];
const env = (k, d) => Number(process.env[k] || d);

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    // A software GPU, so the check runs the same on any machine. GPU=real uses this machine's, for a fair read when it is busy.
    args: process.env.GPU === 'real' ? [] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  let failures = 0;
  for (const [path, anchor] of MODELS) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: env('RTT', 60), downloadThroughput: (env('MBPS', 9) * 1e6) / 8, uploadThroughput: 750e3 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: env('CPU', 4) });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const t0 = Date.now();
    await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 120000 });
    const frame = page.locator(`${anchor} [data-model-ready]`).first();
    await frame.scrollIntoViewIfNeeded();
    let ready = null;
    try {
      await page.waitForFunction((a) => document.querySelector(`${a} [data-model-ready]`)?.dataset.modelReady === 'true', anchor, { timeout: 90000, polling: 100 });
      ready = Date.now() - t0;
    } catch {}
    const note = (await frame.textContent()) || '';
    const bad = ready === null || ready > env('BUDGET', 8000) || errors.length || /still picture/i.test(note);
    if (bad) failures++;
    console.log(`${bad ? 'FAIL' : 'ok  '} ${path}${anchor} ${ready === null ? 'never drew' : `drawn ${ready}ms after opening`}`);
    errors.forEach((e) => console.log(`       error: ${e.slice(0, 120)}`));
    await ctx.close();
  }
  await browser.close();
  process.exit(failures ? 1 : 0);
})();
