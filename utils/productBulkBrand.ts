// File: /utils/productBulkBrand.ts
// Pure helpers for the admin products page's bulk brand change
// (POST /api/v1/products/bulk-update-brand/). No fetching.
import type { ProductBulkBrandResult } from '@/types';

/** The most products the server accepts in one request. */
export const MAX_BULK_BRAND_PRODUCTS = 100;

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** What the confirmation step tells the admin before anything is written. */
export function describeBulkBrandPreview(result: ProductBulkBrandResult): string {
  const target = result.brand ? `"${result.brand.name}"` : 'no brand';
  const change = result.to_change.length;
  const same = result.unchanged.length;
  if (change === 0) {
    return `Nothing to change: ${plural(same, 'selected product already has', 'selected products already have')} ${target}.`;
  }
  const head = `${plural(change, 'product', 'products')} will be set to ${target}.`;
  return same > 0 ? `${head} ${plural(same, 'is', 'are')} already on it and will be left as they are.` : head;
}

/** The success toast after applying. */
export function describeBulkBrandResult(result: ProductBulkBrandResult): string {
  const target = result.brand ? `"${result.brand.name}"` : 'no brand';
  return `${plural(result.updated, 'product', 'products')} set to ${target}.`;
}

/** Whether one more product may be added to a selection of `count`. */
export function canSelectMoreForBulkBrand(count: number): boolean {
  return count < MAX_BULK_BRAND_PRODUCTS;
}
