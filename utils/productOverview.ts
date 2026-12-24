// File: /utils/productOverview.ts
// Pure helpers over the products overview (GET /api/v1/products/reports/overview/):
// what the products page cards show and what the dashboard "Needs attention"
// panel lists. No fetching and no stock figure: stock is not tracked in real time.
import type { ProductOverview } from '@/types';

/** Product list filters a summary card can switch on, in the page's own terms. */
export type ProductCardFilter = 'isZero' | 'isOutOfStock' | 'isInStock' | 'isUpcoming';

export interface ProductFilterState {
  isZero: boolean;
  isOutOfStock: boolean;
  isInStock: boolean;
  isUpcoming: boolean;
}

export type ProductCardKey = 'total' | 'available' | 'outOfStock' | 'upcoming' | 'zeroPrice';

/** The list filter each clickable card maps to ('total' clears them all). */
export const PRODUCT_CARD_FILTERS: Record<ProductCardKey, ProductCardFilter | null> = {
  total: null,
  available: 'isInStock',
  outOfStock: 'isOutOfStock',
  upcoming: 'isUpcoming',
  zeroPrice: 'isZero'
};

/** The card whose filter is the only one on, or null when none or several are. */
export function activeProductCard(state: ProductFilterState): ProductCardKey | null {
  const on = (Object.keys(PRODUCT_CARD_FILTERS) as ProductCardKey[]).filter((key) => {
    const filter = PRODUCT_CARD_FILTERS[key];
    return filter !== null && state[filter];
  });
  return on.length === 1 ? (on[0] as ProductCardKey) : null;
}

/** "no image · no category · no brand · no warranty" for the parts that are not zero. */
export function describeAttention(overview: Pick<ProductOverview, 'no_image' | 'no_category' | 'no_brand' | 'no_warranty'>): string {
  const parts: string[] = [];
  if (overview.no_image > 0) parts.push(`${overview.no_image} no image`);
  if (overview.no_category > 0) parts.push(`${overview.no_category} no category`);
  if (overview.no_brand > 0) parts.push(`${overview.no_brand} no brand`);
  // Treated as 0 until the backend that adds the field is deployed.
  const noWarranty = overview.no_warranty ?? 0;
  if (noWarranty > 0) parts.push(`${noWarranty} no warranty`);
  return parts.length ? parts.join(' · ') : 'All products complete';
}

export type AttentionTone = 'warning' | 'danger' | 'info';

export interface AttentionItem {
  key: string;
  label: string;
  count: number;
  hint: string;
  /** Where the admin goes to deal with it. */
  to: string;
  tone: AttentionTone;
}

/**
 * Dashboard attention items from the products overview. Items with a zero
 * (or null, i.e. not permitted) count are left out. To add another source
 * later, build its items the same way and concatenate them.
 */
export function buildProductAttentionItems(overview: ProductOverview | null | undefined): AttentionItem[] {
  if (!overview) return [];
  const items: AttentionItem[] = [];

  // Each missing piece is its own item and opens the products page already
  // filtered to exactly those products (a product missing several is in each).
  if (overview.no_image > 0) {
    items.push({
      key: 'products-no-image',
      label: 'Products with no image',
      count: overview.no_image,
      hint: 'No active image uploaded',
      to: '/admin/products?no_image=true',
      tone: 'warning'
    });
  }
  if (overview.no_category > 0) {
    items.push({
      key: 'products-no-category',
      label: 'Products with no category',
      count: overview.no_category,
      hint: 'Not listed under any category',
      to: '/admin/products?no_category=true',
      tone: 'warning'
    });
  }
  if (overview.no_brand > 0) {
    items.push({
      key: 'products-no-brand',
      label: 'Products with no brand',
      count: overview.no_brand,
      hint: 'No brand assigned',
      to: '/admin/products?brands=0',
      tone: 'warning'
    });
  }
  const noWarranty = overview.no_warranty ?? 0;
  if (noWarranty > 0) {
    items.push({
      key: 'products-no-warranty',
      label: 'Products with no warranty',
      count: noWarranty,
      hint: 'No warranty text set',
      to: '/admin/products?no_warranty=true',
      tone: 'warning'
    });
  }
  if (overview.zero_price > 0) {
    items.push({
      key: 'products-zero-price',
      label: 'Products with zero price',
      count: overview.zero_price,
      hint: 'Customers see a price of 0',
      to: '/admin/products?is_zero=true',
      tone: 'danger'
    });
  }
  if ((overview.pending_reviews ?? 0) > 0) {
    items.push({
      key: 'reviews-pending',
      label: 'Reviews awaiting moderation',
      count: overview.pending_reviews as number,
      hint: 'Approve or reject',
      to: '/admin/reviews',
      tone: 'info'
    });
  }
  if ((overview.unanswered_questions ?? 0) > 0) {
    items.push({
      key: 'questions-unanswered',
      label: 'Product questions to answer',
      count: overview.unanswered_questions as number,
      hint: 'Waiting for a staff answer',
      to: '/admin/product-questions',
      tone: 'info'
    });
  }
  return items;
}
