// File: /types/sms.ts

/** Backend `SmsStatus`: 1 Pending, 2 Processing, 3 Sent (accepted by the gateway), 4 Failed. */
export type SmsStatus = 1 | 2 | 3 | 4;

/** One row of `GET /api/v1/sms-logs/`. Gateway payloads are stored raw. */
export interface SmsLog {
  id: number;
  sms_type: string;
  status: SmsStatus;
  status_label: string;
  recipient: string;
  message: string;
  provider: string;
  provider_message_id: string;
  provider_status: string;
  provider_response: Record<string, unknown>;
  delivery_report: Record<string, unknown>;
  delivery_checked_at: string | null;
  error_message: string;
  sent_at: string | null;
  related_user: number | null;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface PaginatedSmsLogs {
  count: number;
  next: string | null;
  previous: string | null;
  results: SmsLog[];
}

export interface SmsLogQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: SmsStatus;
}

export interface SendTestSmsPayload {
  phone: string;
  message: string;
}
