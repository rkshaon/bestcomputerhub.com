// File: /utils/productImage.ts
import type { Product, ProductImage } from '@/types';

export interface ProductImageAttrs {
  src: string;
  /** Present only when smaller copies exist. */
  srcset?: string;
  sizes?: string;
}

/**
 * `src`, `srcset` and `sizes` for a product image, so a phone downloads the
 * small copy (400px) instead of the full-size file. The backend returns
 * `image_small` (400px) and `image_medium` (800px) with the default image,
 * only when the original is larger; the original joins the `srcset` at its
 * own width. Without copies (older images or an older API) it is just
 * the original `src`, exactly as before.
 *
 * @param sizes What the image occupies in the layout, e.g. `(min-width: 1024px) 25vw, 50vw`.
 */
/** `src`/`srcset`/`sizes` for one image record (a product image or a default image). */
export const imageAttrs = (image: ProductImage | null | undefined, fallbackSrc: string, sizes: string): ProductImageAttrs | null => {
  const original = image?.image || fallbackSrc;
  if (!original) return null;

  const small = image?.image_small;
  const medium = image?.image_medium;
  if (!small && !medium) return { src: original };

  const candidates: string[] = [];
  if (small) candidates.push(`${small} 400w`);
  if (medium) candidates.push(`${medium} 800w`);
  candidates.push(`${original} ${image?.width && image.width > 0 ? image.width : 1600}w`);
  return { src: original, srcset: candidates.join(', '), sizes };
};

export const productImageAttrs = (
  product: Pick<Product, 'images' | 'default_image'>,
  sizes: string
): ProductImageAttrs | null => {
  const image = product.default_image && typeof product.default_image === 'object' ? (product.default_image as ProductImage) : null;
  return imageAttrs(image, product.images?.[0] || '', sizes);
};

/** The small (400px) copy for a thumbnail, or the original when there is none. */
export const thumbnailSrc = (image: Pick<ProductImage, 'image' | 'image_small'>): string => image.image_small || image.image || '';
