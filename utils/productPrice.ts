// File: /utils/productPrice.ts
//
// Product discount prices (see the backend "Product discount prices" rules).
//
// The API keeps `current_selling_price` as the regular price and returns the
// price a customer pays as `effective_price`. The storefront product mapper
// turns that into `price` (pay this) and `originalPrice` (the regular price,
// only while a discount applies), so existing was/now markup keeps working.
// No Vue and no API client here, so the helpers are testable alone.

export interface PriceLike {
  price?: number | string | null;
  current_selling_price?: number | string | null;
  effective_price?: number | string | null;
  discount_percent?: number | null;
  discount_ends_at?: string | null;
  is_on_sale?: boolean | null;
}

const toNumber = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/** The price to charge and show: the effective price, else the regular price. */
export function getEffectivePrice(product: PriceLike | null | undefined): number {
  return (
    toNumber(product?.effective_price) ??
    toNumber(product?.current_selling_price) ??
    toNumber(product?.price) ??
    0
  );
}

/** The regular (list) price, ignoring any discount. */
export function getRegularPrice(product: PriceLike | null | undefined): number {
  return (
    toNumber(product?.current_selling_price) ??
    toNumber(product?.price) ??
    0
  );
}

export interface ProductPriceInfo {
  /** What the customer pays. */
  price: number;
  /** The regular price when a discount applies now, else null. */
  originalPrice: number | null;
  isOnSale: boolean;
  /** Saving as a whole percent, rounded down. Null when not on sale. */
  discountPercent: number | null;
  /** ISO end time of a scheduled discount, else null. */
  endsAt: string | null;
}

/** Everything a price display needs, from a raw API product. */
export function getProductPriceInfo(product: PriceLike | null | undefined): ProductPriceInfo {
  const price = getEffectivePrice(product);
  const regular = getRegularPrice(product);
  const isOnSale = product?.is_on_sale === true && regular > price && price > 0;
  const percent = isOnSale
    ? (toNumber(product?.discount_percent) ?? Math.floor(((regular - price) * 100) / regular))
    : null;
  return {
    price,
    originalPrice: isOnSale ? regular : null,
    isOnSale,
    discountPercent: percent,
    endsAt: isOnSale ? (product?.discount_ends_at ?? null) : null
  };
}

/**
 * "Ends in 2 days" style text for a scheduled discount, or null when it has no
 * end or has already ended. Coarse on purpose: days, then hours, then minutes.
 */
export function formatDiscountEndsIn(endsAt: string | null | undefined, now: Date = new Date()): string | null {
  if (!endsAt) return null;
  const end = new Date(endsAt).getTime();
  if (!Number.isFinite(end)) return null;
  const ms = end - now.getTime();
  if (ms <= 0) return null;
  const minutes = Math.ceil(ms / 60000);
  if (minutes >= 2 * 24 * 60) return `Ends in ${Math.floor(minutes / (24 * 60))} days`;
  if (minutes >= 24 * 60) return 'Ends in 1 day';
  if (minutes >= 120) return `Ends in ${Math.floor(minutes / 60)} hours`;
  if (minutes >= 60) return 'Ends in 1 hour';
  return `Ends in ${minutes} minute${minutes === 1 ? '' : 's'}`;
}
