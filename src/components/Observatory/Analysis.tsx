'use client';

/**
 * What the models make of this place: the mud cell's voltage through the 72
 * microseasons with its honest range, how long its season has been in each
 * year of the soil record, and, where the place is a closed mine, what one
 * satellite pixel has seen before and since. The numbers are worked out on
 * the server (src/lib/analysis.ts) and arrive here ready to draw.
 */
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { BandChart, SEASON_TICKS, YearChart } from '@/components/Analysis/charts';
import { Fold, FoldList } from '@/components/Commons/Fold';
import { OBS_CHART } from '@/components/Analysis/theme';
import type { PlaceAnalysis } from '@/lib/analysis';
import { SOIL_EARLY, SOIL_LATE, LEAF_KO } from '@/lib/analysisSpans';
import { AWAKE } from '@/lib/bio/models';
import { MUD_PRIORS } from '@/lib/bio/priors';
import { KO_DAYS } from '@/lib/seasons';
import { V_PLATEAU, type Place } from '@/lib/observatory';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const day = (iso: string) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]}`;
const num = (v: number, d = 2) => v.toFixed(d).replace('-', '−');
const signed = (v: number, d = 1) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(d)}`;

function Stat({ k, v, note }: { k: string; v: string; note: string }) {
  return (
    <div className="border-t py-5 md:border-l md:border-t-0 md:px-5 md:first:border-l-0 md:first:pl-0" style={{ borderColor: 'var(--obs-line)' }}>
      <p className="obs-label" style={{ color: 'var(--obs-2)' }}>
        {k}
      </p>
      <p className="mt-3 text-[1.7rem] leading-none tracking-[-0.02em] tabular-nums">{v}</p>
      <p className="mt-3" style={{ color: 'var(--obs-2)' }}>
        {note}
      </p>
    </div>
  );
}

export default function Analysis({ place, ko, setKo, data }: { place: Place; ko: number; setKo: (k: number) => void; data: PlaceAnalysis }) {
  const { mud, closure } = data;
  const c = mud.cycle;
  const top = c.drivers[0];
  const topPrior = MUD_PRIORS.find((p) => p.id === top?.id);
  const perDecade = mud.awakePerDecade;
  const off = c.jensen.yearly === null ? null : (c.jensen.yearly - 1) * 100;

  return (
    <section id="analysis" className="scroll-mt-20 px-5 pb-24 md:px-10">
      <div className="flex flex-wrap items-end justify-between gap-6 border-t pt-6" style={{ borderColor: 'var(--obs-ink)' }}>
        <h2 className="obs-title text-[clamp(2rem,4.4vw,4rem)]">
          The cell&apos;s year
          <sup className="count">72</sup>
        </h2>
        <span className="obs-chip obs-label ghost">Model | not measured</span>
      </div>

      <p className="mt-12 max-w-[34ch] text-[clamp(1.4rem,2.6vw,2.4rem)] leading-[1.15] tracking-[-0.02em]">
        A mud cell in {place.name} ground would be awake for about{' '}
        <span className="whitespace-nowrap" style={{ background: 'var(--obs-acid)' }}>
          &nbsp;{c.awakeCentral} of 72&nbsp;
        </span>{' '}
        microseasons. Give every assumption its range and that becomes {Math.round(c.awake.p05)} to {Math.round(c.awake.p95)}.
      </p>
      <p className="mt-6 max-w-[62ch]" style={{ color: 'var(--obs-2)' }}>
        Awake means above half of its best voltage. No cell has been built here.{' '}
        <Link href="/methodology#cell" className="border-b" style={{ color: 'var(--obs-ink)' }}>
          How this is worked out
        </Link>
      </p>

      <div className="mt-10">
        <BandChart
          theme={OBS_CHART}
          unit="V"
          points={c.kos.map((k, i) => ({ label: `Microseason ${k.ko} | ${day(place.spans[i].from)}`, lo: k.band?.p05 ?? null, mid: k.central, hi: k.band?.p95 ?? null }))}
          selected={ko - 1}
          onSelect={(i) => setKo(i + 1)}
          mark={{ y: AWAKE * V_PLATEAU, label: 'Awake above this' }}
          ticks={SEASON_TICKS}
          ariaLabel={`Modelled mud-cell voltage in ${place.name} through the 72 microseasons of the 2025 cycle, with its 5% to 95% range. Yearly mean ${num(c.mean.p50)} volts, range ${num(c.mean.p05)} to ${num(c.mean.p95)}.`}
        />
      </div>

      <FoldList className="mt-10">
      <Fold title="What the line and the grey band mean">
        <p className="max-w-[62ch]" style={{ color: 'var(--obs-2)' }}>
          The line is the single best guess for each microseason of this cycle; the grey is where nine answers in ten fall when the plateau,
          the cold response and the optimum are each drawn from what published cells have done.
        </p>
      </Fold>
      <Fold title="The year in four figures" note="Mean voltage, awake then and now, the trend since 1981, and what to measure first">
      <div className="grid grid-cols-1 md:grid-cols-4">
        <Stat k="Mean over the year" v={`${num(c.mean.p50)} V`} note={`Somewhere between ${num(c.mean.p05)} and ${num(c.mean.p95)} V.`} />
        <Stat
          k="Awake, then and now"
          v={`${mud.early.awakeCentral} → ${mud.late.awakeCentral}`}
          note={`Microseasons awake on the mean soil temperatures of ${SOIL_EARLY[0]} to ${SOIL_EARLY[1]}, and of ${SOIL_LATE[0]} to ${SOIL_LATE[1]}.`}
        />
        <Stat
          k="Trend since 1981"
          v={perDecade === null ? 'No trend' : `${signed(perDecade)} per decade`}
          note={perDecade === null ? 'Too few whole years in the soil record.' : `Microseasons awake, by a robust trend: about ${signed(perDecade * KO_DAYS, 0)} days of season each decade.`}
        />
        <Stat
          k="Measure this first"
          v={topPrior ? (top.id === 'mud.vPlateau' ? 'The plateau' : top.id === 'anode.q10' ? 'The cold response' : 'The optimum') : '—'}
          note={topPrior ? `${topPrior.label}: the spread in the yearly mean follows it most closely (rank correlation ${num(Math.abs(top.rho))}).` : ''}
        />
      </div>
      </Fold>

      <Fold title="How long the cell's season has been" note="Year by year. A model of the ground driving a model of the cell: two steps from anything measured.">
      <p className="max-w-[62ch]" style={{ color: 'var(--obs-2)' }}>
        The same best-guess cell, given the soil temperature of every year the reanalysis holds. A model of the ground driving a model of
        the cell: two steps from anything measured.
        {off !== null && ` Run on one yearly mean temperature instead of 72 steps, this cycle's answer would be off by ${num(Math.abs(off), 0)}%.`}
      </p>
      <div className="mt-6">
        <YearChart
          theme={OBS_CHART}
          unit="microseasons awake"
          points={mud.years.map((y) => ({ year: y.year, v: y.awake }))}
          means={[
            { from: SOIL_EARLY[0], to: SOIL_EARLY[1], v: mud.early.awakeCentral },
            { from: SOIL_LATE[0], to: SOIL_LATE[1], v: mud.late.awakeCentral },
          ]}
          ariaLabel={`Microseasons per year in which the modelled cell in ${place.name} is awake, ${mud.years[0]?.year} to ${mud.years[mud.years.length - 1]?.year}.${perDecade === null ? '' : ` Trend ${signed(perDecade)} per decade.`}`}
        />
      </div>
      </Fold>

      {closure && (
        <Fold title="Since the pit closed" note="Measured: one satellite pixel, each year since 2000. It says the ground changed, not why.">
          <p className="max-w-[62ch]" style={{ color: 'var(--obs-2)' }}>
            One satellite pixel, {place.pixelM} m wide, over the pit yard: its mean greenness from early May to early October (microseasons{' '}
            {LEAF_KO[0]} to {LEAF_KO[1]}), each year since 2000. It averaged{' '}
            <span style={{ color: 'var(--obs-ink)' }}>{closure.before === null ? 'no value' : num(closure.before)}</span> in the years before{' '}
            {closure.closedYear} and <span style={{ color: 'var(--obs-ink)' }}>{closure.after === null ? 'no value' : num(closure.after)}</span>{' '}
            since. A pixel this size mixes whatever stands on it: a cleared yard or a new roof lowers it as surely as a felled tree, and a
            pit yard left alone would raise it. It says the ground changed, not why.
          </p>
          <div className="mt-6">
            <YearChart
              theme={OBS_CHART}
              unit="greenness, 0 to 1"
              digits={2}
              points={closure.years.map((y) => ({ year: y.year, v: y.ndvi }))}
              markYear={closure.closedYear}
              markLabel="Closed"
              means={[
                ...(closure.before === null ? [] : [{ from: closure.years[0].year, to: closure.closedYear - 1, v: closure.before }]),
                ...(closure.after === null ? [] : [{ from: closure.closedYear + 1, to: closure.years[closure.years.length - 1].year, v: closure.after }]),
              ]}
              ariaLabel={`Leaf-season greenness of the satellite pixel over the ${place.site} site, year by year, with the closing year ${closure.closedYear} marked.`}
            />
          </div>
          <p className="obs-label mt-3" style={{ color: 'var(--obs-3)' }}>
            Measured | MODIS MOD13Q1, usable looks only | years with fewer than five usable looks left blank
          </p>
        </Fold>
      )}
      </FoldList>
    </section>
  );
}
