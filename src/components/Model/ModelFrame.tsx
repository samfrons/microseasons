'use client';

/**
 * The shell every 3D model sits in. It carries no three.js itself, so it is
 * in the page's first paint:
 *
 * 1. a still picture of the model is shown at once;
 * 2. the model is mounted only when the frame comes near the viewport;
 * 3. the live model fades in over the still once it has drawn two frames;
 * 4. it stops drawing whenever it is scrolled out of view;
 * 5. if WebGL is missing or the model throws, the still stays, with a note.
 *
 * Pass `preload` (the model's dynamic import) and its code is fetched once the
 * page is idle, so on a slow phone the model is ready by the time it is reached.
 * Skipped when the visitor has asked to save data.
 */
import { Component, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

export interface ModelApi {
  /** Call once the first frames are on screen. */
  onReady: () => void;
  /** False while the frame is off screen: stop the render loop. */
  active: boolean;
}

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

let webgl: boolean | null = null;

/** Probed once per page; the probe's context is released at once (phones cap live contexts). */
function hasWebGL(): boolean {
  if (webgl !== null) return webgl;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    webgl = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    webgl = false;
  }
  return webgl;
}

function savingData(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType ?? ''));
}

/** Runs `fn` once the page has loaded and the main thread is idle. */
function whenIdle(fn: () => void): () => void {
  let cancelled = false;
  let idle = 0;
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
  const go = () => {
    if (cancelled) return;
    idle = w.requestIdleCallback ? w.requestIdleCallback(fn, { timeout: 3000 }) : window.setTimeout(fn, 1200);
  };
  if (document.readyState === 'complete') go();
  else window.addEventListener('load', go, { once: true });
  return () => {
    cancelled = true;
    window.removeEventListener('load', go);
    if (idle) (w.cancelIdleCallback ?? window.clearTimeout)(idle);
  };
}

const note: CSSProperties = { position: 'absolute', left: 10, bottom: 10, font: '500 10px var(--font-plex-mono), ui-monospace, monospace', letterSpacing: '.1em', textTransform: 'uppercase', background: '#fff', color: '#111827', padding: '3px 7px', border: '1px solid #111827', borderRadius: 999 };

/**
 * `paused` stops the drawing while another view lies over the model, without unloading it.
 * `posterPortrait`, when given, is the still for upright screens (phones), where
 * the model frames itself differently; so the still and the model match there too.
 */
export default function ModelFrame({ poster, posterPortrait, alt, style, className, preload, paused = false, priority = false, children }: { poster: string; posterPortrait?: string; alt: string; style?: CSSProperties; className?: string; /** True while something else covers the model: it stops drawing but stays loaded. */ paused?: boolean; /** True for a model at the top of the page: its still is fetched ahead of everything else, since it is the first thing seen. */ priority?: boolean; preload?: () => Promise<unknown>; children: (api: ModelApi) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState<null | 'webgl' | 'error'>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    if (!hasWebGL()) {
      setFailed('webgl');
      return;
    }
    const cancelPreload = preload && !savingData() ? whenIdle(() => void preload().catch(() => {})) : undefined;
    // Fetch a screen ahead; draw only while actually visible.
    const ahead = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: '600px 0px' });
    const seen = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { threshold: 0.01 });
    ahead.observe(el);
    seen.observe(el);
    return () => {
      cancelPreload?.();
      ahead.disconnect();
      seen.disconnect();
    };
    // preload is a stable import thunk; probe once per frame.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div ref={box} className={className} style={{ position: 'relative', overflow: 'hidden', ...style }} data-model-ready={ready ? 'true' : 'false'}>
      {near && !failed && (
        <div style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity .5s ease' }}>
          <Boundary onError={() => setFailed('error')}>{children({ onReady: () => setReady(true), active: active && !paused })}</Boundary>
        </div>
      )}
      <picture>
        {posterPortrait && <source media="(orientation: portrait)" srcSet={posterPortrait} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poster} alt={alt} decoding="async" fetchPriority={priority ? 'high' : undefined} aria-hidden={ready} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: ready && !failed ? 0 : 1, transition: 'opacity .5s ease', pointerEvents: 'none' }} />
      </picture>
      {failed && <span style={note}>{failed === 'webgl' ? 'Still picture | this browser has no WebGL' : 'Still picture | the 3D model could not start'}</span>}
    </div>
  );
}
