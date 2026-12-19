import { useState, type ComponentProps, type ReactNode } from 'react';
import { cx } from '../../cx';
import s from './Thumb.module.css';

export type ThumbProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** The picture. Without it, or when it fails to load, the fallback shows in the same box. */
  src?: string;
  /** What the picture shows. Leave it empty when the row's name already says it. */
  alt: string;
  /** micro is the box at the start of a table or list row, sized from the row height. fill takes its container's width at 16 by 10, such as a tile's picture. */
  size?: 'micro' | 'fill';
  /** cover fills the box from the top and crops the rest, for a page or document. contain shows the whole picture, centred, never larger than its own size, for an image file. */
  fit?: 'cover' | 'contain';
  /** Shown centred when there is no picture, such as an Icon. */
  fallback?: ReactNode;
};

/** A small picture with a ring and a well behind it. A page or document covers its box from the top, and an image file shows whole, centred, at no more than its own size. */
export function Thumb({
  src,
  alt,
  size = 'micro',
  fit = 'cover',
  fallback,
  className,
  ...rest
}: ThumbProps) {
  const [failed, setFailed] = useState<string>();
  const shown = src !== undefined && src !== '' && failed !== src;
  return (
    <span
      {...rest}
      className={cx(s.root, className)}
      data-size={size}
      data-fit={fit === 'contain' ? fit : undefined}
    >
      {shown ? (
        <img
          className={s.image}
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          ref={(img) => {
            if (img?.complete && img.naturalWidth === 0) setFailed(src);
          }}
          onError={() => setFailed(src)}
        />
      ) : (
        <span
          className={s.fallback}
          role={alt ? 'img' : undefined}
          aria-label={alt || undefined}
          aria-hidden={alt ? undefined : true}
        >
          {fallback}
        </span>
      )}
    </span>
  );
}

export type ThumbMosaicProps = Omit<ComponentProps<'span'>, 'children'> & {
  /** Up to four pictures, in order. Extra items are left out. */
  items: { src: string; alt: string }[];
};

/** Up to four pictures in a 2 by 2 with 1px gaps at 16 by 10, such as a folder tile. Two are halves, one fills the box, three leave the fourth cell empty. */
export function ThumbMosaic({ items, className, ...rest }: ThumbMosaicProps) {
  const shown = items.slice(0, 4);
  return (
    <span {...rest} className={cx(s.mosaic, className)} data-count={shown.length}>
      {shown.map((item, at) => (
        <img
          key={at}
          className={s.cell}
          src={item.src}
          alt={item.alt}
          loading="lazy"
          decoding="async"
        />
      ))}
    </span>
  );
}
