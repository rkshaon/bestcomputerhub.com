// File: /utils/smsLog.ts
import type { SmsLog, SmsStatus, SmsType } from '@/types';

/** The kinds of SMS, for the log's Type filter, in display order. */
export const SMS_TYPE_OPTIONS: Array<{ value: SmsType; label: string }> = [
  { value: 'WELCOME', label: 'Welcome' },
  { value: 'PHONE_VERIFICATION', label: 'Phone verification' },
  { value: 'CAMPAIGN', label: 'Campaign' },
  { value: 'TEST', label: 'Test' }
];

/** `?type=WELCOME` -> 'WELCOME'; anything unknown is dropped. */
export function parseSmsType(value: unknown): SmsType | undefined {
  const raw = String(Array.isArray(value) ? value[0] : (value ?? ''));
  return SMS_TYPE_OPTIONS.find((option) => option.value === raw)?.value;
}

/**
 * Short text for a raw gateway answer, as stored on an SMS log
 * (`provider_response.send`, `delivery_report`). Songbird answers with
 * `{ Status, Text, StatusDescription, ... }`, shown as
 * "REJECTD (-59): IP Not Allowed"; the description is left out when blank or
 * the same as Text. Any other shape falls back to compact JSON.
 */
export function describeGatewayAnswer(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const answer = raw as Record<string, unknown>;
  if (Object.keys(answer).length === 0) return '';
  const asText = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
  const text = asText(answer.Text ?? answer.text ?? answer.status_text);
  const description = asText(answer.StatusDescription);
  const status = answer.Status ?? answer.status;
  const statusPart = status !== undefined && status !== null && String(status) !== '' ? ` (${status})` : '';

  if (text) {
    const reason = description && description.toLowerCase() !== text.toLowerCase() ? `: ${description}` : '';
    return `${text}${statusPart}${reason}`;
  }
  if (description) return `${description}${statusPart}`;
  return JSON.stringify(answer);
}

/** Gateway answer to the send request, if any. */
export function describeSendAnswer(log: Pick<SmsLog, 'provider_response'>): string {
  const response = log.provider_response as Record<string, unknown> | null | undefined;
  return describeGatewayAnswer(response?.send);
}

/** A delivery report can be requested once the gateway accepted the SMS. */
export function canCheckDelivery(log: Pick<SmsLog, 'status' | 'provider_message_id'>): boolean {
  return log.status === 3 && Boolean(log.provider_message_id);
}

const STATUS_CLASSES: Record<SmsStatus, string> = {
  1: 'bg-muted text-muted-foreground border-border',
  2: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  3: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
  4: 'bg-destructive/10 text-destructive border-destructive/20'
};

export function smsStatusClass(status: SmsStatus): string {
  return STATUS_CLASSES[status] ?? STATUS_CLASSES[1];
}
