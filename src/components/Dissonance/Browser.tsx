'use client';

/**
 * The list on /dissonance, with switches to narrow it: by part of the world,
 * by sort of change, by how firm the evidence of harm is, and to what can be
 * seen from Berlin. Each tile leads to the record's own page. The tiles carry
 * only what they show (see `tiles()` in src/lib/dissonance.ts); the full
 * record is on its page.
 */
import { useMemo, useState } from 'react';
import { IntentLink } from '@/components/Navigation/IntentLink';
import { KINDS, SYSTEMS, levelRank, systemOf, type Kind, type System, type Tile } from '@/lib/dissonanceTerms';
import { KindMark, LevelStrip } from './marks';

type Firm = 'all' | 'firm' | 'open';

function Switch({ on, onClick, children, colour }: { on: boolean; onClick: () => void; children: React.ReactNode; colour?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="label inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border px-4"
      style={{ borderColor: 'var(--ink)', background: on ? 'var(--acid)' : '#fff', color: '#000' }}
    >
      {colour && <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colour }} aria-hidden="true" />}
      {children}
    </button>
  );
}

/** How many records the list opens on. */
const FIRST = 12;

export function Browser({ items }: { items: Tile[] }) {
  const [system, setSystem] = useState<System | 'all'>('all');
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [firm, setFirm] = useState<Firm>('all');
  const [berlin, setBerlin] = useState(false);
  // The page opens on the first dozen; the rest come on request, or as soon as the reader narrows the list.
  const [whole, setWhole] = useState(false);

  const shown = useMemo(
    () =>
      items.filter(
        (t) =>
          (system === 'all' || t.system === system) &&
          (kind === 'all' || t.kind === kind) &&
          (!berlin || t.berlin) &&
          // Firm: harm seen or its cause shown. Open: anything weaker.
          (firm === 'all' || (firm === 'firm' ? levelRank(t.harm) >= 5 : levelRank(t.harm) < 5)),
      ),
    [items, system, kind, firm, berlin],
  );
  const count = (f: (t: Tile) => boolean) => items.filter(f).length;
  const narrowed = system !== 'all' || kind !== 'all' || firm !== 'all' || berlin;
  const visible = narrowed || whole ? shown : shown.slice(0, FIRST);
  const clear = () => {
    setSystem('all');
    setKind('all');
    setFirm('all');
    setBerlin(false);
  };

  return (
    <div>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Part of the world">
          <Switch on={system === 'all'} onClick={() => setSystem('all')}>
            All {items.length}
          </Switch>
          {SYSTEMS.map((s) => (
            <Switch key={s.id} on={system === s.id} onClick={() => setSystem(system === s.id ? 'all' : s.id)} colour={s.colour}>
              {s.short} {count((t) => t.system === s.id)}
            </Switch>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Sort of change">
          {KINDS.map((k) => (
            <Switch key={k.id} on={kind === k.id} onClick={() => setKind(kind === k.id ? 'all' : k.id)}>
              <KindMark kind={k.id} size={16} />
              {k.name} {count((t) => t.kind === k.id)}
            </Switch>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Evidence and place">
          <Switch on={firm === 'firm'} onClick={() => setFirm(firm === 'firm' ? 'all' : 'firm')}>
            Harm seen or shown {count((t) => levelRank(t.harm) >= 5)}
          </Switch>
          <Switch on={firm === 'open'} onClick={() => setFirm(firm === 'open' ? 'all' : 'open')}>
            Harm still open {count((t) => levelRank(t.harm) < 5)}
          </Switch>
          <Switch on={berlin} onClick={() => setBerlin(!berlin)}>
            Can be seen from Berlin {count((t) => t.berlin)}
          </Switch>
        </div>
      </div>

      <p className="label mt-8 flex flex-wrap items-center gap-x-4 gap-y-2" style={{ color: 'var(--ink-2)' }} aria-live="polite">
        Showing {visible.length} of {items.length}
        {narrowed && (
          <button type="button" onClick={clear} className="label link-u min-h-[44px]" style={{ color: 'var(--ink)' }}>
            Show all
          </button>
        )}
      </p>

      <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((t) => {
          const s = systemOf(t.system);
          return (
            <li key={t.id} className="min-w-0">
              <IntentLink
                href={`/dissonance/${t.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-2xl md:min-h-[270px]"
                style={{ background: `color-mix(in srgb, ${s.colour} 9%, #fff)` }}
              >
                <span className="block h-2" style={{ background: s.colour }} aria-hidden="true" />
                <span className="flex flex-1 flex-col p-6">
                  <span className="label flex items-center justify-between gap-3" style={{ color: 'var(--ink-2)' }}>
                    <span className="inline-flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: s.colour }} aria-hidden="true" />
                      {t.id} · {s.short}
                    </span>
                    <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--ink)' }}>
                      <KindMark kind={t.kind} size={16} />
                      {KINDS.find((k) => k.id === t.kind)!.name}
                    </span>
                  </span>
                  <span className="serif mt-5 block text-[24px] leading-[1.1] group-hover:underline">{t.name}</span>
                  {/* The number when there is one, the sentence when there is not: the rest is on the record's page. */}
                  {t.figure ? (
                    <span className="mt-5 block">
                      <span className="serif block text-[34px] leading-none">{t.figure.value}</span>
                      <span className="mt-1.5 block text-[14px] leading-[1.45]" style={{ color: 'var(--ink-2)' }}>
                        {t.figure.label}
                      </span>
                    </span>
                  ) : (
                    <span className="mt-3 block text-[15px] leading-[1.55]" style={{ color: 'var(--ink-2)' }}>
                      {t.oneLine}
                    </span>
                  )}
                  <span className="mt-auto flex flex-col gap-1.5 pt-5">
                    <LevelStrip level={t.core} prefix="Happening" />
                    <LevelStrip level={t.harm} prefix="Harm" />
                    {t.berlin && (
                      <span className="label mt-1" style={{ color: 'var(--ink-2)' }}>
                        Can be seen from Berlin
                      </span>
                    )}
                  </span>
                </span>
              </IntentLink>
            </li>
          );
        })}
      </ul>
      {visible.length < shown.length && (
        <p className="mt-6">
          <button
            type="button"
            onClick={() => setWhole(true)}
            className="label inline-flex min-h-[48px] items-center gap-3 rounded-full px-6"
            style={{ background: 'var(--acid)', color: '#000', border: '1px solid var(--ink)' }}
          >
            Show all {shown.length} records <span aria-hidden="true">+</span>
          </button>
        </p>
      )}
      {shown.length === 0 && (
        <p className="mt-6 rounded-2xl p-6 text-[15px]" style={{ background: 'var(--paper-2)' }}>
          Nothing in the list matches all of these at once.
        </p>
      )}
    </div>
  );
}
