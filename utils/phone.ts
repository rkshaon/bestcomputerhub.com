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

/**
 * Accounts store one canonical phone: `+880` and 10 digits
 * (`+8801712345678`). Forms show the fixed `+880` and ask only for the
 * remaining 10 digits.
 */
export const PHONE_PREFIX = '+880';
export const PHONE_LOCAL_LENGTH = 10;
export const LOCAL_PHONE_MESSAGE = 'Enter the 10 digits after +880, e.g. 1712345678.';

const LOCAL_MOBILE = /^1[3-9]\d{8}$/;

/**
 * The part a person types after `+880`: digits only, a leading `880`
 * (pasted `+8801712…`) and a leading `0` (`017…`) dropped, at most 10 long.
 */
export const toLocalPhone = (value: string | null | undefined): string => {
  let digits = (value ?? '').replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return digits.slice(0, PHONE_LOCAL_LENGTH);
};

/** True for the 10 digits of a Bangladeshi mobile number (after `+880`). */
export const isValidLocalPhone = (local: string | null | undefined): boolean => LOCAL_MOBILE.test(local ?? '');

/** The value sent to the backend, e.g. `+8801712345678`. */
export const toStoredPhone = (local: string | null | undefined): string => `${PHONE_PREFIX}${toLocalPhone(local)}`;
