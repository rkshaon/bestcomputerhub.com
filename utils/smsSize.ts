// File: /utils/smsSize.ts
import type { SmsSize } from '@/types';

/**
 * An estimate of how the gateway counts an SMS, for hints while typing. The
 * backend's count (campaign preview, template `size`) is the one that counts.
 */

export const SMS_PLACEHOLDERS = ['{first_name}', '{full_name}', '{store}'] as const;

const GSM_BASIC =
  '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞ\u001bÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà';
const GSM_EXTENDED = '\f^{}\\[~]|€';

/** Fill the placeholders with sample values (a customer without a name is "Customer"). */
export const renderSampleSms = (body: string, store = 'https://example.com'): string =>
  body
    .replace(/\{first_name\}/g, 'Customer')
    .replace(/\{full_name\}/g, 'Customer')
    .replace(/\{store\}/g, store);

export const describeSms = (text: string): SmsSize => {
  const chars = Array.from(text);
  const isGsm = chars.every((ch) => GSM_BASIC.includes(ch) || GSM_EXTENDED.includes(ch));
  let units: number;
  let single: number;
  let multi: number;
  if (isGsm) {
    units = chars.reduce((sum, ch) => sum + (GSM_EXTENDED.includes(ch) ? 2 : 1), 0);
    single = 160;
    multi = 153;
  } else {
    units = text.length; // UTF-16 code units, like the gateway counts
    single = 70;
    multi = 67;
  }
  const parts = units === 0 ? 0 : units <= single ? 1 : Math.ceil(units / multi);
  return { characters: chars.length, encoding: isGsm ? 'GSM-7' : 'Unicode', parts };
};

export const SKIP_REASON_LABELS: Record<string, string> = {
  OPTED_OUT: 'Opted out of promotional SMS',
  INACTIVE: 'Inactive customer',
  NO_PHONE: 'No phone number',
  INVALID_PHONE: 'Invalid phone number',
  DUPLICATE: 'Same number as another recipient',
  DO_NOT_MESSAGE: 'On the do-not-message list'
};
