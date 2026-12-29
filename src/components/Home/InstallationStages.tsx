'use client';

/**
 * The installation at three sizes, in one place: the standing calendar (the
 * whole year as one object), the hall (the same 72 panels hung in a room) and
 * a single panel. The view moves from one to the next by itself while it is
 * on screen, until the reader takes over; each step shows its own 3D model,
 * loaded only when its turn comes, over a still picture.
 *
 * All three are designs. Nothing here is built.
 */
import dynamic from 'next/dynamic';
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import ModelFrame from '@/components/Model/ModelFrame';
import { microseasons } from '@/data/microseasons';
import { FONT_MONO, INK, INK_2 } from '@/lib/design';
import { observatory, type PlaceKey } from '@/lib/observatory';
import { buildCalendarTwin, panelForDate } from '@/lib/twin/build-calendar';
import { fill as put } from '@/i18n/format';
import { EnglishNote } from '@/i18n/EnglishNote';
import type { HomeText } from '@/i18n/locales/en/home';

const loadGrid = () => import('@/components/ObservatoryV2/StandingGrid');
const loadHall = () => import('@/components/Observatory/Hall');
const StandingGrid = dynamic(loadGrid, { ssr: false });
const Hall = dynamic(loadHall, { ssr: false });
const SeasonPanel = dynamic(() => import('@/components/Observatory/SeasonPanel'), { ssr: false });

const mono: CSSProperties = { fontFamily: FONT_MONO, fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase' };
const GROUND = 'radial-gradient(120% 90% at 50% 35%, #ffffff 0%, #f1f2ee 70%, #e6e8e2 100%)';
const HOLD = 8000;
const fill: CSSProperties = { position: 'absolute', inset: 0 };

/** The three sizes, in order; their words come from the page's dictionary. */
const STEPS = [
  { key: 'standing', href: '/standing-calendar' },
  { key: 'hall', href: '/observatory' },
  { key: 'panel', href: '/installation' },
] as const;

export default function InstallationStages({ place, ko, text }: { place: PlaceKey; ko: number; text: HomeText['installation'] }) {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const moving = playing && seen && !still;
  useEffect(() => {
    if (!moving) return;
    const id = window.setTimeout(() => setAt((n) => (n + 1) % STEPS.length), HOLD);
    return () => window.clearTimeout(id);
  }, [moving, at]);

  const twin = useMemo(() => buildCalendarTwin(microseasons, { today: new Date() }), []);
  const today = useMemo(() => panelForDate(twin.panels, new Date())?.panel ?? twin.panels[0], [twin]);
  const step = { ...STEPS[at], ...text.steps[STEPS[at].key] };
  const pick = (i: number) => {
    setPlaying(false);
    setAt(i);
  };
  const noop = () => {};

  return (
    <div ref={box} className="mx-auto grid w-full max-w-[1400px] grid-cols-12 items-center gap-x-4 gap-y-8 px-5 py-16 md:px-10 md:py-24 lg:gap-x-8 lg:px-14">
      <div className="col-span-12 min-w-0 md:order-2 md:col-span-7">
        <div className="relative w-full overflow-hidden rounded-2xl" style={{ aspectRatio: '4 / 3', maxHeight: '78svh', background: GROUND }} onPointerDown={() => setPlaying(false)}>
          <AnimatePresence initial={false}>
            <motion.div key={step.key} style={fill} initial={{ opacity: 0, scale: 1.25 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}>
              {step.key === 'standing' && (
                <ModelFrame preload={loadGrid} poster="/images/models/standing-grid.jpg" alt={text.standingAlt} style={fill}>
                  {(api) => <StandingGrid {...api} panels={twin.panels} today={today.n} selected={null} onSelect={noop} />}
                </ModelFrame>
              )}
              {step.key === 'hall' && (
                <ModelFrame preload={loadHall} poster="/images/models/hall-day.jpg" alt={text.hallAlt} style={fill}>
                  {(api) => <Hall {...api} day place={observatory.places[place]} ko={ko} mode="all" written={[]} walking={false} layout="rings" onPick={noop} />}
                </ModelFrame>
              )}
              {step.key === 'panel' && <SeasonPanel place={place} ko={ko} style={fill} />}
            </motion.div>
          </AnimatePresence>
          <span className="pointer-events-none absolute bottom-3 right-3 rounded-full px-3 py-1.5" style={{ ...mono, fontSize: 9.5, background: 'rgba(255,255,255,0.88)', color: INK }}>
            {text.notBuilt}
          </span>
        </div>
      </div>

      <div className="col-span-12 min-w-0 md:order-1 md:col-span-5">
        <p style={{ ...mono, color: INK_2, margin: 0 }}>{put(text.kicker, { n: at + 1, total: STEPS.length, kicker: step.kicker })}</p>
        <h2 id="installation-title" className="text-[clamp(1.9rem,3.6vw,3.2rem)] md:min-h-[3.1em]" style={{ fontWeight: 400, letterSpacing: '-0.03em', lineHeight: 1.04, margin: '10px 0 0', maxWidth: '16ch' }}>
          {step.title}
        </h2>
        <p className="md:min-h-[6.5em]" style={{ margin: '16px 0 0', color: INK_2, lineHeight: 1.6, maxWidth: '46ch' }}>
          {step.body}
        </p>

        <div role="tablist" aria-label={text.tabs} className="mt-6 grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => (
            <button key={s.key} type="button" role="tab" aria-selected={i === at} onClick={() => pick(i)} className="relative min-h-[56px] min-w-0 px-1 pt-2.5 text-left" style={{ border: 0, borderTop: '2px solid #cfd2cb', background: 'transparent', color: i === at ? INK : INK_2, cursor: 'pointer' }}>
              <span aria-hidden className="absolute left-0 top-[-2px] block h-[2px]" style={{ background: INK, width: i < at || (i === at && !moving) ? '100%' : i === at ? undefined : 0, animation: i === at && moving ? `stage-fill ${HOLD}ms linear forwards` : undefined }} />
              <span style={{ ...mono, color: INK_2, display: 'block' }}>0{i + 1}</span>
              <span className="block text-[13px] leading-tight sm:text-[15px]" style={{ fontWeight: 500, marginTop: 4 }}>{text.steps[s.key].tab}</span>
            </button>
          ))}
        </div>
        <style>{'@keyframes stage-fill{from{width:0}to{width:100%}}'}</style>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link href={step.href} className="inline-flex min-h-[48px] max-w-full items-center gap-3 rounded-full px-6 py-2 transition-colors hover:bg-black hover:text-white" style={{ ...mono, fontSize: 12, border: `1px solid ${INK}` }}>
            <span>
              {step.cta}
              <EnglishNote href={step.href} />
            </span>
            →
          </Link>
          {!still && (
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing} className="inline-flex min-h-[48px] items-center whitespace-nowrap rounded-full px-5" style={{ ...mono, fontSize: 12, border: `1px solid ${INK}`, background: '#fff', color: INK, cursor: 'pointer' }}>
              {playing ? text.pause : text.play}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
