import { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { IMAGEKIT_CONFIG } from '@/src/app/config/imagekit';
import { type MediaImage } from '@/src/domain/localized';
import { buildImageKitSrcSet, buildImageKitUrl } from '@/src/shared/lib/imagekitUrl';
import { cn } from '@/src/shared/lib/cn';

interface HotelImageProps {
  image: MediaImage | null | undefined;
  alt: string;
  sizes?: string;
  defaultWidth?: number;
  priority?: boolean;
  className?: string;
  fallbackClassName?: string;
  fallbackLabel?: string;
}

export function HotelImage({
  image,
  alt,
  sizes = '(max-width: 768px) 100vw, 50vw',
  defaultWidth = 800,
  priority = false,
  className,
  fallbackClassName,
  fallbackLabel,
}: HotelImageProps) {
  const [failed, setFailed] = useState(false);

  if (!image?.url || failed) {
    return (
      <div
        role="img"
        aria-label={alt || fallbackLabel || 'Hotel Palace'}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br from-[#1A1815] via-[#131210] to-[#0B0B0B] text-[#A8A39A] select-none',
          className,
          fallbackClassName,
        )}
      >
        <ImageIcon className="w-7 h-7 text-[#C9A24B]/50 mb-2" strokeWidth={1.5} />
        {fallbackLabel ? (
          <span className="text-xs tracking-wide text-center px-4 text-[#A8A39A]/80 truncate max-w-full">
            {fallbackLabel}
          </span>
        ) : null}
      </div>
    );
  }

  const endpoint = IMAGEKIT_CONFIG.urlEndpoint || undefined;
  const src = buildImageKitUrl(image.url, defaultWidth, endpoint);
  const srcSet = buildImageKitSrcSet(image.url, endpoint);

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      width={image.width}
      height={image.height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn('object-cover', className)}
    />
  );
}
