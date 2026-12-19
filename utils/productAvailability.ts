// File: /utils/productAvailability.ts
import type { Product } from '@/types';

/**
 * Shared display state for a product's availability and price.
 *
 * Two backend-authoritative flags drive it (both enforced server-side
 * against cart-add and checkout; this helper only shapes presentation):
 *
 * - `is_upcoming`: announced but not for sale yet. Its price must never
 *   be displayed on the storefront — the backend already suppresses it
 *   for non-editors — so `priceVisible` is false and the buy control is
 *   disabled with a "Coming Soon" label.
 * - `is_out_of_stock`: manual stop-selling override. When both flags are
 *   set, out-of-stock wins the badge/label, matching the backend's error
 *   precedence; the price stays hidden either way.
 */

/** Placeholder shown instead of a price that must not be displayed. */
export const UPCOMING_PRICE_LABEL = 'Price to be announced';

export interface ProductAvailability {
  /** Badge label, or null when the product needs no availability badge. */
  badge: string | null;
  /** Label for the product's buy control (Add to Cart, Buy Now, …). */
  buyLabel: string;
  /** Whether every buy control must be disabled. */
  buyDisabled: boolean;
  /** Whether a price may be rendered at all. */
  priceVisible: boolean;
}

export function getProductAvailability(
  product: Pick<Product, 'is_upcoming' | 'is_out_of_stock'>,
  buyLabel = 'Buy Now'
): ProductAvailability {
  const priceVisible = !product.is_upcoming;

  if (product.is_out_of_stock) {
    return { badge: 'Out of Stock', buyLabel: 'Out of Stock', buyDisabled: true, priceVisible };
  }

  if (product.is_upcoming) {
    return { badge: 'Coming Soon', buyLabel: 'Coming Soon', buyDisabled: true, priceVisible };
  }

  return { badge: null, buyLabel, buyDisabled: false, priceVisible };
}
