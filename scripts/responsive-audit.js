#!/usr/bin/env node
/**
 * Responsive audit: loads every page at phone, tablet and desktop widths and
 * fails if anything scrolls sideways or a page throws.
 *
 *   npm run build && npx next start -p 3100 &
 *   node scripts/responsive-audit.js [baseUrl] [/path,/path]
 *
 * Exit code 1 when any page overflows or errors. Set CHROMIUM_PATH to use a
 * Chromium other than the one Playwright installed.
 */
const { chromium } = require('@playwright/test');

const base = process.argv[2] || 'http://localhost:3100';
const pages = process.argv[3]
  ? process.argv[3].split(',')
  : ['/', '/de', '/overview', '/about', '/de/about', '/calendar', '/de/calendar', '/observatory', '/standing-calendar', '/classroom', '/de/classroom', '/installation', '/methodology', '/generate', '/observatory/instrument', '/las', '/inspiration', '/living-rhythms', '/loop', '/dissonance', '/dissonance/migrant-birds-and-the-caterpillar-peak', '/dissonance/sources'];
const widths = [320, 375, 768, 1024, 1280, 1440];

(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  let failures = 0;
  for (const path of pages) {
    for (const width of widths) {
      const ctx = await browser.newContext({ viewport: { width, height: 800 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + path, { waitUntil: 'networkidle', timeout: 60000 });
      await page.waitForTimeout(800);
      const { vw, sw, culprits } = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const culprits = [];
        for (const el of document.querySelectorAll('body *')) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.right <= vw + 0.5) continue;
          // report the deepest offenders, not every ancestor
          if ([...el.children].some((c) => c.getBoundingClientRect().right > vw + 0.5)) continue;
          culprits.push(`${el.tagName.toLowerCase()}.${String(el.className?.baseVal ?? el.className).slice(0, 40)} right=${Math.round(r.right)}`);
        }
        return { vw, sw: document.documentElement.scrollWidth, culprits: culprits.slice(0, 4) };
      });
      const bad = sw > vw || errors.length;
      if (bad) failures++;
      console.log(`${bad ? 'FAIL' : 'ok  '} ${path} @${width}px${sw > vw ? ` scrolls sideways (${sw}px)` : ''}`);
      if (sw > vw) culprits.forEach((c) => console.log(`       ${c}`));
      errors.forEach((e) => console.log(`       error: ${e.slice(0, 120)}`));
      await ctx.close();
    }
  }
  await browser.close();
  process.exit(failures ? 1 : 0);
})();
