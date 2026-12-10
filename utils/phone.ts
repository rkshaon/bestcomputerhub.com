// File: /utils/phone.ts

/**
 * Phone numbers.
 *
 * The backend (shared by several storefronts) accepts one generic form:
 * separators removed, an optional leading `+`, 7-15 digits. This storefront
 * sells in Bangladesh, so its forms also require a Bangladeshi mobile number.
 */

const PHONE_SEPARATORS = /[\s\-().]/g;
const GENERIC_PHONE = /^\+?\d{7,15}$/;
const BANGLADESH_MOBILE = /^(?:\+?880|0)1[3-9]\d{8}$/;

export const PHONE_FORMAT_MESSAGE = 'Enter a valid Bangladeshi mobile number, e.g. 01XXXXXXXXX.';

/** Remove spaces, hyphens, dots and parentheses; keep a leading `+`. */
export const normalizePhone = (value: string | null | undefined): string =>
  (value ?? '').trim().replace(PHONE_SEPARATORS, '');

/** The backend's rule: what it will accept on a shipping address. */
export const isValidPhone = (value: string | null | undefined): boolean => GENERIC_PHONE.test(normalizePhone(value));

/** This storefront's stricter rule for numbers customers enter. */
export const isBangladeshMobile = (value: string | null | undefined): boolean =>
  BANGLADESH_MOBILE.test(normalizePhone(value));
