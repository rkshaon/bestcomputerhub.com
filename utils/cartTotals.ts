// Cart totals and the guest-cart availability refresh.
//
// An upcoming product's price must never be displayed (see
// `productAvailability.ts`). A guest cart keeps a saved copy of each product
// in localStorage, so a product that became upcoming after it was added still
// has its old price and `is_upcoming: false` there. These helpers keep that
// price out of the totals and let the store replace the saved copy with the
// backend's current answer. No Vue, no API client, so they are testable alone.

import { getEffectivePrice } from '@/utils/productPrice';

export interface CartProductLike {
  price?: number | null;
  current_selling_price?: number | null;
  /** Price after any applying discount; the regular price when none. */
  effective_price?: number | null;
  originalPrice?: number | null;
  discount_percent?: number | null;
  discount_ends_at?: string | null;
  is_on_sale?: boolean | null;
  is_upcoming?: boolean;
  is_out_of_stock?: boolean;
  /** The live sales campaign whose price applies now, when there is one. */
  campaign?: { name?: string | null } | null;
}

export interface CartItemLike {
  product?: CartProductLike | null;
  quantity?: number;
}

/**
 * The id the cart store expects for a line. For a signed-in customer the store
 * sends it to `/api/v1/cart/items/{id}/`, which wants the cart item id, so a
 * line's own id comes before the product id. (A guest line has no backend id;
 * the store matches it by product id.) Every cart control must use this.
 */
export function cartItemKey(item: { id?: number | string | null; productId?: number | string | null; product?: { id?: number | string | null } | null } | null | undefined): number {
  return Number(item?.productId || item?.id || item?.product?.id);
}

/** Shown next to a total that leaves upcoming items out. */
export const UPCOMING_CART_NOTE =
  'Items with a price to be announced are not included in the total and cannot be ordered yet.';

// What the customer pays for one unit: the effective price (a discount that
// applies now), not the regular price.
const unitPrice = (product: CartProductLike | null | undefined): number => getEffectivePrice(product);

export function hasUpcomingItems(items: CartItemLike[] | null | undefined): boolean {
  return (Array.isArray(items) ? items : []).some(item => Boolean(item?.product?.is_upcoming));
}

/** Sum of the lines that can be ordered. An upcoming line adds nothing. */
export function cartTotalPrice(items: CartItemLike[] | null | undefined): number {
  return (Array.isArray(items) ? items : []).reduce((sum, item) => {
    if (item?.product?.is_upcoming) return sum;
    return sum + unitPrice(item?.product) * (Number(item?.quantity) || 0);
  }, 0);
}

/**
 * The saved product copy updated with the backend's current availability and
 * price. When the product is now upcoming the stored price is dropped (set to
 * 0), so it is no longer kept in the browser either.
 */
export function applyFreshAvailability<T extends CartProductLike>(saved: T, fresh: CartProductLike): T {
  const isUpcoming = Boolean(fresh.is_upcoming);
  const next = {
    ...saved,
    is_upcoming: isUpcoming,
    is_out_of_stock: Boolean(fresh.is_out_of_stock)
  } as T & CartProductLike;
  if (isUpcoming) {
    next.price = 0;
    next.current_selling_price = 0;
  } else {
    const regular = Number(fresh.current_selling_price ?? fresh.price);
    if (Number.isFinite(regular)) {
      // The saved copy follows the backend's answer, discount included, so a
      // discount that ended (or started) since the product was added is not
      // charged from stale browser data.
      const paid = getEffectivePrice(fresh);
      next.current_selling_price = regular;
      next.effective_price = paid;
      next.price = paid;
      next.originalPrice = fresh.is_on_sale && regular > paid ? regular : null;
      next.discount_percent = fresh.is_on_sale ? (fresh.discount_percent ?? null) : null;
      next.discount_ends_at = fresh.is_on_sale ? (fresh.discount_ends_at ?? null) : null;
      next.is_on_sale = Boolean(fresh.is_on_sale);
      next.campaign = fresh.is_on_sale ? (fresh.campaign ?? null) : null;
    }
  }
  return next;
}

export interface CartLinePricing {
  /** The unit price the customer pays. */
  paid: number;
  /** The regular unit price, only when a discount applies; else null. */
  original: number | null;
  /** The live campaign behind the discount, when there is one. */
  campaignName: string | null;
}

/**
 * What a cart line shows for one unit: the price paid, the regular price
 * struck through while a discount applies, and the campaign name. Display
 * only; the totals still come from the backend's price.
 */
export function getCartLinePricing(product: CartProductLike | null | undefined): CartLinePricing {
  const paid = Number(product?.price ?? 0);
  const regular = Number(product?.originalPrice ?? 0);
  const original = Number.isFinite(regular) && regular > paid && paid > 0 ? regular : null;
  const name = (product?.campaign?.name ?? '').trim();
  return { paid, original, campaignName: original !== null && name ? name : null };
}
