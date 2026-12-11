/**
 * The project's two states, side by side: what runs today (acid, solid) and
 * what is only designed (dashed outline). Used wherever a reader could
 * otherwise mistake one for the other.
 */
import { ACID, FONT_MONO, INK, INK_2 } from '@/lib/design';
import { status } from '@/data/status';

const mono = { fontFamily: FONT_MONO, fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase' as const, lineHeight: 1.6 };

export function StatusStrip({ dark = false, className = '' }: { dark?: boolean; className?: string }) {
  const ink = dark ? '#fff' : INK;
  const soft = dark ? '#b5b5b5' : INK_2;
  return (
    <dl className={`grid min-w-0 gap-3 sm:grid-cols-2 ${className}`}>
      {[
        { s: status.working, solid: true },
        { s: status.design, solid: false },
      ].map(({ s, solid }) => (
        <div key={s.label} className="min-w-0 rounded-2xl p-4" style={{ border: solid ? `1px solid ${ink}` : `1px dashed ${ink}` }}>
          <dt>
            <span
              className="inline-block whitespace-nowrap rounded-full"
              style={{ ...mono, padding: '2px 9px', background: solid ? ACID : 'transparent', color: solid ? '#000' : ink, border: solid ? 'none' : `1px dashed ${ink}` }}
            >
              {s.label}
            </span>
          </dt>
          <dd style={{ margin: '10px 0 0', lineHeight: 1.5, color: soft }}>{s.what}</dd>
        </div>
      ))}
    </dl>
  );
}
