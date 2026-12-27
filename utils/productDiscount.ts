// File: /utils/productDiscount.ts
// Pure helpers for the admin discount tools (one product and bulk). They
// build the request body, check the form before sending, and word the
// previews. The server stays the authority: it validates everything again.
import type {
  ProductBulkDiscountBlockedItem,
  ProductBulkDiscountRemoveResult,
  ProductBulkDiscountResult,
  ProductDiscountPayload,
  ProductDiscountType
} from '@/types';
import { formatCurrency } from '@/utils';

/** Permission that gates every discount control in the admin. */
export const SET_PRODUCT_DISCOUNT_PERMISSION = 'product_api.set_product_discount';

export interface DiscountFormState {
  type: ProductDiscountType;
  /** A `type="number"` input makes Vue hand back a number, so accept both. */
  value: string | number;
  scheduled: boolean;
  /** `datetime-local` value (browser local time), e.g. `2026-12-28T09:00`. */
  startsAt: string;
  endsAt: string;
}

export const emptyDiscountForm = (): DiscountFormState => ({
  type: 'PERCENTAGE',
  value: '',
  scheduled: false,
  startsAt: '',
  endsAt: ''
});

/** `datetime-local` text → ISO string with the browser's offset; null when blank or invalid. */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** ISO string → `datetime-local` text in the browser's local time. */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export interface DiscountFormResult {
  payload: ProductDiscountPayload | null;
  errors: Partial<Record<'value' | 'startsAt' | 'endsAt', string>>;
}

/**
 * Validates the form and builds the request body. `regularPrice` (one
 * product only) lets a flat amount be checked against the price.
 */
export function buildDiscountPayload(form: DiscountFormState, regularPrice?: number): DiscountFormResult {
  const errors: DiscountFormResult['errors'] = {};
  const raw = String(form.value ?? '').trim();
  const amount = Number(raw);

  if (raw === '' || !Number.isFinite(amount) || amount <= 0) {
    errors.value = 'Enter an amount greater than 0.';
  } else if (form.type === 'PERCENTAGE' && amount >= 100) {
    errors.value = 'A percentage must be below 100.';
  } else if (form.type === 'FLAT' && regularPrice !== undefined && amount >= regularPrice) {
    errors.value = `A flat amount must be below the price (${formatCurrency(regularPrice)}).`;
  }

  let startsAt: string | null = null;
  let endsAt: string | null = null;
  if (form.scheduled) {
    startsAt = localInputToIso(form.startsAt);
    endsAt = localInputToIso(form.endsAt);
    if (!startsAt) errors.startsAt = 'Choose when the discount starts.';
    if (!endsAt) errors.endsAt = 'Choose when the discount ends.';
    if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
      errors.endsAt = 'The end must be after the start.';
    }
  }

  if (Object.keys(errors).length > 0) return { payload: null, errors };
  return {
    errors,
    payload: {
      discount_type: form.type,
      discount_value: raw,
      ...(form.scheduled ? { starts_at: startsAt, ends_at: endsAt } : {})
    }
  };
}

/** Short text for a discount, e.g. `15% off` or `Tk 500 off`. */
export function describeDiscountAmount(type: ProductDiscountType | null | undefined, value: string | number | null | undefined): string {
  if (!type || value === null || value === undefined || value === '') return '';
  const n = Number(value);
  if (!Number.isFinite(n)) return '';
  return type === 'PERCENTAGE' ? `${Number(n.toFixed(2))}% off` : `${formatCurrency(n)} off`;
}

const plural = (n: number, one: string, many: string): string => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;

/** Why a product is blocked, as the server words it; falls back to the reason code. */
export function describeBlockedItem(item: ProductBulkDiscountBlockedItem): string {
  return item.message || item.reason;
}

/** What the confirmation step says before a bulk set is applied. */
export function describeBulkSetPreview(result: ProductBulkDiscountResult): string {
  const change = result.to_change.length;
  const blocked = result.blocked.length;
  if (blocked > 0) {
    return `${plural(blocked, 'product cannot', 'products cannot')} take this discount, so nothing can be applied. Remove ${blocked === 1 ? 'it' : 'them'} from the selection or change the discount.`;
  }
  if (change === 0) return 'Nothing to change.';
  return `${plural(change, 'product', 'products')} will get this discount.`;
}

export function describeBulkSetResult(result: ProductBulkDiscountResult): string {
  return `Discount set on ${plural(result.updated, 'product', 'products')}.`;
}

export function describeBulkRemovePreview(result: ProductBulkDiscountRemoveResult): string {
  const change = result.to_change.length;
  const same = result.unchanged.length;
  if (change === 0) {
    return `Nothing to remove: ${plural(same, 'selected product has', 'selected products have')} no discount.`;
  }
  const head = `The discount will be removed from ${plural(change, 'product', 'products')}.`;
  return same > 0 ? `${head} ${plural(same, 'has', 'have')} none and will be left as ${same === 1 ? 'it is' : 'they are'}.` : head;
}

export function describeBulkRemoveResult(result: ProductBulkDiscountRemoveResult): string {
  return `Discount removed from ${plural(result.updated, 'product', 'products')}.`;
}

/**
 * The blocked list of a failed bulk apply (HTTP 400 `errors.blocked`), or an
 * empty array when the error is something else.
 */
export function extractBlockedItems(err: unknown): ProductBulkDiscountBlockedItem[] {
  const e = err as any;
  const blocked = e?.data?.errors?.blocked ?? e?.response?._data?.errors?.blocked ?? e?.errors?.blocked;
  return Array.isArray(blocked) ? blocked : [];
}
