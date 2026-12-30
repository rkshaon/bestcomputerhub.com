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

export type BrandSortOrder = 'display_order' | 'name' | '-product_count';

export const DEFAULT_BRAND_SORT: BrandSortOrder = 'display_order';

export const BRAND_SORT_OPTIONS: ReadonlyArray<{ value: BrandSortOrder; label: string }> = [
  { value: 'display_order', label: 'Display order' },
  { value: 'name', label: 'Alphanumeric (A-Z)' },
  { value: '-product_count', label: 'Products count (most first)' }
];

/** A sort order from the URL, or the default when it is missing or unknown. */
export const parseBrandSort = (value: unknown): BrandSortOrder =>
  BRAND_SORT_OPTIONS.find(option => option.value === value)?.value ?? DEFAULT_BRAND_SORT;

/**
 * The `ordering` value the brand list API takes. The default sends none (the
 * server's own display order); the others add a tie-break so equal rows keep a
 * stable order across pages.
 */
export const getBrandOrderingParam = (sort: BrandSortOrder): string => {
  if (sort === 'name') return 'name,id';
  if (sort === '-product_count') return '-product_count,name,id';
  return '';
};
