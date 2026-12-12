/**
 * /generate: make your own calendar. Name a place; the page reads its weather,
 * its light and what has been seen living there, and a calendar of 72 short
 * seasons is written from those records.
 */
import type { Metadata } from 'next';
import { SiteFooter } from '@/components/Commons/ui';
import { Maker } from '@/components/Almanac/Maker';
import { FONT_MONO, FONT_TITLE, INK, INK_2 } from '@/lib/design';

export const metadata: Metadata = {
  title: 'Make your own calendar | Microseasons',
  description: 'Name your town and get a calendar of 72 short seasons written from its own records: ten years of weather, the length of its days, and the plants and animals seen there week by week.',
};

export default function GeneratePage() {
  return (
    <main className="obs overflow-x-clip" style={{ background: '#fff', color: INK, fontFamily: FONT_TITLE }}>
      <div className="mx-auto w-full max-w-[1400px] px-5 pb-24 pt-28 md:px-10 lg:px-14 lg:pt-36">
        <p style={{ fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', lineHeight: 1.6, margin: 0, color: INK_2 }}>Make your own</p>
        <h1 className="text-[clamp(2.5rem,7vw,6rem)]" style={{ fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 0.98, margin: '12px 0 0', maxWidth: '15ch' }}>
          A calendar of 72 seasons for where you live.
        </h1>
        <p className="text-[clamp(1.05rem,1.5vw,1.25rem)]" style={{ margin: '20px 0 36px', lineHeight: 1.5, maxWidth: '56ch' }}>
          Tell us the place. We read ten years of its weather, the length of its days and what has been seen living there week by week, and write its year from that.
        </p>
        <Maker />
      </div>
      <div className="ms">
        <SiteFooter />
      </div>
    </main>
  );
}
