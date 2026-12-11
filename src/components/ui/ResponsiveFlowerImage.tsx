import React from 'react';
import { NeutralPhotoPlaceholder } from './BotanicalAccents';

interface ResponsiveFlowerImageProps {
  imageSlug?: string;
  imageUrl?: string;
  imageDir?: 'catalog' | 'events' | 'editorial';
  alt: string;
  placeholderLabel?: string | null;
  hasPlaceholder?: boolean;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  width?: number;
  height?: number;
}

export function ResponsiveFlowerImage({
  imageSlug,
  imageUrl,
  imageDir = 'catalog',
  alt,
  placeholderLabel,
  hasPlaceholder,
  className = '',
  imgClassName = 'h-full w-full object-cover',
  sizes = '(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 30vw',
  priority = false,
  width = 1200,
  height = 1500,
}: ResponsiveFlowerImageProps) {
  if (hasPlaceholder || (!imageSlug && !imageUrl)) {
    return <NeutralPhotoPlaceholder label={placeholderLabel} className={className} />;
  }

  if (imageUrl) {
    return (
      <div className={`overflow-hidden bg-beige-soft ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          alt={alt}
          width={width}
          height={height}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          className={imgClassName}
        />
      </div>
    );
  }

  return (
    <picture className={`block overflow-hidden bg-beige-soft ${className}`}>
      <source
        type="image/avif"
        srcSet={`/images/${imageDir}/${imageSlug}-640.avif 640w, /images/${imageDir}/${imageSlug}-1200.avif 1200w`}
        sizes={sizes}
      />
      <source
        type="image/webp"
        srcSet={`/images/${imageDir}/${imageSlug}-640.webp 640w, /images/${imageDir}/${imageSlug}-1200.webp 1200w`}
        sizes={sizes}
      />
      <img
        src={`/images/${imageDir}/${imageSlug}-1200.webp`}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding={priority ? 'sync' : 'async'}
        className={imgClassName}
      />
    </picture>
  );
}
