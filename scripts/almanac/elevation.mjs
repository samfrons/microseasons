#!/usr/bin/env node
/**
 * Builds the picture of the world's heights behind the "Terrain" view of the
 * map of ties: land height and sea-floor depth for every quarter degree, from
 * NOAA's ETOPO1 (public domain), packed into one small grey picture the page
 * reads point by point.
 *
 *   node scripts/almanac/elevation.mjs
 *
 * One request to NOAA's data server (free, no key, about 25 MB of text), so
 * there is nothing to pace. The heights never change: run it again only if
 * the file is lost or a different size is wanted.
 *
 * The picture has two layers. Red is the height, packed into one value (0 to
 * 255) so that low ground and shallow sea keep fine steps and only the high
 * peaks and deep trenches are coarse:
 *   red = 128 + sign(h) * sqrt(|h| / 9000) * 127.
 * Green is how icy the land is (0 none, 255 ice sheet), read from the white
 * of NASA's Blue Marble picture already in the site, so the ice sheets are
 * drawn as ice and not as high desert. The page unpacks both (EarthDisc.tsx).
 */
import fs from 'node:fs';
import sharp from 'sharp';

const STRIDE = 15; // every 15th arc-minute: a quarter of a degree
const OUT = 'public/images/maps/heights-900.webp';
const EARTH = 'public/images/maps/earth-2048.jpg';
const W = 900;
const H = 450;
const url = `https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.csv?altitude[(-90.0):${STRIDE}:(90.0)][(-180.0):${STRIDE}:(180.0)]`;

const res = await fetch(url, { headers: { 'User-Agent': 'microseasons-calendar-maker' } });
if (!res.ok) throw new Error(`NOAA answered ${res.status}`);
const lines = (await res.text()).split('\n').slice(2).filter(Boolean);
const cols = 21600 / STRIDE + 1;
const rows = 10800 / STRIDE + 1;
if (lines.length !== rows * cols) throw new Error(`expected ${rows * cols} heights, got ${lines.length}`);

// The file runs south to north; a picture runs north to south. The last column repeats the first (180° east is 180° west), so it is dropped.
const w = cols - 1;
const grey = Buffer.alloc(rows * w);
for (let r = 0; r < rows; r += 1) {
  for (let c = 0; c < w; c += 1) {
    const h = Number(lines[r * cols + c].split(',')[2]);
    grey[(rows - 1 - r) * w + c] = Math.max(0, Math.min(255, Math.round(128 + Math.sign(h) * Math.sqrt(Math.min(9000, Math.abs(h)) / 9000) * 127)));
  }
}
fs.mkdirSync('public/images/maps', { recursive: true });
// Each read says how many values it gives per point, and the loop below steps by that: taking it for granted once scrambled the picture.
const { data: red, info: redInfo } = await sharp(grey, { raw: { width: w, height: rows, channels: 1 } }).resize(W, H, { kernel: 'cubic' }).raw().toBuffer({ resolveWithObject: true });
const { data: earth, info: earthInfo } = await sharp(EARTH).resize(W, H, { kernel: 'cubic' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const rc = redInfo.channels;
const ec = earthInfo.channels;
if (red.length !== W * H * rc || earth.length !== W * H * ec || ec < 3) throw new Error(`unexpected picture shapes: ${red.length} and ${earth.length}`);
const out = Buffer.alloc(W * H * 3);
const step = (lo, hi, x) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
for (let i = 0; i < W * H; i += 1) {
  const [r, g, b] = [earth[i * ec], earth[i * ec + 1], earth[i * ec + 2]];
  // Ice is land that is bright and nearly colourless in the satellite picture (sand is bright but yellow).
  const white = step(150, 215, Math.min(r, g, b)) * (1 - step(28, 52, Math.max(r, g, b) - Math.min(r, g, b)));
  out[i * 3] = red[i * rc];
  out[i * 3 + 1] = red[i * rc] > 128 ? Math.round(white * 255) : 0;
}
await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ lossless: true, effort: 6 }).toFile(OUT);
console.log(`Height values per point ${rc}, satellite values per point ${ec}.`);
console.log(`Wrote ${OUT}: ${(fs.statSync(OUT).size / 1024).toFixed(0)} kB from ${rows * cols} heights.`);
