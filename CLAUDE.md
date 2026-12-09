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
- The main nav shows its full link row only where every label fits on one line (`xl`, 1280 px); below that, the hamburger and `MobileMenu`. When adding a link, recheck 1280 px.
- Labels never wrap (`whitespace-nowrap`). Tap targets are at least 44 × 44 px.
- Menus: `aria-expanded`/`aria-controls` on the toggle, Escape closes, the page behind doesn't scroll, every control works (no dead buttons).
- Page-local headers (e.g. the Observatory) wrap or stack on small screens rather than clip.

**Graceful loading**
- Every three.js / WebGL view sits in `ModelFrame` (`src/components/Model/ModelFrame.tsx`) with a still poster in `public/images/models/`: still first, model loaded near the viewport, paused off screen, still kept with a note if WebGL is missing or the model throws. Pass position via `style`, not `className` (ModelFrame sets `position: relative` inline).
- Pass the model's import as `preload` to `ModelFrame` so its code downloads when the page is idle, not when it is reached. Every Canvas calls `tuneRenderer(gl)` in `onCreated` (no blocking shader-log reads in production) and caps `dpr` on the low tier.
- A model must show all of itself on a portrait phone: frame the camera for the viewport's aspect (see `orbitFor` in `Observatory/Hall.tsx`), don't crop to the middle.
- Heavy client components load with `next/dynamic` (`ssr: false`) and never block first paint. Images below the fold get `loading="lazy" decoding="async"`.
- Fonts: preload only the design system's faces (Hanken Grotesk, IBM Plex Mono); others `preload: false`. Don't add a font nothing uses.
- Motion respects `prefers-reduced-motion` (framer: `MotionConfig reducedMotion="user"`; three.js: `useReducedMotion` in `SceneKit`).

**Check before you call it done**
```bash
npm run build && npx next start -p 3100 &
npm run test:responsive        # fails on sideways scroll or page errors at every width
npm run test:mobile-models     # every 3D model drawn on a throttled iPhone within 8 s of opening
```
In a cloud session, prefix with `CHROMIUM_PATH=/opt/pw-browsers/chromium`. Look at screenshots of the nav at 375, 1024 and 1280 px when it changes.
