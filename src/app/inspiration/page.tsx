/**
 * /inspiration: how the idea has looked, stage by stage. A working page for
 * the owner and collaborators. It is NOT in the menu, the footer or the
 * homepage, and search engines are asked not to list it; reach it by address.
 *
 * Oldest first. Pictures of earlier site designs are screenshots of sections
 * that have since been removed from the site (they remain in the history of
 * `main`). The last stage is a new concept, drawn live.
 */
import type { Metadata } from 'next';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { LightBoxStage } from '@/components/Inspiration/LightBoxStage';
import type { Ground, LightBoxSeason } from '@/components/Inspiration/lightBoxShapes';
import { SiteFooter } from '@/components/Commons/ui';
import { microseasons } from '@/data/microseasons';
import { CONCEPT_PICTURES, PANEL_VERSIONS } from '@/data/panelVersions';
import { FONT_MONO, INK, INK_2, LINE, SOFT } from '@/lib/design';
import { areas } from '@/lib/scales';
import { dateRange, koOn } from '@/lib/seasons';
import { waterFor } from '@/lib/twin/water';
import { sized } from '@/lib/img';

export const metadata: Metadata = {
  title: 'How the idea has looked | Microseasons',
  description: 'A working page: every form the Microseasons calendar has taken, from a board of wooden tiles to a hall of living panels, and one new concept.',
  robots: { index: false, follow: false },
};

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const };
const wrap = 'mx-auto w-full max-w-[1280px] px-5 md:px-10';

/**
 * The height of the ground over the Berlin square, 0 (lowest) to 1 (highest).
 * Smoothed four times over, each point with its four neighbours, so a board
 * cut along one height has broad, clean edges and no specks.
 */
function groundGrid(): Ground {
  const a = areas.berlin;
  // The board is cut from a grid of 64 points a side; the stored one is finer, so average it down.
  const f = Math.max(1, Math.round(a.elevN / 64));
  const n = Math.floor(a.elevN / f);
  const coarse: number[] = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      let sum = 0;
      for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) sum += a.elev[(j * f + y) * a.elevN + i * f + x];
      coarse.push(sum / (f * f));
    }
  const lo = Math.min(...coarse);
  const hi = Math.max(...coarse);
  let h = coarse.map((v) => (v - lo) / (hi - lo || 1));
  for (let pass = 0; pass < 4; pass++) {
    const at = (i: number, j: number) => h[Math.min(n - 1, Math.max(0, j)) * n + Math.min(n - 1, Math.max(0, i))];
    const next: number[] = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) next.push((at(i, j) * 4 + at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 8);
    h = next;
  }
  return { n, h: h.map((v) => Math.round(v * 1000) / 1000) };
}

/** How many days a season lasts, counted on a year of 365 days. */
function daysIn(m: (typeof microseasons)[number]): number {
  const of = (d: { month: number; day: number }) => Math.round((Date.UTC(2025, d.month - 1, d.day) - Date.UTC(2025, 0, 1)) / 86400000);
  return ((of(m.endDate) - of(m.startDate) + 365) % 365) + 1;
}

function Picture({ src, alt, note, ratio = '16 / 10', sizes = '(min-width: 1024px) 40vw, (min-width: 768px) 50vw, 100vw' }: { src: string; alt: string; note?: string; ratio?: string; /** How wide it is shown; the link still opens the full-size picture. */ sizes?: string }) {
  return (
    <figure className="m-0 min-w-0">
      <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden" style={{ borderRadius: 12, border: `1px solid ${LINE}`, background: SOFT, aspectRatio: ratio }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img {...sized(src, sizes)} alt={alt} loading="lazy" decoding="async" className="h-full w-full object-cover object-top" />
      </a>
      {note && (
        <figcaption className="mt-2" style={{ color: INK_2, fontSize: 14, lineHeight: 1.45 }}>
          {note}
        </figcaption>
      )}
    </figure>
  );
}

function Stage({ n, when, title, kind, children, lead }: { n: string; when: string; title: string; kind: string; lead: string; children: React.ReactNode }) {
  return (
    <section className={`${wrap} py-14 md:py-20`} style={{ borderTop: `1px solid ${INK}` }} aria-labelledby={`stage-${n}`}>
      <div className="grid grid-cols-1 gap-x-10 gap-y-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <div>
          <p className="tabular-nums" style={{ ...mono, margin: 0 }}>
            {n} · {when}
          </p>
          <p className="mt-2 inline-block rounded-full px-2 py-1" style={{ ...mono, fontSize: 10, border: `1px solid ${INK}`, margin: '8px 0 0' }}>
            {kind}
          </p>
        </div>
        <div className="min-w-0">
          <h2 id={`stage-${n}`} className="text-[clamp(1.7rem,3.2vw,2.6rem)]" style={{ letterSpacing: '-0.03em', lineHeight: 1.08, margin: 0, maxWidth: '22ch' }}>
            {title}
          </h2>
          <p className="mt-4" style={{ color: INK_2, lineHeight: 1.6, maxWidth: '62ch', fontSize: 17 }}>
            {lead}
          </p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  );
}

/** The 3D versions in the order they were drawn, not the order the installation page lists them. */
const MODEL_ORDER = ['table-flat', 'table-upright', 'table-beside', 'table-below', 'panel-built', 'panel-apart', 'table-touch', 'table', 'ring', 'hall', 'monolith', 'standing-grid'];

export default function InspirationPage() {
  const ground = groundGrid();
  const seasons: LightBoxSeason[] = microseasons.slice(0, 72).map((m) => {
    const w = waterFor(m.id);
    return { id: m.id, name: m.nameEn, dates: dateRange(m), days: daysIn(m), colour: w.colour, deep: w.deep, density: w.density, level: w.level, bubbles: w.bubbles, words: w.words };
  });
  const models = MODEL_ORDER.map((k) => PANEL_VERSIONS.find((v) => v.img === k)).filter((v): v is (typeof PANEL_VERSIONS)[number] => !!v);

  return (
    <main className="ms overflow-x-clip" style={{ background: '#fff', color: INK, paddingTop: 96 }}>
      <header className={`${wrap} pb-14 pt-10 md:pb-20`}>
        <p style={{ ...mono, color: INK_2, margin: 0 }}>Microseasons · working page · not in the menu</p>
        <h1 className="mt-4 text-[clamp(2.4rem,6vw,5rem)]" style={{ letterSpacing: '-0.04em', lineHeight: 0.98, margin: '16px 0 0', maxWidth: '16ch' }}>
          How the idea has looked.
        </h1>
        <p className="mt-6" style={{ fontSize: 19, lineHeight: 1.55, maxWidth: '60ch' }}>
          Every form the calendar has taken so far, oldest first: a board of wooden tiles, a wall of living panels, engineering drawings, models you can turn, and at the end one new concept. Kept so that nothing good is lost when the
          site moves on.
        </p>
        <p className="mt-4" style={{ ...mono, color: INK_2, textTransform: 'none', letterSpacing: '0.02em', lineHeight: 1.5, maxWidth: '70ch' }}>
          Nothing on this page has been built. Pictures marked “concept picture” were made with an image generator; they are not photographs.
        </p>
      </header>

      <Stage
        n="01"
        when="November 2025"
        kind="Site design, removed"
        title="A board of wooden tiles."
        lead="The first form was a product: a walnut board of numbered tiles for one month, with the current five days lit in gold and the season’s name underneath. The idea of marking five days at a time starts here."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Picture src="/images/inspiration/tile-calendar-mockups.jpg" alt="Five drawn mock-ups of a walnut board holding numbered tiles, some lit in gold" note="Five mock-ups: whole board, tiles close up, on a wall, taken apart, and at hand size." ratio="1280 / 1100" />
          <div className="grid gap-5">
            <Picture src="/images/inspiration/tile-calendar.jpg" alt="A large tilted drawing of the walnut tile board" note="The product page’s opening." ratio="1280 / 760" />
            <Picture src="/images/inspiration/venue-concepts.jpg" alt="A page offering the tile board for an office, a home, a café or a gallery" note="“Designed for every space”: the board placed in four kinds of room." ratio="1280 / 800" />
          </div>
        </div>
      </Stage>

      <Stage
        n="02"
        when="December 2025"
        kind="Concept pictures"
        title="A wall of living panels, in oak."
        lead="The tiles became windows of living algae. These pictures looked for the feel of it: pale oak, warm light from behind, a season engraved beside each window, small lights for the days. The living culture, the backlight and the engraving all survive in the current design."
      >
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {CONCEPT_PICTURES.map((c) => (
            <li key={c.img} className="min-w-0">
              <Picture src={`/images/concepts/${c.img}.jpg`} alt={c.alt} ratio="1 / 1" sizes="(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw" />
              <p style={{ margin: '10px 0 0', fontSize: 15, lineHeight: 1.3 }}>{c.name}</p>
              <p style={{ ...mono, fontSize: 10, color: INK_2, margin: '4px 0 0' }}>Concept picture, not a photograph</p>
            </li>
          ))}
        </ul>
      </Stage>

      <Stage
        n="03"
        when="2026"
        kind="Site design, removed"
        title="The site opens on the wall."
        lead="For most of 2026 the homepage opened on the wall of colour with the current season beside it, and offered a globe for choosing a place. Both were replaced when the records for one real place, Tempelhofer Feld, became the centre of the site."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Picture src="/images/inspiration/site-2025-living-wall.jpg" alt="An earlier homepage: “A living calendar that breathes”, with a picture of a wall of coloured panels" note="“A living calendar that breathes.”" ratio="1280 / 760" />
          <Picture src="/images/inspiration/globe.jpg" alt="A globe drawn in dotted lines on black, with one place marked" note="A globe of dotted lines for choosing a place." ratio="1280 / 640" />
        </div>
      </Stage>

      <Stage
        n="04"
        when="September 2026"
        kind="Engineering drawings, live"
        title="Drawn as an engineer would draw it."
        lead="The wall became a freestanding object with water, pumps and a fuel cell behind every window, drawn as four engineering sheets from one set of numbers. For a while the site opened on the drawing itself."
      >
        <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-start">
          <Picture src="/images/inspiration/site-2026-drawing.jpg" alt="An earlier homepage opening on a blue engineering drawing of both faces of the calendar" note="The homepage opening on sheet one of the drawings." ratio="1280 / 900" />
          <p style={{ color: INK_2, lineHeight: 1.6, margin: 0 }}>
            The four sheets are still on the site, under{' '}
            <Link href="/installation#drawings" className="underline underline-offset-4" style={{ color: INK }}>
              The drawings
            </Link>{' '}
            on the installation page: both faces, the water and power diagram, one panel’s diagram, and the venue plan.
          </p>
        </div>
      </Stage>

      <Stage
        n="05"
        when="December 2026"
        kind="3D models, live"
        title="Models you can turn."
        lead="Twelve versions drawn in three dimensions, in the order they were made: the ground laid flat as a table, then stood upright in oak, then joined to a glass panel of algae; then seventy-two of them in a ring, in a hall, in one wall, and on one stand. Each opens as a model."
      >
        <ol className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {models.map((v, i) => (
            <li key={v.img} className="min-w-0">
              <Link href={v.href} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img {...sized(`/images/models/${v.img}.jpg`, '(min-width: 1024px) 20vw, (min-width: 768px) 33vw, 50vw')} alt={v.alt} loading="lazy" decoding="async" className="aspect-square h-auto w-full object-cover" style={{ borderRadius: 12, border: `1px solid ${LINE}`, background: SOFT }} />
                <p className="tabular-nums" style={{ ...mono, color: INK_2, margin: '10px 0 0' }}>
                  {String(i + 1).padStart(2, '0')}
                </p>
                <p className="underline-offset-4 group-hover:underline" style={{ margin: '2px 0 0', fontSize: 16, lineHeight: 1.25 }}>
                  {v.name}
                </p>
                <p style={{ margin: '4px 0 0', color: INK_2, fontSize: 14, lineHeight: 1.45 }}>{v.note}</p>
              </Link>
            </li>
          ))}
        </ol>
      </Stage>

      <Stage
        n="06"
        when="December 2026"
        kind="New concept, 3D model"
        title="The light-box panel."
        lead="Our panel and the light box, put together. The back of the box is the panel as it is now: glass holding living culture over mud, in that season’s colour, lit from behind. In front of it the ground of Tempelhofer Feld, which the panel already carries in oak, is cut into six layers of wood along its real contours and stacked, so the light comes up through the low ground. A sheet of clear lucite follows the lowest contour and glows along its cut edge. The season’s own drawing is cut out dark and stands in front. Two boxes sit side by side on a shelf, this season and the next. It is a 3D model, so the light and the shadows are real."
      >
        <LightBoxStage seasons={seasons} ground={ground} today={koOn(new Date())} />
        <ul className="mt-12 grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-3" style={{ listStyle: 'none', padding: 0, margin: '48px 0 0', borderTop: `1px solid ${LINE}`, paddingTop: 20 }}>
          {[
            ['What it keeps', 'Living culture over mud, the backlight, the season’s drawing, and water that follows the season: everything the standing calendar has.'],
            ['What it adds', 'Light through the ground. The culture is seen through the land it grows on, and each season is known by its own cut-out drawing before any word is read.'],
            ['What is not worked out', 'How deep the box must be for the glass, the lights and the six layers, and how the wood stays dry in front of the glass. No part has been drawn for making.'],
          ].map(([k, v]) => (
            <li key={k} className="min-w-0">
              <p style={{ ...mono, margin: 0 }}>{k}</p>
              <p style={{ margin: '6px 0 0', color: INK_2, lineHeight: 1.55 }}>{v}</p>
            </li>
          ))}
        </ul>
      </Stage>

      <SiteFooter />
    </main>
  );
}
