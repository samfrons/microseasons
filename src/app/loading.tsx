/**
 * Shown while a page that is built on request (an account, a made calendar)
 * is on its way. Plain HTML and CSS: nothing to download before it can show.
 */
export default function Loading() {
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-white" role="status">
      <div className="text-center">
        <div className="relative mx-auto mb-8 h-24 w-24">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ms-ripple absolute inset-0 rounded-full border" style={{ borderColor: '#0b0b0b', animationDelay: `${i * 0.4}s` }} />
          ))}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-8 w-8 rounded-full" style={{ backgroundColor: '#dfff3d', border: '1px solid #0b0b0b' }} />
          </div>
        </div>
        <p style={{ fontFamily: 'var(--font-plex-mono), ui-monospace, monospace', fontSize: 11, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#5c5c5c', margin: 0 }}>
          Loading
        </p>
      </div>
    </div>
  );
}
