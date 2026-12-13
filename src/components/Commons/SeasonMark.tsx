/**
 * The line drawing for one microseason (1 to 72), stroked in the current
 * text colour. No client-only code, so it renders from server components.
 */
import type { CSSProperties } from 'react';
import { seasonMarks } from '@/data/seasonMarks';

export function SeasonMark({
  id,
  size = 32,
  title,
  className,
  style,
}: {
  id: number;
  size?: number;
  title?: string;
  className?: string;
  style?: CSSProperties;
}) {
  const mark = seasonMarks[id - 1]?.id === id ? seasonMarks[id - 1] : seasonMarks.find((m) => m.id === id);
  if (!mark) return null;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true as const };
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      {...a11y}
    >
      {title ? <title>{title}</title> : null}
      {mark.paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export default SeasonMark;
