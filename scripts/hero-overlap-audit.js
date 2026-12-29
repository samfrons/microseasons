#!/usr/bin/env node
/**
 * Hero overlap audit: on portrait phones, the closed cover of the Observatory
 * (the homepage hero and the top of /observatory) must give the 3D hall a clear
 * band of its own. Fails if the hall's box meets the headline or any button in
 * the top block, or if the page scrolls sideways.
 *
 *   npm run build && npx next start -p 3100 &
 *   node scripts/hero-overlap-audit.js [baseUrl]
 *
 * Env: CHROMIUM_PATH for a non-Playwright Chromium.
 */
const { chromium } = require('@playwright/test');

const base = process.argv[2] || 'http://localhost:3100';
const PAGES = ['/', '/de', '/observatory'];
const SIZES = [[320, 640], [375, 760], [390, 844], [430, 932]];

(async () => {
  const browser = await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  let failures = 0;
  for (const path of PAGES) {
    for (const [width, height] of SIZES) {
      const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(base + path, { waitUntil: 'domcontentloaded', timeout: 120000 });
      await page.waitForSelector('[data-hero-hall]', { timeout: 60000 });
      // Let the layout settle: the hall band is measured after the first paint.
      await page.waitForTimeout(1200);
      const r = await page.evaluate(() => {
        const hall = document.querySelector('[data-hero-hall]').getBoundingClientRect();
        const top = document.querySelector('[data-hero-top]');
        const hits = [];
        if (!top) return { missing: true };
        for (const el of [top.querySelector('h1'), ...top.querySelectorAll('button, a')]) {
          const b = el.getBoundingClientRect();
          if (b.width && b.height && b.left < hall.right && b.right > hall.left && b.top < hall.bottom && b.bottom > hall.top) hits.push((el.textContent || '').trim().slice(0, 24));
        }
        return { hits, hallH: Math.round(hall.height), sideways: document.documentElement.scrollWidth > window.innerWidth };
      });
      const bad = r.missing || r.hits.length || r.sideways || errors.length || r.hallH < 150;
      if (bad) failures++;
      console.log(`${bad ? 'FAIL' : 'ok  '} ${path} ${width}x${height}${r.missing ? ' no cover found' : ` hall ${r.hallH}px tall${r.hits.length ? `, overlaps: ${r.hits.join(', ')}` : ''}${r.sideways ? ', scrolls sideways' : ''}`}`);
      errors.forEach((e) => console.log(`       error: ${e.slice(0, 120)}`));
      await ctx.close();
    }
  }
  await browser.close();
  process.exit(failures ? 1 : 0);
})();
