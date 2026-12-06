/**
 * One Atkins cyanotype with a museum-style caption. `cover` fills its
 * parent (the parent sets the size); otherwise the plate keeps its ratio.
 */
import Image from 'next/image';
import { plateCredit, type Plate as PlateData } from '@/data/plates';

export function Plate({
  plate,
  no,
  cover = false,
  priority = false,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  caption = true,
  tone = 'ink',
  className = '',
}: {
  plate: PlateData;
  no?: string;
  cover?: boolean;
  priority?: boolean;
  sizes?: string;
  caption?: boolean;
  tone?: 'ink' | 'bone';
  className?: string;
}) {
  const capColor = tone === 'bone' ? 'var(--bone-2)' : 'var(--ink-3)';
  return (
    <figure className={`plate ${cover ? 'relative h-full w-full' : ''} ${className}`}>
      <div className={`overflow-hidden ${cover ? 'absolute inset-0' : 'relative'}`}>
        {cover ? (
          <Image
            src={plate.src}
            alt={plate.alt}
            fill
            sizes={sizes}
            priority={priority}
            placeholder="blur"
            className="plate-img object-cover"
          />
        ) : (
          <Image
            src={plate.src}
            alt={plate.alt}
            sizes={sizes}
            priority={priority}
            placeholder="blur"
            className="plate-img w-full h-auto"
          />
        )}
      </div>
      {caption && (
        <figcaption
          className={`label mt-3 flex gap-3 ${cover ? 'absolute left-0 right-0 -bottom-9' : ''}`}
          style={{ color: capColor }}
        >
          {no && <span style={{ color: tone === 'bone' ? 'var(--bone)' : 'var(--ink)' }}>Pl. {no}</span>}
          <a href={plate.metUrl} className="link-u" title={plateCredit(plate)}>
            <em className="not-italic">{plate.title}</em>, Anna Atkins, {plate.date}
          </a>
        </figcaption>
      )}
    </figure>
  );
}
