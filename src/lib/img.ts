/**
 * Attributes for a plain <img> that send a picture from /public through the
 * site's resizer, so the browser fetches a copy no wider than it will show,
 * in a modern format, in place of the full-size JPEG (the concept pictures
 * are up to 476 kB each as stored).
 *
 * `sizes` says how wide the picture is shown, e.g. '(min-width: 1024px) 33vw, 100vw'.
 * Spread the result onto the <img>: <img {...sized(src, sizes)} alt="…" loading="lazy" />.
 *
 * The address is written by hand, not taken from next/image, so a page that
 * uses this carries no extra code. The widths must be ones the resizer allows
 * (Next's default device and image sizes), and the quality 75, its default.
 */
const WIDTHS = [256, 384, 640, 750, 828, 1080, 1200, 1920];

export function sized(src: string, sizes: string): { src: string; srcSet: string; sizes: string } {
  const at = (w: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${w}&q=75`;
  return { src: at(1080), srcSet: WIDTHS.map((w) => `${at(w)} ${w}w`).join(', '), sizes };
}
