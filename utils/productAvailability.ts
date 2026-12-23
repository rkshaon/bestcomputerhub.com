// File: /utils/productAvailability.ts

/**
 * Shared display state for a product's availability and price.
 *
 * Two backend-authoritative flags drive it (both enforced server-side
 * against cart-add and checkout; this helper only shapes presentation):
 *
 * - `is_upcoming`: announced but not for sale yet. Its price must never
 *   be displayed on any catalog/browsing surface — the backend already
 *   suppresses it for non-editors — so `priceVisible` is false and the
 *   buy control is disabled with a "Coming Soon" label.
 * - `is_out_of_stock`: manual stop-selling override. Its price must also
 *   not be displayed on any catalog/browsing surface (revisited from the
 *   product-page-only rule shipped in issue #536: hiding it only on the
 *   product details page left every list/card surface showing a price the
 *   detail page refused to show for the same product, which was judged
 *   more confusing than useful). `priceVisible` is false here too.
 * - When both flags are set, out-of-stock wins the badge/buy-label
 *   (matching the backend's error precedence) while upcoming wins the
 *   price placeholder text (`priceLabel`) — both already hidden either way.
 *
 * Catalog/browsing surfaces (product cards, the product details page,
 * related products, search results, offers, new arrivals, a System
 * Builder step's selectable grid) must use `priceVisible`/`priceLabel`
 * from this helper. A surface showing an item the customer already
 * committed to at a known price — the cart, the cart drawer, and a System
 * Builder step's *already-selected* product — is a different domain and
 * is deliberately NOT covered by this rule: it keeps showing the price
 * that was captured when the item was added, even if the item later goes
 * out of stock or (in principle) upcoming, so a later checkout rejection
 * stays legible.
 */

/** Placeholder shown instead of a price that must not be displayed. */
export const UPCOMING_PRICE_LABEL = 'Price to be announced';

/** Placeholder shown instead of an out-of-stock product's price. */
export const OUT_OF_STOCK_PRICE_LABEL = 'Price unavailable';

export interface ProductAvailability {
  /** Badge label, or null when the product needs no availability badge. */
  badge: string | null;
  /** Label for the product's buy control (Add to Cart, Buy Now, …). */
  buyLabel: string;
  /** Whether every buy control must be disabled. */
  buyDisabled: boolean;
  /** Whether a price may be rendered at all. */
  priceVisible: boolean;
  /** Placeholder to render in place of a price when `priceVisible` is false, else null. */
  priceLabel: string | null;
}

export function getProductAvailability(
  product: { is_upcoming?: boolean; is_out_of_stock?: boolean },
  buyLabel = 'Buy Now'
): ProductAvailability {
  const priceVisible = !product.is_upcoming && !product.is_out_of_stock;
  const priceLabel = product.is_upcoming
    ? UPCOMING_PRICE_LABEL
    : product.is_out_of_stock
      ? OUT_OF_STOCK_PRICE_LABEL
      : null;

  if (product.is_out_of_stock) {
    return { badge: 'Out of Stock', buyLabel: 'Out of Stock', buyDisabled: true, priceVisible, priceLabel };
  }

  if (product.is_upcoming) {
    return { badge: 'Coming Soon', buyLabel: 'Coming Soon', buyDisabled: true, priceVisible, priceLabel };
  }

  return { badge: null, buyLabel, buyDisabled: false, priceVisible, priceLabel };
}
