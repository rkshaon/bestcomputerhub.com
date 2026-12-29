// File: /features/admin/brands/utils/brandDisplay.ts
import type { Brand } from '@/types';

/**
 * Storefront page of a brand (`/brand/{slug}/`, trailing slash per the URL
 * convention), or `null` when it has none: an inactive brand is hidden from
 * the storefront, so its page would 404.
 */
export const getStorefrontBrandUrl = (brand: Brand): string | null => {
  if (brand.is_active === false) return null;
  const slug = brand.slug || String(brand.id);
  return `/brand/${slug}/`;
};
