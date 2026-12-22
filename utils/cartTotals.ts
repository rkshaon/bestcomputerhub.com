// Cart totals and the guest-cart availability refresh.
//
// An upcoming product's price must never be displayed (see
// `productAvailability.ts`). A guest cart keeps a saved copy of each product
// in localStorage, so a product that became upcoming after it was added still
// has its old price and `is_upcoming: false` there. These helpers keep that
// price out of the totals and let the store replace the saved copy with the
// backend's current answer. No Vue, no API client, so they are testable alone.

export interface CartProductLike {
  price?: number | null;
  current_selling_price?: number | null;
  is_upcoming?: boolean;
  is_out_of_stock?: boolean;
}

export interface CartItemLike {
  product?: CartProductLike | null;
  quantity?: number;
}

/** Shown next to a total that leaves upcoming items out. */
export const UPCOMING_CART_NOTE =
  'Items with a price to be announced are not included in the total and cannot be ordered yet.';

const unitPrice = (product: CartProductLike | null | undefined): number => {
  const raw = product?.current_selling_price ?? product?.price ?? 0;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
};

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
    const price = Number(fresh.current_selling_price ?? fresh.price);
    if (Number.isFinite(price)) {
      next.price = price;
      next.current_selling_price = price;
    }
  }
  return next;
}
