/**
 * Under a part of a place's page: the research notes about the same thing
 * (/dissonance). The part above is this project's own working for one place;
 * the notes are what published studies have found, usually somewhere else,
 * with how firm each finding is. `lead` says so in the words of that part.
 */
import { IntentLink as Link } from '@/components/Navigation/IntentLink';
import { INK, INK_2 } from '@/lib/design';
import { recordHref, recordsBehind, type MakerPart } from '@/lib/dissonanceLinks';

export function ResearchLinks({ part, lead }: { part: MakerPart; lead: string }) {
  const views = recordsBehind(part);
  if (!views.length) return null;
  return (
    <div className="min-w-0" style={{ margin: '18px 0 0' }}>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: INK_2, maxWidth: '72ch' }}>{lead}</p>
      <ul className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2" style={{ listStyle: 'none', margin: '10px 0 0', padding: 0 }}>
        {views.map((v) => (
          <li key={v.slug} className="min-w-0">
            <Link
              href={recordHref(v.slug)}
              className="inline-flex min-w-0 items-center gap-2"
              style={{ minHeight: 44, padding: '8px 16px', border: `1px solid ${INK}`, borderRadius: 22, color: INK, fontSize: 15, lineHeight: 1.25, textDecoration: 'none' }}
            >
              <span className="min-w-0">{v.name}</span>
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/dissonance" className="inline-flex items-center underline underline-offset-4" style={{ minHeight: 44, padding: '0 8px', color: INK, fontSize: 15 }}>
            All the research notes
          </Link>
        </li>
      </ul>
    </div>
  );
}
