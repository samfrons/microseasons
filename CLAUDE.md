# Microseasons: working rules

## Every page and nav is responsive, mobile-first, and degrades gracefully

This applies to every page, nav, and component, new or changed. Not done until it holds.

**Layout**
- Nothing scrolls sideways at 320, 375, 768, 1024, 1280 or 1440 px. Wide content (charts, tables, drawings) goes in its own `overflow-x-auto` box, never the page.
- Grid and flex children that hold canvases, tables or long text get `min-w-0`. A 12-column grid needs small gaps below `lg` (`gap-x-4 lg:gap-x-8`): 11 gaps of 32 px overflow a phone.
- Don't let `minHeight` combine with `aspectRatio` to set width; give the box `width: '100%'`.
- Long unbroken strings (URLs, DOIs, tags) get `[overflow-wrap:anywhere]`.
- Use `svh`/`dvh` rather than `vh` for full-height sections; respect `env(safe-area-inset-*)` on fixed bars.

**Navigation**
- The menu is four groups and one action, all listed in `src/components/Navigation/links.ts` (The calendar, Observatory, Living installation, About, and the "Make my calendar" button). A page that is not a group's own page goes in that group's `children`, not in the top row. The full row shows only where every label fits on one line (`xl`, 1280 px); below that, the hamburger and `MobileMenu`, with the button kept in the bar from 640 px. When adding a group, recheck 1280 px and move the breakpoint up if it no longer fits.
- Labels never wrap (`whitespace-nowrap`). Tap targets are at least 44 × 44 px.
- Menus: `aria-expanded`/`aria-controls` on the toggle, Escape closes, the page behind doesn't scroll, every control works (no dead buttons).
- Page-local headers (e.g. the Observatory) wrap or stack on small screens rather than clip.

**Graceful loading**
- Every three.js / WebGL view sits in `ModelFrame` (`src/components/Model/ModelFrame.tsx`) with a still poster in `public/images/models/`: still first, model loaded near the viewport, paused off screen, still kept with a note if WebGL is missing or the model throws. Pass position via `style`, not `className` (ModelFrame sets `position: relative` inline).
- Pass the model's import as `preload` to `ModelFrame` so its code downloads when the page is idle, not when it is reached. Every Canvas calls `tuneRenderer(gl)` in `onCreated` (no blocking shader-log reads in production) and caps `dpr` on the low tier.
- On phones, anything laid over a 3D model (headline, buttons, captions) must not cover the model. Give the model its own clear band between the blocks of controls (the homepage stacks headline, hall and season in that order below `lg`, see `Home.tsx`; the Observatory's opening measures its two blocks and insets the hall by them, see `Instrument.tsx`) and check it with `npm run test:hero-overlap`.
- A model must show all of itself on a portrait phone: frame the camera for the viewport's aspect (see `orbitFor` in `Observatory/Hall.tsx`), don't crop to the middle.
- Heavy client components load with `next/dynamic` (`ssr: false`) and never block first paint. Images below the fold get `loading="lazy" decoding="async"`.
- Fonts: preload only the design system's faces (Hanken Grotesk, IBM Plex Mono); others `preload: false`. Don't add a font nothing uses.
- Motion respects `prefers-reduced-motion` (framer: `MotionConfig reducedMotion="user"`; three.js: `useReducedMotion` in `SceneKit`).
- Every link to one of the site's own pages is an `IntentLink` (`src/components/Navigation/IntentLink.tsx`), never `next/link`: it fetches the page when the reader points at it or touches it, not when it scrolls into view. The plain `Link` made every desktop page download the nine menu pages, and a text page download seven more as the reader scrolled (370 kB). `npm run test:load` fails if a page fetches another page unasked.
- A page drawn on the server sends its markup twice (once to show, once for its script). In a chart with hundreds of marks, say what they share once on a group (`fill`, `fillOpacity`, `strokeWidth`, or a `[&>span]:` class on the row) and round coordinates to a tenth.
- Pictures from `/public/images` wider than about 700 px go through the resizer: `<img {...sized(src, sizes)} />` from `src/lib/img.ts`, or `next/image`. Model stills in `ModelFrame` stay as plain files.
- Records that exist once per place (satellite pixels, elevation: `src/data/observatory/scales/<place>.json`) are one file per place. Berlin's come with the page; another place's are fetched when the reader picks it. A component that lets the reader pick a place holds it with `usePlace` (`src/components/Observatory/usePlace.ts`), not `useState`; a new place gets a line in `FILES` in `src/lib/scales.ts`. One file for all places made every page with a 3D view download every place.
- A chart or tool that brings its own large records and sits well below the first screen goes in `NearView` (`src/components/Commons/NearView.tsx`), so the records are fetched when the reader gets near.

**Long pages fold**
- A section shows its heading, one or two sentences that give the answer, and its one key picture or figure. Tables, long lists, method notes and per-item detail go in a `Fold` (`src/components/Commons/Fold.tsx`, a plain `<details>`) whose title says what is inside ("All 24 sources", never "More").
- What must stay in view, never folded: whether a thing is built, measured, modelled or only designed, and the limits of a figure.
- Say what a thing is ("Design", "3D model", "Modelled") and stop there. Don't add "not built" or "not built yet" to labels, captions or sentences: the owner found the repetition odd (1 January 2027).
- Keep every `id`. A link to an id inside a shut fold opens it (`FoldOpener`, mounted in the layout); printing opens all folds.
- A page over about 3,000 words on first view needs more folding. `npm run test:load` prints the count.

**Check before you call it done**
```bash
npm run build && npx next start -p 3100 &
npm run test:responsive        # fails on sideways scroll or page errors at every width
npm run test:mobile-models     # every 3D model drawn on a throttled iPhone within 8 s of opening
npm run test:hero-overlap      # on phones, no headline or button lies over the hall in the hero
npm run test:load              # per page, phone and desktop: time to first picture, kB fetched, time frozen, words shown before anything is opened, kB by the end of the page; fails if a page fetches other pages unasked
```
In a cloud session, prefix with `CHROMIUM_PATH=/opt/pw-browsers/chromium`. Look at screenshots of the nav at 375, 1024 and 1280 px when it changes.

## Writing to the owner: plain language, no AI or tooling jargon

Asked for by the owner on 2026-12-11. Applies to every message, summary, commit message and pull request description.

- Say what happened, what it means, and what comes next, in ordinary words and full sentences.
- Leave out the vocabulary of AI tools and test tooling: "harness", "locator", "context", "tokens", "prompt", "agent", "subagent", "tool call", "hallucinate", "egress", "flaky", and the like. If the thing matters, describe it: "my test script left pages open and slowed the browser down", not "a harness problem".
- Don't use labels invented during the work ("stand-in", "the classifier", "the walk") as if the owner already knew them. Name the real thing: "weather from NASA's coarser model", not "the stand-in".
- A technical term is fine when the owner has to act on it or will see it on screen (a file name, a command, a page address). Explain it in a few words the first time.
- Progress notes are one short plain sentence. No running commentary on debugging.
