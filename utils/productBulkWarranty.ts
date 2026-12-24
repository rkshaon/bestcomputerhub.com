// File: /utils/productBulkWarranty.ts
// Pure helpers for the admin products page's bulk warranty change
// (POST /api/v1/products/bulk-update-warranty/). No fetching.
import type { ProductBulkWarrantyResult } from '@/types';

/** Longest warranty text the server accepts. */
export const MAX_WARRANTY_LENGTH = 100;

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

const targetText = (warranty: string): string => (warranty ? `"${warranty}"` : 'no warranty');

/** What the confirmation step tells the admin before anything is written. */
export function describeBulkWarrantyPreview(result: ProductBulkWarrantyResult): string {
  const target = targetText(result.warranty);
  const change = result.to_change.length;
  const same = result.unchanged.length;
  if (change === 0) {
    return `Nothing to change: ${plural(same, 'selected product already has', 'selected products already have')} ${target}.`;
  }
  const head = `${plural(change, 'product', 'products')} will be set to ${target}.`;
  return same > 0 ? `${head} ${plural(same, 'is', 'are')} already on it and will be left as they are.` : head;
}

/** The success toast after applying. */
export function describeBulkWarrantyResult(result: ProductBulkWarrantyResult): string {
  return `${plural(result.updated, 'product', 'products')} set to ${targetText(result.warranty)}.`;
}
