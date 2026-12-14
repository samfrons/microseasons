/**
 * A part of a page that stays shut until the reader asks for it: one line that
 * says what is inside, and the detail underneath. It is a plain <details>, so
 * it opens with no script, a search in the page finds what is inside, and a
 * keyboard or a screen reader treats it as a button. Colours and type are
 * taken from the page around it (see `.fold` in globals.css).
 *
 * A link to something inside a shut fold (`/page#id`) opens it on arrival, and
 * printing opens every fold: see FoldOpener, which the layout mounts once.
 */
import type { CSSProperties, ReactNode } from 'react';

export function Fold({
  title,
  note,
  children,
  id,
  open = false,
  className = '',
  bodyClassName = '',
  style,
}: {
  /** What is inside, in a few words. Always visible. */
  title: ReactNode;
  /** One short line under the title: the gist, a count, or who it is for. */
  note?: ReactNode;
  children: ReactNode;
  id?: string;
  /** Start open. Use for the one fold on a page most readers want. */
  open?: boolean;
  className?: string;
  bodyClassName?: string;
  style?: CSSProperties;
}) {
  return (
    <details id={id} className={`fold ${className}`} open={open || undefined} style={style}>
      <summary>
        <span className="min-w-0">
          <span className="fold-title">{title}</span>
          {note && <span className="fold-note">{note}</span>}
        </span>
        <span className="fold-mark" aria-hidden="true" />
      </summary>
      <div className={`fold-body ${bodyClassName}`}>{children}</div>
    </details>
  );
}

/** Folds that belong together, with the same top and bottom rule. */
export function FoldList({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`fold-list ${className}`}>{children}</div>;
}
