import type { ProductImage, ProductImageProductRef } from '@/types';
import { isNonSquareAspect, isExceedingResolution } from '@/utils/imageValidation';
import { decodeHtmlEntities } from '@/utils';

export interface ProductImageMetadata {
  width?: number;
  height?: number;
  size?: number;
  loaded?: boolean;
  loading?: boolean;
}

export type ProductImageMetadataCache = Record<string, ProductImageMetadata>;

export const formatProductImageDate = (dateStr?: string | null): string => {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
};

export const formatProductImageSize = (bytes?: number) => {
  if (bytes === undefined || isNaN(bytes)) return '—';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export const isNonSquareProductImage = (cache: ProductImageMetadataCache, imageUrl?: string | null): boolean => {
  if (!imageUrl) return false;
  const meta = cache[imageUrl];
  if (!meta?.loaded) return false;
  return isNonSquareAspect(meta.width, meta.height);
};

export const isHighResolutionProductImage = (cache: ProductImageMetadataCache, imageUrl?: string | null): boolean => {
  if (!imageUrl) return false;
  const meta = cache[imageUrl];
  if (!meta?.loaded) return false;
  return isExceedingResolution(meta.width, meta.height, 500);
};

const getProductRef = (img?: ProductImage | null): ProductImageProductRef | null => {
  if (!img || !img.product || typeof img.product !== 'object') return null;
  return img.product;
};

export const getProductImageProductId = (img?: ProductImage | null): string | number | null => {
  if (!img) return null;
  const prod = getProductRef(img);
  if (prod) {
    if (prod.id !== undefined && prod.id !== null && String(prod.id).trim() !== '') {
      return prod.id;
    }
    if (prod.slug && prod.slug.trim() !== '') {
      return prod.slug.trim();
    }
    return null;
  }
  if (typeof img.product === 'string' || typeof img.product === 'number') {
    const val = String(img.product).trim();
    return val || null;
  }
  return null;
};

export const getProductImageProductName = (img?: ProductImage | null): string => {
  if (!img) return 'Unassigned';
  const prod = getProductRef(img);
  if (prod) {
    if (prod.name && prod.name.trim() !== '') {
      return decodeHtmlEntities(prod.name.trim());
    }
    if (prod.slug && prod.slug.trim() !== '') {
      return prod.slug.trim();
    }
    if (prod.id !== undefined && prod.id !== null && String(prod.id).trim() !== '') {
      return `Product #${prod.id}`;
    }
    return 'Unassigned';
  }
  const prodId = getProductImageProductId(img);
  if (prodId !== null) {
    return `Product #${prodId}`;
  }
  return 'Unassigned';
};
