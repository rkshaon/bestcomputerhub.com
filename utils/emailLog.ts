// File: /utils/emailLog.ts
import type { EmailType } from '@/types';

/** The kinds of email, for the log's Type filter, in display order. Email has no delivery-report concept, unlike SMS. */
export const EMAIL_TYPE_OPTIONS: Array<{ value: EmailType; label: string }> = [
  { value: 'WELCOME', label: 'Welcome' },
  { value: 'EMAIL_VERIFICATION', label: 'Email verification' },
  { value: 'PASSWORD_RESET', label: 'Password reset' },
  { value: 'PASSWORD_CHANGED', label: 'Password changed' },
  { value: 'ORDER_CONFIRMATION', label: 'Order confirmation' },
  { value: 'ORDER_CANCELLED', label: 'Order cancelled' },
  { value: 'ORDER_SHIPPED', label: 'Order shipped' },
  { value: 'ORDER_PLACED_NOTIFICATION', label: 'Order placed notification' },
  { value: 'ORDER_CANCELLED_NOTIFICATION', label: 'Order cancelled notification' },
  { value: 'CAMPAIGN', label: 'Campaign' },
  { value: 'TEST', label: 'Test' }
];

/** `?type=WELCOME` -> 'WELCOME'; anything unknown is dropped. */
export function parseEmailType(value: unknown): EmailType | undefined {
  const raw = String(Array.isArray(value) ? value[0] : (value ?? ''));
  return EMAIL_TYPE_OPTIONS.find((option) => option.value === raw)?.value;
}
