// File: /features/admin/products/utils/productDisplay.ts
import { decodeHtmlEntities } from '@/utils';
import type { Product, ProductCategoryRef } from '@/types';

export const PRODUCT_IMAGE_FALLBACK = 'https://images.unsplash.com/photo-1591488320449-011701bb6704?w=800&h=600&fit=crop&q=80';

export const getProductImageUrl = (product: Product, hasImageError = false): string => {
  if (hasImageError) {
    return PRODUCT_IMAGE_FALLBACK;
  }
  if (product.default_image) {
    if (typeof product.default_image === 'object' && product.default_image.image) {
      return product.default_image.image;
    }
    if (typeof product.default_image === 'string') {
      return product.default_image;
    }
  }
  if (product.images && product.images.length > 0 && product.images[0]) {
    return product.images[0];
  }
  return PRODUCT_IMAGE_FALLBACK;
};

export const getProductImageAlt = (product: Product): string => {
  if (product.default_image && typeof product.default_image === 'object' && product.default_image.alt_text) {
    return product.default_image.alt_text;
  }
  return decodeHtmlEntities(product.name) || 'Product Image';
};

export const getCategoryName = (product: Product): string => {
  if (Array.isArray(product.categories) && product.categories.length > 0) {
    const names = product.categories
      .map((cat: any) => (cat && typeof cat === 'object' ? decodeHtmlEntities(cat.name).trim() : ''))
      .filter(Boolean);
    if (names.length > 0) {
      return names.join(', ');
    }
  }
  if (product.origin && typeof product.origin === 'object' && product.origin.name) {
    const originName = decodeHtmlEntities(product.origin.name).trim();
    if (originName) {
      return originName;
    }
  }
  const fallbackCategory = decodeHtmlEntities(product.category).trim();
  if (fallbackCategory && fallbackCategory !== 'General') {
    return fallbackCategory;
  }
  return 'Uncategorized';
};

export const getClickableCategories = (product: Product): ProductCategoryRef[] => {
  if (Array.isArray(product.categories) && product.categories.length > 0) {
    const seen = new Set<string>();
    const items: ProductCategoryRef[] = [];

    for (const cat of product.categories) {
      if (!cat || typeof cat !== 'object') continue;
      const idStr = String(cat.id ?? '').trim();
      const name = decodeHtmlEntities(cat.name).trim();
      if (!idStr || idStr === '0' || !name || seen.has(idStr)) continue;
      seen.add(idStr);
      items.push({
        id: cat.id,
        name,
        slug: String(cat.slug || '')
      });
    }

    if (items.length > 0) {
      return items;
    }
  }

  if (product.origin && typeof product.origin === 'object' && product.origin.name) {
    const originId = String(product.origin.id ?? '').trim();
    const originName = decodeHtmlEntities(product.origin.name).trim();
    if (originId && originId !== '0' && originName) {
      return [{
        id: product.origin.id ?? originId,
        name: originName,
        slug: String(product.origin.slug || '')
      }];
    }
  }

  return [];
};

export const isUncategorizedProduct = (product: Product): boolean => getCategoryName(product) === 'Uncategorized';

export const getProductPrice = (product: Product): number => {
  if (product.current_selling_price !== undefined && product.current_selling_price !== null) {
    return Number(product.current_selling_price);
  }
  return Number(product.price ?? 0);
};

export const getProductRating = (product: Product): number => {
  if (product.average_rating !== undefined && product.average_rating !== null) {
    return Number(product.average_rating);
  }
  return Number(product.rating ?? 0);
};

export const getProductReviews = (product: Product): number => {
  if (product.total_reviews !== undefined && product.total_reviews !== null) {
    return Number(product.total_reviews);
  }
  return Number(product.reviewCount ?? 0);
};

/**
 * Availability badge for admin lists (three-state). Out of Stock wins over
 * Coming Soon when both flags are set, matching the storefront helper in
 * `utils/productAvailability.ts` and the backend's error precedence.
 */
export const getAvailabilityStatus = (product: Pick<Product, 'is_out_of_stock' | 'is_upcoming'>) => {
  if (product.is_out_of_stock) {
    return { label: 'Out of Stock', class: 'bg-destructive/10 text-destructive border-destructive/20' };
  }
  if (product.is_upcoming) {
    return { label: 'Coming Soon', class: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' };
  }
  return { label: 'In Stock', class: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' };
};

export const getStorefrontProductUrl = (product: Product): string => {
  const slug = product.slug || String(product.id);
  return `/product/${slug}/`;
};
